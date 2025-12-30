import { io, Socket } from 'socket.io-client'
import { v4 as uuidv4 } from 'uuid'
import { db, addLink, updateLinkStatus, getPendingLinks, getAllLinks, clearAllLinks } from './lib/db'
import { getStorageData, setStorageData, clearStorageData, getSettings, updateSettings, getAuthToken } from './lib/storage'
import type { Link, MessageType, AuthStatus, Settings, PairingCodeResponse, PairingVerifyResponse } from './types'

const SERVER_URL = 'http://localhost:3001'
let socket: Socket | null = null
let pairedDeviceOnline = false

async function connectSocket(): Promise<void> {
  const token = await getAuthToken()
  if (!token) return

  if (socket?.connected) return

  socket = io(SERVER_URL, {
    auth: { token },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000
  })

  socket.on('connect', async () => {
    console.log('Connected to server')
    const pending = await getPendingLinks()
    if (pending.length > 0) {
      socket?.emit('link:sync', pending)
    }
    socket?.emit('ping:paired', (response: { online: boolean }) => {
      pairedDeviceOnline = response.online
      notifyPopup({ type: 'PAIRED_DEVICE_STATUS', online: pairedDeviceOnline })
    })
  })

  socket.on('disconnect', () => {
    console.log('Disconnected from server')
    pairedDeviceOnline = false
    notifyPopup({ type: 'PAIRED_DEVICE_STATUS', online: false })
  })

  socket.on('link:received', async (data: Link & { senderDeviceId: string; senderDeviceName: string }) => {
    const link: Link = {
      id: data.id,
      url: data.url,
      title: data.title,
      timestamp: data.timestamp,
      status: 'received',
      direction: 'incoming',
      senderDeviceId: data.senderDeviceId,
      senderDeviceName: data.senderDeviceName
    }

    await addLink(link)
    socket?.emit('link:ack', { linkId: data.id })

    const settings = await getSettings()

    if (settings.autoOpen) {
      chrome.tabs.create({ url: data.url, active: false })
      await updateLinkStatus(data.id, 'opened')
    }

    if (settings.notifications) {
      chrome.notifications.create(data.id, {
        type: 'basic',
        iconUrl: 'images/react.png',
        title: `Link from ${data.senderDeviceName}`,
        message: data.title || data.url,
        priority: 2
      })
    }

    notifyPopup({ type: 'LINK_RECEIVED', link })
  })

  socket.on('link:delivered', async (data: { linkId: string }) => {
    await updateLinkStatus(data.linkId, 'delivered')
    notifyPopup({ type: 'LINK_DELIVERED', linkId: data.linkId })
  })

  socket.on('device:online', () => {
    pairedDeviceOnline = true
    notifyPopup({ type: 'PAIRED_DEVICE_STATUS', online: true })
  })

  socket.on('device:offline', () => {
    pairedDeviceOnline = false
    notifyPopup({ type: 'PAIRED_DEVICE_STATUS', online: false })
  })

  socket.on('pair:success', async (data: { token: string }) => {
    const storageData = await getStorageData()
    await setStorageData({ ...storageData, authToken: data.token })
    disconnectSocket()
    await connectSocket()
    notifyPopup({ type: 'PAIRING_COMPLETE' })
  })
}

function disconnectSocket(): void {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}

function notifyPopup(message: Record<string, unknown>): void {
  chrome.runtime.sendMessage(message).catch(() => {})
}

async function sendLink(url: string, title: string): Promise<{ success: boolean; status: string }> {
  const link: Link = {
    id: uuidv4(),
    url,
    title,
    timestamp: Date.now(),
    status: 'pending',
    direction: 'outgoing'
  }

  await addLink(link)

  if (socket?.connected) {
    return new Promise(resolve => {
      socket!.emit('link:send', link, (response: { success: boolean; status: string }) => {
        if (response.success) {
          updateLinkStatus(link.id, 'sent')
        }
        resolve(response)
      })
    })
  }

  return { success: false, status: 'offline' }
}

async function generatePairingCode(deviceName: string): Promise<PairingCodeResponse> {
  let deviceId = (await getStorageData()).deviceId
  if (!deviceId) {
    deviceId = uuidv4()
    await setStorageData({ deviceId, deviceName })
  }

  const tempSocket = io(SERVER_URL, { autoConnect: true })

  return new Promise((resolve, reject) => {
    tempSocket.on('connect', async () => {
      try {
        const response = await fetch(`${SERVER_URL}/api/pair/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deviceId, deviceName, socketId: tempSocket.id })
        })

        if (!response.ok) {
          throw new Error('Failed to generate pairing code')
        }

        const data = await response.json()
        
        tempSocket.on('pair:success', async (pairData: { token: string }) => {
          await setStorageData({
            authToken: pairData.token,
            deviceId,
            deviceName
          })
          tempSocket.disconnect()
          await connectSocket()
          notifyPopup({ type: 'PAIRING_COMPLETE' })
        })

        resolve(data)
      } catch (error) {
        tempSocket.disconnect()
        reject(error)
      }
    })

    tempSocket.on('connect_error', () => {
      tempSocket.disconnect()
      reject(new Error('Failed to connect to server'))
    })
  })
}

async function verifyPairingCode(code: string, deviceName: string): Promise<PairingVerifyResponse> {
  let deviceId = (await getStorageData()).deviceId
  if (!deviceId) {
    deviceId = uuidv4()
  }

  const response = await fetch(`${SERVER_URL}/api/pair/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, deviceId, deviceName })
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to verify pairing code')
  }

  const data: PairingVerifyResponse = await response.json()

  await setStorageData({
    authToken: data.token,
    deviceId,
    deviceName,
    pairedDeviceId: data.pairedDeviceId,
    pairedDeviceName: data.pairedDeviceName
  })

  const tempSocket = io(SERVER_URL, { autoConnect: true })
  tempSocket.on('connect', () => {
    tempSocket.emit('pair:complete', {
      socketId: data.initiatorSocketId,
      token: data.initiatorToken
    })
    tempSocket.disconnect()
  })

  await connectSocket()

  return data
}

async function getAuthStatus(): Promise<AuthStatus> {
  const data = await getStorageData()
  const isPaired = !!data.authToken

  return {
    isPaired,
    deviceInfo: isPaired
      ? {
          deviceId: data.deviceId!,
          deviceName: data.deviceName!,
          pairedDeviceId: data.pairedDeviceId!,
          pairedDeviceName: data.pairedDeviceName!
        }
      : null,
    pairedDeviceOnline
  }
}

async function unpair(): Promise<void> {
  disconnectSocket()
  await clearStorageData()
  await clearAllLinks()
  pairedDeviceOnline = false
}

chrome.runtime.onMessage.addListener((message: MessageType, _sender, sendResponse) => {
  const handleMessage = async () => {
    switch (message.type) {
      case 'GET_AUTH_STATUS':
        return getAuthStatus()

      case 'SEND_LINK':
        return sendLink(message.payload.url, message.payload.title)

      case 'GET_CURRENT_TAB': {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
        return tab ? { url: tab.url, title: tab.title } : null
      }

      case 'GET_LINKS':
        return getAllLinks()

      case 'MARK_LINK_OPENED': {
        await updateLinkStatus(message.payload.linkId, 'opened')
        return { success: true }
      }

      case 'GENERATE_PAIRING_CODE':
        return generatePairingCode(message.payload.deviceName)

      case 'VERIFY_PAIRING_CODE':
        return verifyPairingCode(message.payload.code, message.payload.deviceName)

      case 'UNPAIR':
        await unpair()
        return { success: true }

      case 'GET_SETTINGS':
        return getSettings()

      case 'UPDATE_SETTINGS':
        return updateSettings(message.payload)

      case 'PING_PAIRED_DEVICE':
        return { online: pairedDeviceOnline }

      case 'CLEAR_LINKS':
        await clearAllLinks()
        return { success: true }

      default:
        return { error: 'Unknown message type' }
    }
  }

  handleMessage()
    .then(sendResponse)
    .catch(error => sendResponse({ error: error.message }))

  return true
})

chrome.notifications.onClicked.addListener(async notificationId => {
  const link = await db.links.get(notificationId)
  if (link) {
    chrome.tabs.create({ url: link.url, active: true })
    await updateLinkStatus(notificationId, 'opened')
    chrome.notifications.clear(notificationId)
  }
})

chrome.contextMenus.create({
  id: 'bolt-share-send',
  title: 'Send this link with Bolt Share',
  contexts: ['link', 'page']
})

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'bolt-share-send') {
    const url = info.linkUrl || info.pageUrl
    const title = tab?.title || url || ''
    if (url) {
      const result = await sendLink(url, title)
      if (result.success) {
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'images/react.png',
          title: 'Link Sent',
          message: `Sent: ${title}`,
          priority: 1
        })
      }
    }
  }
})

chrome.runtime.onStartup.addListener(connectSocket)
chrome.runtime.onInstalled.addListener(connectSocket)

getAuthToken().then(token => {
  if (token) connectSocket()
})


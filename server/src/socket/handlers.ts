import { Server, Socket } from 'socket.io'
import { verifyToken, TokenPayload } from '../services/jwt.js'
import { addConnection, removeConnectionBySocketId, getPairedDeviceSocketId, isDeviceOnline } from '../services/connections.js'

interface LinkData {
  id: string
  url: string
  title: string
  timestamp: number
}

export function setupSocketHandlers(io: Server): void {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token
    if (!token) {
      return next(new Error('Authentication required'))
    }

    const payload = verifyToken(token)
    if (!payload) {
      return next(new Error('Invalid token'))
    }

    socket.data.deviceId = payload.deviceId
    socket.data.deviceName = payload.deviceName
    socket.data.pairedDeviceId = payload.pairedDeviceId
    socket.data.pairedDeviceName = payload.pairedDeviceName
    next()
  })

  io.on('connection', (socket: Socket) => {
    const { deviceId, deviceName, pairedDeviceId } = socket.data as TokenPayload

    addConnection(deviceId, socket.id, pairedDeviceId, deviceName)
    console.log(`Device connected: ${deviceName} (${deviceId})`)

    const pairedSocketId = getPairedDeviceSocketId(deviceId)
    if (pairedSocketId) {
      io.to(pairedSocketId).emit('device:online', { deviceId, deviceName })
    }

    socket.on('link:send', (data: LinkData, callback?: (response: { success: boolean; status: string }) => void) => {
      const recipientSocketId = getPairedDeviceSocketId(deviceId)
      
      if (recipientSocketId) {
        io.to(recipientSocketId).emit('link:received', {
          ...data,
          senderDeviceId: deviceId,
          senderDeviceName: deviceName
        })
        
        if (callback) {
          callback({ success: true, status: 'sent' })
        }
      } else {
        if (callback) {
          callback({ success: false, status: 'offline' })
        }
      }
    })

    socket.on('link:ack', (data: { linkId: string }) => {
      const senderSocketId = getPairedDeviceSocketId(deviceId)
      if (senderSocketId) {
        io.to(senderSocketId).emit('link:delivered', { linkId: data.linkId })
      }
    })

    socket.on('link:sync', (links: LinkData[]) => {
      const recipientSocketId = getPairedDeviceSocketId(deviceId)
      if (recipientSocketId) {
        links.forEach(link => {
          io.to(recipientSocketId).emit('link:received', {
            ...link,
            senderDeviceId: deviceId,
            senderDeviceName: deviceName
          })
        })
      }
    })

    socket.on('ping:paired', (callback?: (response: { online: boolean }) => void) => {
      const online = isDeviceOnline(pairedDeviceId)
      if (callback) {
        callback({ online })
      }
    })

    socket.on('disconnect', () => {
      const pairedSocketId = getPairedDeviceSocketId(deviceId)
      if (pairedSocketId) {
        io.to(pairedSocketId).emit('device:offline', { deviceId, deviceName })
      }
      
      removeConnectionBySocketId(socket.id)
      console.log(`Device disconnected: ${deviceName} (${deviceId})`)
    })
  })
}


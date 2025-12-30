import type { StorageData, Settings } from '../types'

const DEFAULT_SETTINGS: Settings = {
  autoOpen: false,
  notifications: true
}

export async function getStorageData(): Promise<StorageData> {
  const result = await chrome.storage.local.get([
    'authToken',
    'deviceId',
    'deviceName',
    'pairedDeviceId',
    'pairedDeviceName'
  ])

  return {
    authToken: result.authToken || null,
    deviceId: result.deviceId || null,
    deviceName: result.deviceName || null,
    pairedDeviceId: result.pairedDeviceId || null,
    pairedDeviceName: result.pairedDeviceName || null
  }
}

export async function setStorageData(data: Partial<StorageData>): Promise<void> {
  await chrome.storage.local.set(data)
}

export async function clearStorageData(): Promise<void> {
  await chrome.storage.local.remove([
    'authToken',
    'deviceId',
    'deviceName',
    'pairedDeviceId',
    'pairedDeviceName'
  ])
}

export async function getSettings(): Promise<Settings> {
  const result = await chrome.storage.local.get(['settings'])
  return { ...DEFAULT_SETTINGS, ...result.settings }
}

export async function updateSettings(settings: Partial<Settings>): Promise<Settings> {
  const current = await getSettings()
  const updated = { ...current, ...settings }
  await chrome.storage.local.set({ settings: updated })
  return updated
}

export async function getAuthToken(): Promise<string | null> {
  const result = await chrome.storage.local.get(['authToken'])
  return result.authToken || null
}

export async function isPaired(): Promise<boolean> {
  const token = await getAuthToken()
  return token !== null
}


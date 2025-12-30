export interface Link {
  id: string
  url: string
  title: string
  timestamp: number
  status: 'pending' | 'sent' | 'delivered' | 'received' | 'opened'
  direction: 'outgoing' | 'incoming'
  senderDeviceId?: string
  senderDeviceName?: string
}

export interface DeviceInfo {
  deviceId: string
  deviceName: string
  pairedDeviceId: string
  pairedDeviceName: string
}

export interface StorageData {
  authToken: string | null
  deviceId: string | null
  deviceName: string | null
  pairedDeviceId: string | null
  pairedDeviceName: string | null
}

export interface Settings {
  autoOpen: boolean
  notifications: boolean
}

export type MessageType =
  | { type: 'GET_AUTH_STATUS' }
  | { type: 'SEND_LINK'; payload: { url: string; title: string } }
  | { type: 'GET_CURRENT_TAB' }
  | { type: 'GET_LINKS' }
  | { type: 'MARK_LINK_OPENED'; payload: { linkId: string } }
  | { type: 'GENERATE_PAIRING_CODE'; payload: { deviceName: string } }
  | { type: 'VERIFY_PAIRING_CODE'; payload: { code: string; deviceName: string } }
  | { type: 'UNPAIR' }
  | { type: 'GET_SETTINGS' }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<Settings> }
  | { type: 'PING_PAIRED_DEVICE' }
  | { type: 'CLEAR_LINKS' }

export interface AuthStatus {
  isPaired: boolean
  deviceInfo: DeviceInfo | null
  pairedDeviceOnline: boolean
}

export interface PairingCodeResponse {
  code: string
  deviceId: string
  expiresIn: number
}

export interface PairingVerifyResponse {
  token: string
  deviceId: string
  pairedDeviceId: string
  pairedDeviceName: string
  initiatorToken: string
  initiatorSocketId: string
}


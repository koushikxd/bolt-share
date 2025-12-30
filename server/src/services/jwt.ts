import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'bolt-share-secret-key-change-in-production'

export interface TokenPayload {
  deviceId: string
  deviceName: string
  pairedDeviceId: string
  pairedDeviceName: string
}

export function generateToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '365d' })
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload
  } catch {
    return null
  }
}


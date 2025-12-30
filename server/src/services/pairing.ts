interface PairingData {
  deviceId: string
  deviceName: string
  socketId: string
  expiresAt: number
}

const pairingCodes = new Map<string, PairingData>()

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 6
const CODE_TTL = 5 * 60 * 1000

function generateCode(): string {
  let code = ''
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
  }
  return code
}

export function createPairingCode(deviceId: string, deviceName: string, socketId: string): string {
  for (const [code, data] of pairingCodes.entries()) {
    if (data.deviceId === deviceId) {
      pairingCodes.delete(code)
    }
  }

  let code: string
  do {
    code = generateCode()
  } while (pairingCodes.has(code))

  pairingCodes.set(code, {
    deviceId,
    deviceName,
    socketId,
    expiresAt: Date.now() + CODE_TTL
  })

  setTimeout(() => {
    pairingCodes.delete(code)
  }, CODE_TTL)

  return code
}

export function verifyPairingCode(code: string): PairingData | null {
  const data = pairingCodes.get(code.toUpperCase())
  if (!data) return null
  if (Date.now() > data.expiresAt) {
    pairingCodes.delete(code)
    return null
  }
  return data
}

export function consumePairingCode(code: string): PairingData | null {
  const data = verifyPairingCode(code)
  if (data) {
    pairingCodes.delete(code.toUpperCase())
  }
  return data
}

export function cleanupExpiredCodes(): void {
  const now = Date.now()
  for (const [code, data] of pairingCodes.entries()) {
    if (now > data.expiresAt) {
      pairingCodes.delete(code)
    }
  }
}


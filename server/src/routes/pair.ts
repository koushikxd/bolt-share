import { Router, Request, Response } from 'express'
import { v4 as uuidv4 } from 'uuid'
import { createPairingCode, consumePairingCode } from '../services/pairing.js'
import { generateToken } from '../services/jwt.js'

const router = Router()

interface GenerateBody {
  deviceId?: string
  deviceName: string
  socketId: string
}

interface VerifyBody {
  code: string
  deviceId?: string
  deviceName: string
}

router.post('/generate', (req: Request<object, object, GenerateBody>, res: Response) => {
  const { deviceName, socketId } = req.body
  const deviceId = req.body.deviceId || uuidv4()

  if (!deviceName || !socketId) {
    res.status(400).json({ error: 'deviceName and socketId are required' })
    return
  }

  const code = createPairingCode(deviceId, deviceName, socketId)

  res.json({
    code,
    deviceId,
    expiresIn: 300
  })
})

router.post('/verify', (req: Request<object, object, VerifyBody>, res: Response) => {
  const { code, deviceName } = req.body
  const deviceId = req.body.deviceId || uuidv4()

  if (!code || !deviceName) {
    res.status(400).json({ error: 'code and deviceName are required' })
    return
  }

  const pairingData = consumePairingCode(code)
  if (!pairingData) {
    res.status(400).json({ error: 'Invalid or expired pairing code' })
    return
  }

  const tokenForRequester = generateToken({
    deviceId,
    deviceName,
    pairedDeviceId: pairingData.deviceId,
    pairedDeviceName: pairingData.deviceName
  })

  const tokenForInitiator = generateToken({
    deviceId: pairingData.deviceId,
    deviceName: pairingData.deviceName,
    pairedDeviceId: deviceId,
    pairedDeviceName: deviceName
  })

  res.json({
    token: tokenForRequester,
    deviceId,
    pairedDeviceId: pairingData.deviceId,
    pairedDeviceName: pairingData.deviceName,
    initiatorToken: tokenForInitiator,
    initiatorSocketId: pairingData.socketId
  })
})

export default router


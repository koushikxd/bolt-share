interface ConnectionData {
  socketId: string
  pairedDeviceId: string
  deviceName: string
}

const connections = new Map<string, ConnectionData>()

export function addConnection(deviceId: string, socketId: string, pairedDeviceId: string, deviceName: string): void {
  connections.set(deviceId, { socketId, pairedDeviceId, deviceName })
}

export function removeConnection(deviceId: string): void {
  connections.delete(deviceId)
}

export function removeConnectionBySocketId(socketId: string): string | null {
  for (const [deviceId, data] of connections.entries()) {
    if (data.socketId === socketId) {
      connections.delete(deviceId)
      return deviceId
    }
  }
  return null
}

export function getConnection(deviceId: string): ConnectionData | null {
  return connections.get(deviceId) || null
}

export function getPairedDeviceSocketId(deviceId: string): string | null {
  const connection = connections.get(deviceId)
  if (!connection) return null
  
  const pairedConnection = connections.get(connection.pairedDeviceId)
  return pairedConnection?.socketId || null
}

export function isDeviceOnline(deviceId: string): boolean {
  return connections.has(deviceId)
}

export function getOnlineDevices(): string[] {
  return Array.from(connections.keys())
}


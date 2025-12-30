import { useState, useEffect } from 'react'

interface PairingViewProps {
  onComplete: () => void
}

type Mode = 'choice' | 'generate' | 'enter'

export default function PairingView({ onComplete }: PairingViewProps) {
  const [mode, setMode] = useState<Mode>('choice')
  const [deviceName, setDeviceName] = useState('')
  const [code, setCode] = useState('')
  const [generatedCode, setGeneratedCode] = useState('')
  const [timeLeft, setTimeLeft] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const savedName = localStorage.getItem('boltshare_device_name')
    if (savedName) {
      setDeviceName(savedName)
    } else {
      const defaultName = `${navigator.platform} Browser`
      setDeviceName(defaultName)
    }
  }, [])

  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(t => t - 1), 1000)
      return () => clearTimeout(timer)
    } else if (generatedCode && timeLeft === 0) {
      setGeneratedCode('')
      setMode('choice')
    }
  }, [timeLeft, generatedCode])

  async function handleGenerateCode() {
    if (!deviceName.trim()) {
      setError('Please enter a device name')
      return
    }

    setLoading(true)
    setError('')

    try {
      localStorage.setItem('boltshare_device_name', deviceName)
      const response = await chrome.runtime.sendMessage({
        type: 'GENERATE_PAIRING_CODE',
        payload: { deviceName }
      })

      if (response.error) {
        throw new Error(response.error)
      }

      setGeneratedCode(response.code)
      setTimeLeft(response.expiresIn)
      setMode('generate')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate code')
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifyCode() {
    if (!deviceName.trim()) {
      setError('Please enter a device name')
      return
    }

    if (!code.trim() || code.length < 6) {
      setError('Please enter a valid 6-character code')
      return
    }

    setLoading(true)
    setError('')

    try {
      localStorage.setItem('boltshare_device_name', deviceName)
      const response = await chrome.runtime.sendMessage({
        type: 'VERIFY_PAIRING_CODE',
        payload: { code: code.toUpperCase(), deviceName }
      })

      if (response.error) {
        throw new Error(response.error)
      }

      onComplete()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to verify code')
    } finally {
      setLoading(false)
    }
  }

  function formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="popup-container">
      <div className="pairing-container">
        <div className="pairing-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2v4m0 12v4M2 12h4m12 0h4" />
            <circle cx="12" cy="12" r="4" />
          </svg>
        </div>

        <h1 className="pairing-title">Pair Your Devices</h1>
        <p className="pairing-description">
          Connect two devices to start sharing links instantly. Generate a code on one device and enter it on the other.
        </p>

        {error && <div className="error-message">{error}</div>}

        {mode === 'choice' && (
          <div className="pairing-actions">
            <div className="input-group">
              <label className="input-label">Device Name</label>
              <input
                type="text"
                className="input"
                value={deviceName}
                onChange={e => setDeviceName(e.target.value)}
                placeholder="My MacBook"
              />
            </div>

            <button
              className="btn btn-primary"
              onClick={handleGenerateCode}
              disabled={loading || !deviceName.trim()}
            >
              {loading ? 'Generating...' : 'Generate Pairing Code'}
            </button>

            <div className="divider">
              <span className="divider-line" />
              <span className="divider-text">or</span>
              <span className="divider-line" />
            </div>

            <button
              className="btn btn-secondary"
              onClick={() => setMode('enter')}
            >
              Enter Code from Other Device
            </button>
          </div>
        )}

        {mode === 'generate' && (
          <div className="pairing-actions">
            <div className="pairing-code-display">
              <div className="pairing-code">{generatedCode}</div>
              <div className="pairing-timer">
                Expires in {formatTime(timeLeft)}
              </div>
            </div>

            <p className="pairing-description">
              Enter this code on your other device to complete pairing.
            </p>

            <button
              className="btn btn-secondary"
              onClick={() => {
                setGeneratedCode('')
                setMode('choice')
              }}
            >
              Cancel
            </button>
          </div>
        )}

        {mode === 'enter' && (
          <div className="pairing-actions">
            <div className="input-group">
              <label className="input-label">Device Name</label>
              <input
                type="text"
                className="input"
                value={deviceName}
                onChange={e => setDeviceName(e.target.value)}
                placeholder="My MacBook"
              />
            </div>

            <div className="input-group">
              <label className="input-label">Pairing Code</label>
              <input
                type="text"
                className="input code"
                value={code}
                onChange={e => setCode(e.target.value.toUpperCase().slice(0, 6))}
                placeholder="A3F8K9"
                maxLength={6}
              />
            </div>

            <button
              className="btn btn-primary"
              onClick={handleVerifyCode}
              disabled={loading || !code.trim() || code.length < 6}
            >
              {loading ? 'Verifying...' : 'Connect Devices'}
            </button>

            <button
              className="btn btn-secondary"
              onClick={() => {
                setCode('')
                setMode('choice')
              }}
            >
              Back
            </button>
          </div>
        )}
      </div>
    </div>
  )
}


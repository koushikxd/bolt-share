import { useState } from 'react'
import type { Settings, DeviceInfo } from '../../types'

interface SettingsViewProps {
  settings: Settings
  deviceInfo: DeviceInfo
  onSettingsChange: (settings: Partial<Settings>) => void
  onUnpair: () => void
}

export default function SettingsView({
  settings,
  deviceInfo,
  onSettingsChange,
  onUnpair
}: SettingsViewProps) {
  const [showUnpairConfirm, setShowUnpairConfirm] = useState(false)

  function getInitials(name: string): string {
    return name
      .split(' ')
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <>
      <div className="section">
        <div className="section-header">
          <span className="section-title">Paired Device</span>
        </div>
        <div className="section-content">
          <div className="device-info">
            <div className="device-avatar">
              {getInitials(deviceInfo.pairedDeviceName)}
            </div>
            <div className="device-details">
              <div className="device-name">{deviceInfo.pairedDeviceName}</div>
              <div className="device-id">{deviceInfo.pairedDeviceId.slice(0, 8)}...</div>
            </div>
          </div>

          <div className="device-info" style={{ marginTop: '8px', background: 'var(--bg-hover)' }}>
            <div className="device-avatar" style={{ background: 'var(--bg-tertiary)' }}>
              {getInitials(deviceInfo.deviceName)}
            </div>
            <div className="device-details">
              <div className="device-name">{deviceInfo.deviceName}</div>
              <div className="device-id">This device</div>
            </div>
          </div>
        </div>
      </div>

      <div className="section">
        <div className="section-header">
          <span className="section-title">Preferences</span>
        </div>
        <div className="section-content">
          <div className="settings-section">
            <div className="setting-item">
              <div className="setting-info">
                <span className="setting-label">Auto-open links</span>
                <span className="setting-description">
                  Automatically open received links in a new tab
                </span>
              </div>
              <div
                className={`toggle ${settings.autoOpen ? 'active' : ''}`}
                onClick={() => onSettingsChange({ autoOpen: !settings.autoOpen })}
              >
                <div className="toggle-knob" />
              </div>
            </div>

            <div className="setting-item">
              <div className="setting-info">
                <span className="setting-label">Notifications</span>
                <span className="setting-description">
                  Show notification when a link is received
                </span>
              </div>
              <div
                className={`toggle ${settings.notifications ? 'active' : ''}`}
                onClick={() => onSettingsChange({ notifications: !settings.notifications })}
              >
                <div className="toggle-knob" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="section">
        <div className="section-header">
          <span className="section-title">Danger Zone</span>
        </div>
        <div className="section-content">
          {!showUnpairConfirm ? (
            <button
              className="btn btn-danger"
              onClick={() => setShowUnpairConfirm(true)}
              style={{ width: '100%' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18.36 6.64a9 9 0 11-12.73 0M12 2v10" />
              </svg>
              Unpair Devices
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                Are you sure? You'll need to pair again to share links.
              </p>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => setShowUnpairConfirm(false)}
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-danger"
                  onClick={onUnpair}
                  style={{ flex: 1 }}
                >
                  Unpair
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}


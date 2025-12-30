import { useState, useEffect } from 'react'
import { v4 as uuidv4 } from 'uuid'
import type { Link } from '../../types'

interface SendLinkProps {
  pairedDeviceName: string
  pairedDeviceOnline: boolean
  outgoingLinks: Link[]
  onLinkSent: (link: Link) => void
}

interface CurrentTab {
  url: string
  title: string
}

export default function SendLink({
  pairedDeviceName,
  pairedDeviceOnline,
  outgoingLinks,
  onLinkSent
}: SendLinkProps) {
  const [currentTab, setCurrentTab] = useState<CurrentTab | null>(null)
  const [sending, setSending] = useState(false)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    loadCurrentTab()
  }, [])

  async function loadCurrentTab() {
    const tab = await chrome.runtime.sendMessage({ type: 'GET_CURRENT_TAB' })
    if (tab) {
      setCurrentTab(tab)
    }
  }

  async function handleSend() {
    if (!currentTab?.url) return

    setSending(true)
    setSuccess(false)

    const link: Link = {
      id: uuidv4(),
      url: currentTab.url,
      title: currentTab.title || currentTab.url,
      timestamp: Date.now(),
      status: 'pending',
      direction: 'outgoing'
    }

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'SEND_LINK',
        payload: { url: currentTab.url, title: currentTab.title || currentTab.url }
      })

      if (response.success) {
        link.status = 'sent'
        setSuccess(true)
        setTimeout(() => setSuccess(false), 2000)
      }

      onLinkSent(link)
    } catch (error) {
      console.error('Failed to send link:', error)
    } finally {
      setSending(false)
    }
  }

  function getFavicon(url: string): string {
    try {
      const urlObj = new URL(url)
      return urlObj.hostname.charAt(0).toUpperCase()
    } catch {
      return '?'
    }
  }

  function formatTime(timestamp: number): string {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()

    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    return date.toLocaleDateString()
  }

  return (
    <>
      <div className="section">
        <div className="section-header">
          <span className="section-title">Current Tab</span>
        </div>
        <div className="section-content">
          <div className="current-tab">
            {currentTab ? (
              <>
                <div className="tab-info">
                  <div className="tab-favicon">{getFavicon(currentTab.url)}</div>
                  <div className="tab-details">
                    <div className="tab-title">{currentTab.title || 'Untitled'}</div>
                    <div className="tab-url">{currentTab.url}</div>
                  </div>
                </div>

                {success && (
                  <div className="success-message">
                    Link sent to {pairedDeviceName}!
                  </div>
                )}

                <button
                  className="btn btn-primary"
                  onClick={handleSend}
                  disabled={sending}
                >
                  {sending ? (
                    <>
                      <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                      Sending...
                    </>
                  ) : (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                      </svg>
                      Send to {pairedDeviceName}
                    </>
                  )}
                </button>

                {!pairedDeviceOnline && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                    {pairedDeviceName} is offline. Link will be sent when they come online.
                  </p>
                )}
              </>
            ) : (
              <div className="empty-state">
                <p className="empty-text">No active tab found</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {outgoingLinks.length > 0 && (
        <div className="section">
          <div className="section-header">
            <span className="section-title">Sent Links</span>
          </div>
          <div className="links-list">
            {outgoingLinks.slice(0, 5).map(link => (
              <div key={link.id} className="link-item">
                <div className="link-icon outgoing">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                  </svg>
                </div>
                <div className="link-info">
                  <div className="link-title">{link.title}</div>
                  <div className="link-meta">
                    <span>{formatTime(link.timestamp)}</span>
                    <span className={`link-status ${link.status}`}>{link.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}


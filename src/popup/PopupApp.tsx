import { useState, useEffect } from 'react'
import type { AuthStatus, Link, Settings } from '../types'
import PairingView from './components/PairingView'
import SendLink from './components/SendLink'
import ReceivedLinks from './components/ReceivedLinks'
import SettingsView from './components/Settings'

type Tab = 'send' | 'received' | 'settings'

export default function PopupApp() {
  const [loading, setLoading] = useState(true)
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null)
  const [links, setLinks] = useState<Link[]>([])
  const [settings, setSettings] = useState<Settings>({ autoOpen: false, notifications: true })
  const [activeTab, setActiveTab] = useState<Tab>('send')
  const [pairedDeviceOnline, setPairedDeviceOnline] = useState(false)

  useEffect(() => {
    loadInitialData()

    const handleMessage = (message: Record<string, unknown>) => {
      switch (message.type) {
        case 'LINK_RECEIVED':
          setLinks(prev => [message.link as Link, ...prev])
          break
        case 'LINK_DELIVERED':
          setLinks(prev =>
            prev.map(l => (l.id === message.linkId ? { ...l, status: 'delivered' as const } : l))
          )
          break
        case 'PAIRED_DEVICE_STATUS':
          setPairedDeviceOnline(message.online as boolean)
          break
        case 'PAIRING_COMPLETE':
          loadInitialData()
          break
      }
    }

    chrome.runtime.onMessage.addListener(handleMessage)
    return () => chrome.runtime.onMessage.removeListener(handleMessage)
  }, [])

  async function loadInitialData() {
    try {
      const [status, linksData, settingsData] = await Promise.all([
        chrome.runtime.sendMessage({ type: 'GET_AUTH_STATUS' }),
        chrome.runtime.sendMessage({ type: 'GET_LINKS' }),
        chrome.runtime.sendMessage({ type: 'GET_SETTINGS' })
      ])

      setAuthStatus(status)
      setLinks(linksData || [])
      setSettings(settingsData)
      setPairedDeviceOnline(status.pairedDeviceOnline)
    } catch (error) {
      console.error('Failed to load data:', error)
    } finally {
      setLoading(false)
    }
  }

  function handlePairingComplete() {
    loadInitialData()
  }

  async function handleUnpair() {
    await chrome.runtime.sendMessage({ type: 'UNPAIR' })
    setAuthStatus({ isPaired: false, deviceInfo: null, pairedDeviceOnline: false })
    setLinks([])
  }

  async function handleSettingsChange(newSettings: Partial<Settings>) {
    const updated = await chrome.runtime.sendMessage({
      type: 'UPDATE_SETTINGS',
      payload: newSettings
    })
    setSettings(updated)
  }

  async function handleLinkSent(link: Link) {
    setLinks(prev => [link, ...prev])
  }

  async function handleLinkClick(link: Link) {
    if (link.direction === 'incoming') {
      chrome.tabs.create({ url: link.url, active: true })
      await chrome.runtime.sendMessage({
        type: 'MARK_LINK_OPENED',
        payload: { linkId: link.id }
      })
      setLinks(prev =>
        prev.map(l => (l.id === link.id ? { ...l, status: 'opened' } : l))
      )
    }
  }

  async function handleClearLinks() {
    await chrome.runtime.sendMessage({ type: 'CLEAR_LINKS' })
    setLinks([])
  }

  if (loading) {
    return (
      <div className="popup-container">
        <div className="loading">
          <div className="spinner" />
        </div>
      </div>
    )
  }

  if (!authStatus?.isPaired) {
    return <PairingView onComplete={handlePairingComplete} />
  }

  const incomingLinks = links.filter(l => l.direction === 'incoming')
  const outgoingLinks = links.filter(l => l.direction === 'outgoing')
  const unreadCount = incomingLinks.filter(l => l.status === 'received').length

  return (
    <div className="popup-container">
      <header className="header">
        <div className="header-left">
          <img src="../images/react.png" alt="Bolt Share" className="logo" />
          <span className="header-title">Bolt Share</span>
        </div>
        <div className="status-indicator">
          <span className={`status-dot ${pairedDeviceOnline ? 'online' : 'offline'}`} />
          <span>{pairedDeviceOnline ? 'Online' : 'Offline'}</span>
        </div>
      </header>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'send' ? 'active' : ''}`}
          onClick={() => setActiveTab('send')}
        >
          Send
        </button>
        <button
          className={`tab ${activeTab === 'received' ? 'active' : ''}`}
          onClick={() => setActiveTab('received')}
        >
          Received
          {unreadCount > 0 && <span className="tab-badge">{unreadCount}</span>}
        </button>
        <button
          className={`tab ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          Settings
        </button>
      </div>

      <div className="content">
        {activeTab === 'send' && (
          <SendLink
            pairedDeviceName={authStatus.deviceInfo?.pairedDeviceName || 'Device'}
            pairedDeviceOnline={pairedDeviceOnline}
            outgoingLinks={outgoingLinks}
            onLinkSent={handleLinkSent}
          />
        )}

        {activeTab === 'received' && (
          <ReceivedLinks
            links={incomingLinks}
            onLinkClick={handleLinkClick}
            onClear={handleClearLinks}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            deviceInfo={authStatus.deviceInfo!}
            onSettingsChange={handleSettingsChange}
            onUnpair={handleUnpair}
          />
        )}
      </div>
    </div>
  )
}


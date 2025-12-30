import type { Link } from '../../types'

interface ReceivedLinksProps {
  links: Link[]
  onLinkClick: (link: Link) => void
  onClear: () => void
}

export default function ReceivedLinks({ links, onLinkClick, onClear }: ReceivedLinksProps) {
  function formatTime(timestamp: number): string {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()

    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    return date.toLocaleDateString()
  }

  function getFavicon(url: string): string {
    try {
      const urlObj = new URL(url)
      return urlObj.hostname.charAt(0).toUpperCase()
    } catch {
      return '?'
    }
  }

  if (links.length === 0) {
    return (
      <div className="section">
        <div className="section-content">
          <div className="empty-state">
            <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v14a2 2 0 002 2h7" />
              <path d="M16 19h6m-3-3v6" />
            </svg>
            <p className="empty-text">No received links yet</p>
            <p className="empty-text" style={{ fontSize: '0.75rem', marginTop: '4px' }}>
              Links shared from your paired device will appear here
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="section">
      <div className="section-header">
        <span className="section-title">Received Links ({links.length})</span>
        <button
          className="btn btn-secondary btn-icon"
          onClick={onClear}
          title="Clear all"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2" />
          </svg>
        </button>
      </div>
      <div className="links-list">
        {links.map(link => (
          <div
            key={link.id}
            className="link-item"
            onClick={() => onLinkClick(link)}
          >
            <div className="link-icon incoming">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
            </div>
            <div className="link-info">
              <div className="link-title">{link.title}</div>
              <div className="link-meta">
                <span>{link.senderDeviceName}</span>
                <span>•</span>
                <span>{formatTime(link.timestamp)}</span>
                <span className={`link-status ${link.status}`}>
                  {link.status === 'received' ? 'new' : link.status}
                </span>
              </div>
            </div>
            <div style={{ color: 'var(--text-muted)' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
              </svg>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}


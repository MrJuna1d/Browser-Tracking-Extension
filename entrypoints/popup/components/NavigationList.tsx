interface NavigationEntry {
  timestamp: number;
  fromUrl: string;
  toUrl: string;
  linkText?: string;
  linkHref?: string;
  screenshot?: string;
  type?: 'navigation' | 'input' | 'click' | 'tab';
  inputValue?: string;
  inputType?: string;
  inputLabel?: string;
  inputSelector?: string;
  clickX?: number;
  clickY?: number;
  clickElement?: string;
  clickSelector?: string;
  tabId?: number;
  tabOpenTime?: number;
  tabCloseTime?: number;
  tabDuration?: number;
  tabTitle?: string;
  tabUrl?: string;
}

interface NavigationListProps {
  entries: NavigationEntry[];
  onScreenshotClick: (screenshot: string) => void;
  formatTime: (timestamp: number) => string;
  formatDuration: (milliseconds: number) => string;
  formatUrl: (url: string) => string;
}

export function NavigationList({
  entries,
  onScreenshotClick,
  formatTime,
  formatDuration,
  formatUrl
}: NavigationListProps) {
  if (entries.length === 0) {
    return (
      <div style={{ 
        maxHeight: '400px', 
        overflowY: 'auto',
        border: '1px solid #ddd',
        borderRadius: '4px'
      }}>
        <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
          No navigation tracked yet. Click "Start Tracking" and browse the web!
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      maxHeight: '400px', 
      overflowY: 'auto',
      border: '1px solid #ddd',
      borderRadius: '4px'
    }}>
      <div>
        {[...entries].reverse().map((entry, index) => (
          <div 
            key={entries.length - index}
            style={{
              padding: '12px',
              borderBottom: '1px solid #eee',
              fontSize: '13px',
              display: 'flex',
              gap: '12px',
              backgroundColor: entry.type === 'input' ? '#f0f7ff' : entry.type === 'click' ? '#fff8f0' : entry.type === 'tab' ? '#f3e5f5' : 'transparent'
            }}
          >
            {/* Screenshot thumbnail */}
            {entry.screenshot && (
              <div 
                onClick={() => onScreenshotClick(entry.screenshot!)}
                style={{
                  flexShrink: 0,
                  width: '120px',
                  height: '80px',
                  cursor: 'pointer',
                  border: `2px solid ${entry.type === 'input' ? '#4CAF50' : entry.type === 'click' ? '#FF9800' : '#ddd'}`,
                  borderRadius: '4px',
                  overflow: 'hidden',
                  transition: 'border-color 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = '#2196F3'}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = entry.type === 'input' ? '#4CAF50' : entry.type === 'click' ? '#FF9800' : '#ddd'}
              >
                <img 
                  src={entry.screenshot} 
                  alt="Page screenshot"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }}
                />
              </div>
            )}
            
            {/* Navigation/Input info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ 
                color: '#666', 
                fontSize: '11px',
                marginBottom: '4px'
              }}>
                {formatTime(entry.timestamp)}
                {entry.type === 'input' && (
                  <span style={{
                    marginLeft: '8px',
                    padding: '2px 6px',
                    backgroundColor: '#4CAF50',
                    color: 'white',
                    borderRadius: '3px',
                    fontSize: '10px',
                    fontWeight: 'bold'
                  }}>
                    INPUT
                  </span>
                )}
                {entry.type === 'click' && (
                  <span style={{
                    marginLeft: '8px',
                    padding: '2px 6px',
                    backgroundColor: '#FF9800',
                    color: 'white',
                    borderRadius: '3px',
                    fontSize: '10px',
                    fontWeight: 'bold'
                  }}>
                    CLICK
                  </span>
                )}
                {entry.type === 'tab' && (
                  <span style={{
                    marginLeft: '8px',
                    padding: '2px 6px',
                    backgroundColor: '#9C27B0',
                    color: 'white',
                    borderRadius: '3px',
                    fontSize: '10px',
                    fontWeight: 'bold'
                  }}>
                    TAB
                  </span>
                )}
              </div>
              
              {/* Display click entries */}
              {entry.type === 'click' ? (
                <>
                  <div style={{ 
                    color: '#FF9800',
                    marginBottom: '4px',
                    fontWeight: 'bold',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    🖱️ {entry.clickElement}
                  </div>
                  
                  <div style={{ 
                    marginBottom: '4px',
                    display: 'flex',
                    gap: '12px',
                    fontSize: '12px'
                  }}>
                    <div style={{ 
                      padding: '4px 8px',
                      backgroundColor: 'white',
                      border: '1px solid #FF9800',
                      borderRadius: '4px',
                      fontFamily: 'monospace',
                      color: '#323131ff'
                    }}>
                      X: {entry.clickX}px
                    </div>
                    <div style={{ 
                      padding: '4px 8px',
                      backgroundColor: 'white',
                      border: '1px solid #FF9800',
                      borderRadius: '4px',
                      fontFamily: 'monospace',
                      color: '#323131ff'
                    }}>
                      Y: {entry.clickY}px
                    </div>
                  </div>
                  
                  <div style={{ fontSize: '11px', color: '#999' }}>
                    <span style={{ color: '#666' }}>Selector:</span> {entry.clickSelector}
                  </div>
                  
                  <div style={{ fontSize: '11px', color: '#999', marginTop: '2px' }}>
                    <span style={{ color: '#666' }}>Page:</span> {formatUrl(entry.fromUrl)}
                  </div>
                </>
              ) :
              /* Display input entries differently */
              entry.type === 'input' ? (
                <>
                  <div style={{ 
                    color: '#4CAF50',
                    marginBottom: '4px',
                    fontWeight: 'bold',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    📝 {entry.inputLabel} ({entry.inputType})
                  </div>
                  
                  <div style={{ 
                    marginBottom: '4px',
                    padding: '8px',
                    backgroundColor: 'white',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontFamily: 'monospace',
                    fontSize: '12px',
                    maxHeight: '60px',
                    overflowY: 'auto',
                    wordBreak: 'break-word',
                    color: '#323131ff'
                  }}>
                    {entry.inputValue}
                  </div>
                  
                  <div style={{ fontSize: '11px', color: '#999' }}>
                    <span style={{ color: '#666' }}>Selector:</span> {entry.inputSelector}
                  </div>
                  
                  <div style={{ fontSize: '11px', color: '#999', marginTop: '2px' }}>
                    <span style={{ color: '#666' }}>Page:</span> {formatUrl(entry.fromUrl)}
                  </div>
                </>
              ) :
              /* Display tab session entries */
              entry.type === 'tab' ? (
                <>
                  <div style={{ 
                    color: '#9C27B0',
                    marginBottom: '4px',
                    fontWeight: 'bold',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    📑 {entry.tabTitle}
                  </div>
                  
                  <div style={{ 
                    marginBottom: '8px',
                    fontSize: '12px',
                    color: '#666'
                  }}>
                    {formatUrl(entry.tabUrl || entry.fromUrl)}
                  </div>
                  
                  <div style={{ 
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '8px',
                    marginBottom: '8px'
                  }}>
                    <div style={{ 
                      padding: '6px',
                      backgroundColor: 'white',
                      border: '1px solid #9C27B0',
                      borderRadius: '4px',
                      fontSize: '11px'
                    }}>
                      <div style={{ color: '#999', fontSize: '10px' }}>Opened</div>
                      <div style={{ fontWeight: 'bold', marginTop: '2px', color: '#323131ff' }}>
                        {entry.tabOpenTime ? formatTime(entry.tabOpenTime) : 'Unknown'}
                      </div>
                    </div>
                    
                    <div style={{ 
                      padding: '6px',
                      backgroundColor: 'white',
                      border: '1px solid #9C27B0',
                      borderRadius: '4px',
                      fontSize: '11px'
                    }}>
                      <div style={{ color: '#999', fontSize: '10px' }}>Closed</div>
                      <div style={{ fontWeight: 'bold', marginTop: '2px', color: '#323131ff' }}>
                        {entry.tabCloseTime ? formatTime(entry.tabCloseTime) : 'Unknown'}
                      </div>
                    </div>
                  </div>
                  
                  <div style={{ 
                    padding: '8px',
                    backgroundColor: 'white',
                    border: '2px solid #9C27B0',
                    borderRadius: '4px',
                    textAlign: 'center'
                  }}>
                    <div style={{ color: '#999', fontSize: '10px', marginBottom: '2px' }}>Duration</div>
                    <div style={{ 
                      fontSize: '16px', 
                      fontWeight: 'bold',
                      color: '#9C27B0',
                      fontFamily: 'monospace'
                    }}>
                      ⏱️ {entry.tabDuration ? formatDuration(entry.tabDuration) : '0s'}
                    </div>
                  </div>
                  
                  <div style={{ fontSize: '11px', color: '#999', marginTop: '6px' }}>
                    <span style={{ color: '#666' }}>Tab ID:</span> {entry.tabId}
                  </div>
                </>
              ) : (
                /* Display regular navigation entries */
                <>
                  {entry.linkText && (
                    <div style={{ 
                      color: '#2196F3',
                      marginBottom: '4px',
                      fontWeight: 'bold',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      Clicked: "{entry.linkText}"
                    </div>
                  )}
                  
                  <div style={{ marginBottom: '4px' }}>
                    <span style={{ color: '#999' }}>From:</span>{' '}
                    <span style={{ fontSize: '12px' }}>{formatUrl(entry.fromUrl)}</span>
                  </div>
                  
                  <div>
                    <span style={{ color: '#999' }}>To:</span>{' '}
                    <span style={{ fontSize: '12px', color: '#4CAF50' }}>
                      {formatUrl(entry.toUrl)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

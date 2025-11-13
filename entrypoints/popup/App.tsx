import { useState, useEffect } from 'react';
import './App.css';
import { storage } from '#imports';
import { browser } from 'wxt/browser';

interface NavigationEntry {
  timestamp: number;
  fromUrl: string;
  toUrl: string;
  linkText?: string;
  linkHref?: string;
}

function App() {
  const [isTracking, setIsTracking] = useState(false);
  const [navigationHistory, setNavigationHistory] = useState<NavigationEntry[]>([]);

  useEffect(() => {
    // Load initial state
    Promise.all([
      storage.getItem<boolean>('local:isTracking'),
      storage.getItem<NavigationEntry[]>('local:navigationHistory')
    ]).then(([tracking, history]) => {
      setIsTracking(tracking || false);
      setNavigationHistory(history || []);
    });

    // Listen for updates from background script
    const handleMessage = (message: any) => {
      if (message.type === 'NAVIGATION_UPDATE') {
        setNavigationHistory(message.history);
      } else if (message.type === 'TRACKING_STATE_CHANGED') {
        setIsTracking(message.isTracking);
      }
    };

    browser.runtime.onMessage.addListener(handleMessage);

    return () => {
      browser.runtime.onMessage.removeListener(handleMessage);
    };
  }, []);

  const handleStartTracking = async () => {
    await browser.runtime.sendMessage({ type: 'START_TRACKING' });
    setIsTracking(true);
  };

  const handleStopTracking = async () => {
    await browser.runtime.sendMessage({ type: 'STOP_TRACKING' });
    setIsTracking(false);
  };

  const handleClearHistory = async () => {
    await browser.runtime.sendMessage({ type: 'CLEAR_HISTORY' });
    setNavigationHistory([]);
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(navigationHistory, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `navigation-history-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const formatUrl = (url: string) => {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname + urlObj.pathname;
    } catch {
      return url;
    }
  };

  return (
    <div style={{ width: '500px', padding: '20px' }}>
      <h1 style={{ fontSize: '24px', marginBottom: '20px' }}>Link Navigation Tracker</h1>
      
      <div style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
        {!isTracking ? (
          <button 
            onClick={handleStartTracking}
            style={{
              padding: '10px 20px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            ▶ Start Tracking
          </button>
        ) : (
          <button 
            onClick={handleStopTracking}
            style={{
              padding: '10px 20px',
              backgroundColor: '#f44336',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            ⏸ Stop Tracking
          </button>
        )}
        
        <button 
          onClick={handleClearHistory}
          style={{
            padding: '10px 20px',
            backgroundColor: '#ff9800',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '16px'
          }}
        >
          Clear History
        </button>

        {navigationHistory.length > 0 && (
          <button 
            onClick={handleExport}
            style={{
              padding: '10px 20px',
              backgroundColor: '#2196F3',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            Export JSON
          </button>
        )}
      </div>

      <div style={{ 
        marginBottom: '10px',
        padding: '10px',
        backgroundColor: isTracking ? '#12e2abff' : '#ffebee',
        borderRadius: '4px',
        fontWeight: 'bold'
      }}>
        Status: {isTracking ? '🟢 Tracking Active' : '🔴 Tracking Stopped'}
      </div>

      <div style={{ 
        marginBottom: '10px',
        fontSize: '14px',
        color: '#666'
      }}>
        Total navigations: {navigationHistory.length}
      </div>

      <div style={{ 
        maxHeight: '400px', 
        overflowY: 'auto',
        border: '1px solid #ddd',
        borderRadius: '4px'
      }}>
        {navigationHistory.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
            No navigation tracked yet. Click "Start Tracking" and browse the web!
          </div>
        ) : (
          <div>
            {[...navigationHistory].reverse().map((entry, index) => (
              <div 
                key={navigationHistory.length - index}
                style={{
                  padding: '12px',
                  borderBottom: '1px solid #eee',
                  fontSize: '13px'
                }}
              >
                <div style={{ 
                  color: '#666', 
                  fontSize: '11px',
                  marginBottom: '4px'
                }}>
                  {formatTime(entry.timestamp)}
                </div>
                
                {entry.linkText && (
                  <div style={{ 
                    color: '#2196F3',
                    marginBottom: '4px',
                    fontWeight: 'bold'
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
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;

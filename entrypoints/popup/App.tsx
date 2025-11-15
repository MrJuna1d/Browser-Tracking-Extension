import { useState, useEffect } from 'react';
import './App.css';
import { storage } from '#imports';
import { browser } from 'wxt/browser';
import jsPDF from 'jspdf';

interface NavigationEntry {
  timestamp: number;
  fromUrl: string;
  toUrl: string;
  linkText?: string;
  linkHref?: string;
  screenshot?: string; // Base64 encoded screenshot
  type?: 'navigation' | 'input' | 'click' | 'tab'; // Entry type
  inputValue?: string; // Text that was entered
  inputType?: string; // Type of input (text, email, textarea, etc.)
  inputLabel?: string; // Label or placeholder of the input
  inputSelector?: string; // CSS selector to identify the input
  clickX?: number; // X coordinate of click
  clickY?: number; // Y coordinate of click
  clickElement?: string; // Description of clicked element
  clickSelector?: string; // CSS selector of clicked element
  // Tab tracking fields
  tabId?: number;
  tabOpenTime?: number;
  tabCloseTime?: number;
  tabDuration?: number;
  tabTitle?: string;
  tabUrl?: string;
}

function App() {
  const [isTracking, setIsTracking] = useState(false);
  const [navigationHistory, setNavigationHistory] = useState<NavigationEntry[]>([]);
  const [selectedScreenshot, setSelectedScreenshot] = useState<string | null>(null);
  const [denyList, setDenyList] = useState<string[]>([]);
  const [newDenyUrl, setNewDenyUrl] = useState('');
  const [showDenyList, setShowDenyList] = useState(false);

  useEffect(() => {
    // Load initial state
    Promise.all([
      storage.getItem<boolean>('local:isTracking'),
      storage.getItem<NavigationEntry[]>('local:navigationHistory'),
      storage.getItem<string[]>('local:denyList')
    ]).then(([tracking, history, deny]) => {
      setIsTracking(tracking || false);
      setNavigationHistory(history || []);
      setDenyList(deny || []);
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

  const handleAddToDenyList = async () => {
    if (!newDenyUrl.trim()) return;
    
    try {
      // Normalize URL to just hostname
      let hostname = newDenyUrl.trim();
      
      // If it's a full URL, extract hostname
      if (hostname.startsWith('http://') || hostname.startsWith('https://')) {
        const url = new URL(hostname);
        hostname = url.hostname;
      } else if (!hostname.includes('.')) {
        // If it doesn't look like a domain, add .com
        hostname = hostname + '.com';
      }
      
      // Remove www. prefix if present
      hostname = hostname.replace(/^www\./, '');
      
      if (denyList.includes(hostname)) {
        alert('This domain is already in the deny list!');
        return;
      }
      
      const updatedDenyList = [...denyList, hostname];
      setDenyList(updatedDenyList);
      await storage.setItem('local:denyList', updatedDenyList);
      await browser.runtime.sendMessage({ type: 'UPDATE_DENY_LIST', denyList: updatedDenyList });
      setNewDenyUrl('');
    } catch (error) {
      alert('Invalid URL format. Please enter a valid domain or URL.');
    }
  };

  const handleRemoveFromDenyList = async (domain: string) => {
    const updatedDenyList = denyList.filter(d => d !== domain);
    setDenyList(updatedDenyList);
    await storage.setItem('local:denyList', updatedDenyList);
    await browser.runtime.sendMessage({ type: 'UPDATE_DENY_LIST', denyList: updatedDenyList });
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

  const handleExportPDF = async () => {
    const pdf = new jsPDF();
    let yPosition = 20;
    const pageHeight = pdf.internal.pageSize.height;
    const pageWidth = pdf.internal.pageSize.width;
    const margin = 15;
    const contentWidth = pageWidth - (2 * margin);
    
    // Title
    pdf.setFontSize(18);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Browser Tracking Report', margin, yPosition);
    yPosition += 10;
    
    // Summary
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Generated: ${new Date().toLocaleString()}`, margin, yPosition);
    yPosition += 6;
    pdf.text(`Total Entries: ${navigationHistory.length}`, margin, yPosition);
    yPosition += 10;
    
    // Draw line
    pdf.setLineWidth(0.5);
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 10;
    
    // Process each entry
    for (let i = 0; i < navigationHistory.length; i++) {
      const entry = navigationHistory[i];
      
      // Check if we need a new page
      if (yPosition > pageHeight - 60) {
        pdf.addPage();
        yPosition = 20;
      }
      
      // Entry header
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'bold');
      
      let entryTitle = '';
      let entryColor: [number, number, number] = [0, 0, 0];
      
      if (entry.type === 'click') {
        entryTitle = `🖱️ CLICK - ${entry.clickElement}`;
        entryColor = [255, 152, 0];
      } else if (entry.type === 'input') {
        entryTitle = `📝 INPUT - ${entry.inputLabel}`;
        entryColor = [76, 175, 80];
      } else if (entry.type === 'tab') {
        entryTitle = `📑 TAB - ${entry.tabTitle}`;
        entryColor = [156, 39, 176];
      } else {
        entryTitle = `🔗 NAVIGATION - ${entry.linkText}`;
        entryColor = [33, 150, 243];
      }
      
      pdf.setTextColor(...entryColor);
      pdf.text(`Entry #${i + 1}: ${entryTitle}`, margin, yPosition);
      pdf.setTextColor(0, 0, 0);
      yPosition += 7;
      
      // Timestamp
      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Time: ${formatTime(entry.timestamp)}`, margin, yPosition);
      yPosition += 5;
      
      // Type-specific information
      if (entry.type === 'click') {
        pdf.text(`Position: X=${entry.clickX}px, Y=${entry.clickY}px`, margin, yPosition);
        yPosition += 5;
        pdf.text(`Selector: ${entry.clickSelector}`, margin, yPosition);
        yPosition += 5;
        pdf.text(`Page: ${formatUrl(entry.fromUrl)}`, margin, yPosition);
        yPosition += 5;
      } else if (entry.type === 'input') {
        pdf.text(`Type: ${entry.inputType}`, margin, yPosition);
        yPosition += 5;
        pdf.text(`Value: ${entry.inputValue?.substring(0, 100)}${(entry.inputValue?.length || 0) > 100 ? '...' : ''}`, margin, yPosition);
        yPosition += 5;
        pdf.text(`Selector: ${entry.inputSelector}`, margin, yPosition);
        yPosition += 5;
        pdf.text(`Page: ${formatUrl(entry.fromUrl)}`, margin, yPosition);
        yPosition += 5;
      } else if (entry.type === 'tab') {
        pdf.text(`URL: ${formatUrl(entry.tabUrl || entry.fromUrl)}`, margin, yPosition);
        yPosition += 5;
        if (entry.tabOpenTime) {
          pdf.text(`Opened: ${formatTime(entry.tabOpenTime)}`, margin, yPosition);
          yPosition += 5;
        }
        if (entry.tabCloseTime) {
          pdf.text(`Closed: ${formatTime(entry.tabCloseTime)}`, margin, yPosition);
          yPosition += 5;
        }
        if (entry.tabDuration) {
          pdf.text(`Duration: ${formatDuration(entry.tabDuration)}`, margin, yPosition);
          yPosition += 5;
        }
        pdf.text(`Tab ID: ${entry.tabId}`, margin, yPosition);
        yPosition += 5;
      } else {
        pdf.text(`From: ${formatUrl(entry.fromUrl)}`, margin, yPosition);
        yPosition += 5;
        pdf.text(`To: ${formatUrl(entry.toUrl)}`, margin, yPosition);
        yPosition += 5;
      }
      
      // Add screenshot if available
      if (entry.screenshot) {
        // Check if we need a new page for the screenshot
        if (yPosition > pageHeight - 100) {
          pdf.addPage();
          yPosition = 20;
        }
        
        try {
          const imgWidth = contentWidth;
          const imgHeight = (imgWidth * 9) / 16; // Assuming 16:9 aspect ratio
          
          pdf.text('Screenshot:', margin, yPosition);
          yPosition += 5;
          
          pdf.addImage(entry.screenshot, 'PNG', margin, yPosition, imgWidth, imgHeight);
          yPosition += imgHeight + 5;
        } catch (error) {
          console.error('Failed to add screenshot to PDF:', error);
          pdf.text('Screenshot: [Failed to embed]', margin, yPosition);
          yPosition += 5;
        }
      }
      
      // Draw separator line
      yPosition += 5;
      pdf.setDrawColor(200, 200, 200);
      pdf.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 10;
    }
    
    // Save PDF
    pdf.save(`browser-tracking-report-${Date.now()}.pdf`);
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const today = new Date();
    const isToday = date.toDateString() === today.toDateString();
    
    if (isToday) {
      return date.toLocaleTimeString();
    } else {
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
    }
  };

  const formatDuration = (milliseconds: number) => {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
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
          <>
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
              📄 Export JSON
            </button>
            
            <button 
              onClick={handleExportPDF}
              style={{
                padding: '10px 20px',
                backgroundColor: '#E91E63',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              📑 Export PDF
            </button>
          </>
        )}
        
        <button 
          onClick={() => setShowDenyList(!showDenyList)}
          style={{
            padding: '10px 20px',
            backgroundColor: showDenyList ? '#9E9E9E' : '#673AB7',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '16px'
          }}
        >
          🚫 Deny List {denyList.length > 0 && `(${denyList.length})`}
        </button>
      </div>

      {/* Deny List Section */}
      {showDenyList && (
        <div style={{ 
          marginBottom: '20px',
          padding: '15px',
          backgroundColor: '#f5f5f5',
          borderRadius: '4px',
          border: '2px solid #673AB7'
        }}>
          <h3 style={{ fontSize: '16px', marginBottom: '10px', color: '#673AB7' }}>
            🚫 Deny List - Websites to Exclude from Tracking
          </h3>
          
          <div style={{ marginBottom: '10px', display: 'flex', gap: '5px' }}>
            <input
              type="text"
              value={newDenyUrl}
              onChange={(e) => setNewDenyUrl(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddToDenyList()}
              placeholder="Enter domain (e.g., example.com or https://example.com)"
              style={{
                flex: 1,
                padding: '8px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                fontSize: '14px'
              }}
            />
            <button
              onClick={handleAddToDenyList}
              style={{
                padding: '8px 16px',
                backgroundColor: '#673AB7',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              ➕ Add
            </button>
          </div>
          
          {denyList.length === 0 ? (
            <div style={{ 
              padding: '15px', 
              textAlign: 'center', 
              color: '#999',
              fontSize: '14px'
            }}>
              No websites in deny list. Add domains to exclude them from tracking.
            </div>
          ) : (
            <div style={{ 
              maxHeight: '200px', 
              overflowY: 'auto',
              border: '1px solid #ddd',
              borderRadius: '4px',
              backgroundColor: 'white'
            }}>
              {denyList.map((domain, index) => (
                <div
                  key={index}
                  style={{
                    padding: '10px',
                    borderBottom: index < denyList.length - 1 ? '1px solid #eee' : 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <span style={{ fontSize: '14px', fontFamily: 'monospace' }}>
                    🌐 {domain}
                  </span>
                  <button
                    onClick={() => handleRemoveFromDenyList(domain)}
                    style={{
                      padding: '4px 12px',
                      backgroundColor: '#f44336',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '12px'
                    }}
                  >
                    ❌ Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}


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
                  fontSize: '13px',
                  display: 'flex',
                  gap: '12px',
                  backgroundColor: entry.type === 'input' ? '#f0f7ff' : entry.type === 'click' ? '#fff8f0' : entry.type === 'tab' ? '#f3e5f5' : 'transparent'
                }}
              >
                {/* Screenshot thumbnail */}
                {entry.screenshot && (
                  <div 
                    onClick={() => setSelectedScreenshot(entry.screenshot!)}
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
                          fontFamily: 'monospace'
                        }}>
                          X: {entry.clickX}px
                        </div>
                        <div style={{ 
                          padding: '4px 8px',
                          backgroundColor: 'white',
                          border: '1px solid #FF9800',
                          borderRadius: '4px',
                          fontFamily: 'monospace'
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
                        wordBreak: 'break-word'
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
                          <div style={{ fontWeight: 'bold', marginTop: '2px' }}>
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
                          <div style={{ fontWeight: 'bold', marginTop: '2px' }}>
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
        )}
      </div>

      {/* Screenshot Modal */}
      {selectedScreenshot && (
        <div 
          onClick={() => setSelectedScreenshot(null)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            cursor: 'pointer',
            padding: '20px'
          }}
        >
          <div style={{ position: 'relative', maxWidth: '90%', maxHeight: '90%' }}>
            <img 
              src={selectedScreenshot} 
              alt="Full size screenshot"
              style={{
                maxWidth: '100%',
                maxHeight: '80vh',
                objectFit: 'contain',
                borderRadius: '8px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)'
              }}
            />
            <div style={{
              position: 'absolute',
              top: '-40px',
              right: 0,
              color: 'white',
              fontSize: '14px',
              padding: '8px',
              backgroundColor: 'rgba(0, 0, 0, 0.6)',
              borderRadius: '4px'
            }}>
              Click anywhere to close
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

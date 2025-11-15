import { useState, useEffect } from 'react';
import './App.css';
import { storage } from '#imports';
import { browser } from 'wxt/browser';
import { 
  ControlButtons, 
  StatusBar, 
  DenyListPanel, 
  NavigationList, 
  ScreenshotModal 
} from './components';
import { exportToPDF } from './utils/exportToPDF';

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
    exportToPDF(navigationHistory, {
      formatTime,
      formatDuration,
      formatUrl
    });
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
      
      <ControlButtons
        isTracking={isTracking}
        onStartTracking={handleStartTracking}
        onStopTracking={handleStopTracking}
        onClearHistory={handleClearHistory}
        onExport={handleExport}
        onExportPDF={handleExportPDF}
        onToggleDenyList={() => setShowDenyList(!showDenyList)}
        hasHistory={navigationHistory.length > 0}
        showDenyList={showDenyList}
        denyListCount={denyList.length}
      />

      <DenyListPanel
        isVisible={showDenyList}
        denyList={denyList}
        newDenyUrl={newDenyUrl}
        onNewDenyUrlChange={setNewDenyUrl}
        onAddToDenyList={handleAddToDenyList}
        onRemoveFromDenyList={handleRemoveFromDenyList}
      />

      <StatusBar
        isTracking={isTracking}
        totalNavigations={navigationHistory.length}
      />

      <NavigationList
        entries={navigationHistory}
        onScreenshotClick={setSelectedScreenshot}
        formatTime={formatTime}
        formatDuration={formatDuration}
        formatUrl={formatUrl}
      />

      <ScreenshotModal
        screenshot={selectedScreenshot}
        onClose={() => setSelectedScreenshot(null)}
      />
    </div>
  );
}

export default App;

import { useState, useEffect } from 'react';
import './App.css';
import { browser } from 'wxt/browser';
import {
  navigationHistory,
  isTracking as isTrackingStorage,
  denyList as denyListStorage,
  type NavigationEntry,
} from '../storage/schema';
import { 
  ControlButtons, 
  StatusBar, 
  DenyListPanel, 
  NavigationList, 
  ScreenshotModal 
} from './components';
import { exportToPDF } from './utils/exportToPDF';

function App() {
  const [isTracking, setIsTracking] = useState(false);
  const [navigationHistoryState, setNavigationHistoryState] = useState<NavigationEntry[]>([]);
  const [selectedScreenshot, setSelectedScreenshot] = useState<string | null>(null);
  const [denyList, setDenyList] = useState<string[]>([]);
  const [newDenyUrl, setNewDenyUrl] = useState('');
  const [showDenyList, setShowDenyList] = useState(false);

  useEffect(() => {
    const loadInitialData = async () => {
      const [tracking, history, deny] = await Promise.all([
        isTrackingStorage.getValue(),
        navigationHistory.getValue(),
        denyListStorage.getValue(),
      ]);
      
      setIsTracking(tracking);
      setNavigationHistoryState(history);
      setDenyList(deny);
    };

    loadInitialData();

    const unwatchTracking = isTrackingStorage.watch((newValue) => {
      console.log('Tracking state changed:', newValue);
      setIsTracking(newValue);
    });

    const unwatchHistory = navigationHistory.watch((newValue) => {
      console.log('History updated:', newValue.length, 'entries');
      setNavigationHistoryState(newValue);
    });

    const unwatchDenyList = denyListStorage.watch((newValue) => {
      console.log('Deny list updated:', newValue);
      setDenyList(newValue);
    });

    return () => {
      unwatchTracking();
      unwatchHistory();
      unwatchDenyList();
    };
  }, []);

  const handleStartTracking = async () => {
    await browser.runtime.sendMessage({ type: 'START_TRACKING' });
  };

  const handleStopTracking = async () => {
    await browser.runtime.sendMessage({ type: 'STOP_TRACKING' });
  };

  const handleClearHistory = async () => {
    await browser.runtime.sendMessage({ type: 'CLEAR_HISTORY' });
  };

  const handleAddToDenyList = async () => {
    if (!newDenyUrl.trim()) return;
    
    try {
      
      let hostname = newDenyUrl.trim();
      
      
      if (hostname.startsWith('http://') || hostname.startsWith('https://')) {
        const url = new URL(hostname);
        hostname = url.hostname;
      } else if (!hostname.includes('.')) {
      
        hostname = hostname + '.com';
      }
      
      
      hostname = hostname.replace(/^www\./, '');
      
      if (denyList.includes(hostname)) {
        alert('This domain is already in the deny list!');
        return;
      }
      
      const updatedDenyList = [...denyList, hostname];
      await denyListStorage.setValue(updatedDenyList);
      await browser.runtime.sendMessage({ type: 'UPDATE_DENY_LIST', denyList: updatedDenyList });
      setNewDenyUrl('');
      
    } catch (error) {
      alert('Invalid URL format. Please enter a valid domain or URL.');
    }
  };

  const handleRemoveFromDenyList = async (domain: string) => {
    const updatedDenyList = denyList.filter(d => d !== domain);
    await denyListStorage.setValue(updatedDenyList);
    await browser.runtime.sendMessage({ type: 'UPDATE_DENY_LIST', denyList: updatedDenyList });
    
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(navigationHistoryState, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `navigation-history-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPDF = async () => {
    exportToPDF(navigationHistoryState, {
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
        hasHistory={navigationHistoryState.length > 0}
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
        totalNavigations={navigationHistoryState.length}
      />

      <NavigationList
        entries={navigationHistoryState}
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

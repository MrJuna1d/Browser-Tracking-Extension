import { useState } from 'react';

interface ControlButtonsProps {
  isTracking: boolean;
  onStartTracking: () => void;
  onStopTracking: () => void;
  onClearHistory: () => void;
  onExport: () => void;
  onExportPDF: () => void;
  onToggleDenyList: () => void;
  hasHistory: boolean;
  showDenyList: boolean;
  denyListCount: number;
}

export function ControlButtons({
  isTracking,
  onStartTracking,
  onStopTracking,
  onClearHistory,
  onExport,
  onExportPDF,
  onToggleDenyList,
  hasHistory,
  showDenyList,
  denyListCount
}: ControlButtonsProps) {
  const [showExportMenu, setShowExportMenu] = useState(false);

  return (
    <div style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
      {!isTracking ? (
        <button 
          onClick={onStartTracking}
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
          onClick={onStopTracking}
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
        onClick={onClearHistory}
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

      {hasHistory && (
        <div style={{ position: 'relative' }}>
          <button 
            onClick={() => setShowExportMenu(!showExportMenu)}
            style={{
              padding: '10px 20px',
              backgroundColor: showExportMenu ? '#1976D2' : '#2196F3',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            � Export
            <span style={{ fontSize: '12px' }}>
              {showExportMenu ? '▲' : '▼'}
            </span>
          </button>
          
          {showExportMenu && (
            <div 
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                marginTop: '5px',
                backgroundColor: 'white',
                border: '1px solid #ddd',
                borderRadius: '4px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                zIndex: 1000,
                minWidth: '180px',
                overflow: 'hidden'
              }}
            >
              <button
                onClick={() => {
                  onExport();
                  setShowExportMenu(false);
                }}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  backgroundColor: 'white',
                  color: '#333',
                  border: 'none',
                  borderBottom: '1px solid #eee',
                  cursor: 'pointer',
                  fontSize: '14px',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
              >
                📄 Export as JSON
              </button>
              
              <button
                onClick={() => {
                  onExportPDF();
                  setShowExportMenu(false);
                }}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  backgroundColor: 'white',
                  color: '#333',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '14px',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
              >
                📑 Export as PDF
              </button>
            </div>
          )}
        </div>
      )}
      
      <button 
        onClick={onToggleDenyList}
        style={{
          padding: '10px 20px',
          backgroundColor: showDenyList ? '#9E9E9E' : '#7e1f1fff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          fontSize: '16px'
        }}
      >
        🚫 Deny List {denyListCount > 0 && `(${denyListCount})`}
      </button>
    </div>
  );
}

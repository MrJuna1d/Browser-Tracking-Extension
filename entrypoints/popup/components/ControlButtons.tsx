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
        <>
          <button 
            onClick={onExport}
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
            onClick={onExportPDF}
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
        onClick={onToggleDenyList}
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
        🚫 Deny List {denyListCount > 0 && `(${denyListCount})`}
      </button>
    </div>
  );
}

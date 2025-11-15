interface DenyListPanelProps {
  isVisible: boolean;
  denyList: string[];
  newDenyUrl: string;
  onNewDenyUrlChange: (value: string) => void;
  onAddToDenyList: () => void;
  onRemoveFromDenyList: (domain: string) => void;
}

export function DenyListPanel({
  isVisible,
  denyList,
  newDenyUrl,
  onNewDenyUrlChange,
  onAddToDenyList,
  onRemoveFromDenyList
}: DenyListPanelProps) {
  if (!isVisible) return null;

  return (
    <div style={{ 
      marginBottom: '20px',
      padding: '15px',
      backgroundColor: '#f5f5f5',
      borderRadius: '4px',
      border: '2px solid #b73a3aff'
    }}>
      <h3 style={{ fontSize: '16px', marginBottom: '10px', color: '#b73a3aff' }}>
        Deny List - Websites to Exclude from Tracking
      </h3>
      
      <div style={{ marginBottom: '10px', display: 'flex', gap: '5px' }}>
        <input
          type="text"
          value={newDenyUrl}
          onChange={(e) => onNewDenyUrlChange(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && onAddToDenyList()}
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
          onClick={onAddToDenyList}
          style={{
            padding: '8px 16px',
            backgroundColor: '#b73a3aff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '14px'
          }}
        >
          Add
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
                onClick={() => onRemoveFromDenyList(domain)}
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
  );
}

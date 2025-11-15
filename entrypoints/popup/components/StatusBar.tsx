interface StatusBarProps {
  isTracking: boolean;
  totalNavigations: number;
}

export function StatusBar({ isTracking, totalNavigations }: StatusBarProps) {
  return (
    <>
      <div style={{ 
        marginBottom: '10px',
        padding: '10px',
        backgroundColor: isTracking ? '#33862eff' : '#bd1730ff',
        borderRadius: '4px',
        fontWeight: 'bold'
      }}>
        Status: {isTracking ? 'Tracking' : 'Tracking Stopped'}
      </div>

      <div style={{ 
        marginBottom: '10px',
        fontSize: '14px',
        color: '#666'
      }}>
        Total navigations: {totalNavigations}
      </div>
    </>
  );
}

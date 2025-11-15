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
        Total navigations: {totalNavigations}
      </div>
    </>
  );
}

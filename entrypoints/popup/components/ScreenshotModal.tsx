interface ScreenshotModalProps {
  screenshot: string | null;
  onClose: () => void;
}

export function ScreenshotModal({ screenshot, onClose }: ScreenshotModalProps) {
  if (!screenshot) return null;

  return (
    <div 
      onClick={onClose}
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
          src={screenshot} 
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
  );
}

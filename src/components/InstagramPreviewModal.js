import React, { useEffect } from 'react';

const InstagramPreviewModal = ({ url, postId, title, isOpen, onClose }) => {
  if (!isOpen) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleViewOnInstagram = () => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  return (
    <div 
      className="instagram-preview-modal-backdrop"
      onClick={handleBackdropClick}
    >
      <div className="instagram-preview-modal">
        <div className="instagram-preview-header">
          <div className="instagram-preview-user">
            <div className="instagram-preview-avatar">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                <circle cx="12" cy="12" r="4" stroke="white" strokeWidth="2" fill="none"/>
                <circle cx="18.5" cy="5.5" r="1.5" fill="white"/>
              </svg>
            </div>
            <div className="instagram-preview-info">
              <div className="instagram-preview-username">instagram</div>
              <div className="instagram-preview-title">{title || 'Instagram Post'}</div>
            </div>
          </div>
          <button 
            className="instagram-preview-close"
            onClick={onClose}
            aria-label="Close preview"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        
        <div className="instagram-preview-content">
          <div className="instagram-preview-image-container">
            <img 
              src={`https://instagram.com/p/${postId}/media/?size=l`}
              alt={title || 'Instagram post'}
              className="instagram-preview-image"
              onError={(e) => {
                e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDI0IDI0IGZpbGw9Im5vbmUiPjxyZWN0IHg9IjIiIHk9IjIiIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCIgcng9IjUiIHJ5PSI1IiBmaWxsPSJ1cmwoI2luc3RhZ3JhbS1ncmFkaWVudCkiLz48Y2lyY2xlIGN4PSIxMiIgY3k9IjEyIiByPSI0IiBzdHJva2U9IndoaXRlIiBzdHJva2VXaWR0aD0iMiIgZmlsbD0ibm9uZSIvPjxjaXJjbGUgY3g9IjE4LjUiIGN5PSI1LjUiIHI9IjEuNSIgZmlsbD0id2hpdGUiLz48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9Imluc3RhZ3JhbS1ncmFkaWVudCIgeDE9IjAlIiB5MT0iMTAwJSIgeDI9IjEwMCUiIHkyPSIwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3BDb2xvcjogI0ZENTk0OSwgc3RvcE9wYWNpdHk6IDEiIC8+PHN0b3Agb2Zmc2V0PSI1MCUiIHN0eWxlPSJzdG9wQ29sb3I6ICNENjI0OUYsIHN0b3BPYWNpdHk6IDEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcENvbG9yOiAjMjg1QUVCLCBzdG9wT3BhY2l0eTogMSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48L3N2Zz==';
              }}
            />
            <div className="instagram-preview-overlay">
              <div className="instagram-preview-actions">
                <div className="instagram-preview-likes">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 5.4 2.47 12.57 2.65z"/>
                  </svg>
                  <span>Like</span>
                </div>
                <div className="instagram-preview-comments">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z"/>
                  </svg>
                  <span>Comment</span>
                </div>
                <div className="instagram-preview-share">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                    <path d="M18 16.08c-.76 0-1.44-.3-1.96-.77L8.91 12.7c-.05-.05-.1-.1-.14-.14-.04-.09-.07-.2-.07-.31 0-.06.02-.12.05-.17l.14-.14c.05-.04.2-.07.31-.07l5.8-5.8c.47-.47 1.2-.47 1.67 0l5.8 5.8c.04.04.09.07.14.14.04.09.07.2.07.31 0 .06-.02.12-.05.17-.05.04-.1.07-.14.14l-5.8 5.8c-.47.47-1.2.47-1.67 0z"/>
                  </svg>
                  <span>Share</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="instagram-preview-footer">
          <button 
            className="instagram-preview-view-instagram"
            onClick={handleViewOnInstagram}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
              <circle cx="12" cy="12" r="4" stroke="white" strokeWidth="2" fill="none"/>
              <circle cx="18.5" cy="5.5" r="1.5" fill="white"/>
            </svg>
            View on Instagram
          </button>
        </div>
      </div>
    </div>
  );
};

export default InstagramPreviewModal;

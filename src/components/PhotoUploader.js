import React, { useState, useRef, useCallback } from 'react';
import './PhotoUploader.css';

const MAX_PHOTOS = 5;

const PhotoUploader = ({ photos, onChange, disabled }) => {
  const fileInputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFileSelect = useCallback((files) => {
    if (disabled) return;
    
    const newPhotos = Array.from(files).filter(file => file.type.startsWith('image/'));
    
    if (newPhotos.length === 0) {
      return;
    }

    const currentCount = photos.length;
    const spaceLeft = MAX_PHOTOS - currentCount;
    
    if (spaceLeft <= 0) {
      alert(`Maximum ${MAX_PHOTOS} photos allowed`);
      return;
    }

    const photosToAdd = newPhotos.slice(0, spaceLeft);
    const updatedPhotos = [...photos, ...photosToAdd];
    onChange(updatedPhotos);
  }, [photos, onChange, disabled]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    
    if (disabled) return;
    
    const files = e.dataTransfer.files;
    handleFileSelect(files);
  }, [disabled, handleFileSelect]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) {
      setDragOver(true);
    }
  }, [disabled]);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);

  const handleInputChange = (e) => {
    const files = e.target.files;
    handleFileSelect(files);
    e.target.value = '';
  };

  const handleRemove = (index) => {
    if (disabled) return;
    const updatedPhotos = photos.filter((_, i) => i !== index);
    onChange(updatedPhotos);
  };

  const handleMove = (fromIndex, toIndex) => {
    if (disabled) return;
    const updatedPhotos = [...photos];
    const [movedPhoto] = updatedPhotos.splice(fromIndex, 1);
    updatedPhotos.splice(toIndex, 0, movedPhoto);
    onChange(updatedPhotos);
  };

  const handleClick = () => {
    if (disabled || photos.length >= MAX_PHOTOS) return;
    fileInputRef.current?.click();
  };

  const getPreviewUrl = (file) => {
    if (file instanceof File) {
      return URL.createObjectURL(file);
    }
    return file.preview || file.url;
  };

  return (
    <div className="photo-uploader">
      <div className="photo-uploader-header">
        <span className="photo-count">
          {photos.length}/{MAX_PHOTOS} photos
        </span>
        <span className="photo-hint">
          First photo will be the cover
        </span>
      </div>

      <div
        className={`photo-grid ${dragOver ? 'photo-grid--dragover' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        {photos.map((photo, index) => (
          <div
            key={index}
            className="photo-item"
            draggable={!disabled}
            onDragStart={(e) => {
              if (disabled) {
                e.preventDefault();
                return;
              }
              e.dataTransfer.setData('text/plain', index.toString());
            }}
            onDragOver={(e) => {
              if (disabled) return;
              e.preventDefault();
            }}
            onDrop={(e) => {
              if (disabled) return;
              e.preventDefault();
              const fromIndex = parseInt(e.dataTransfer.getData('text/plain'), 10);
              if (!isNaN(fromIndex) && fromIndex !== index) {
                handleMove(fromIndex, index);
              }
            }}
          >
            <img
              src={getPreviewUrl(photo)}
              alt={`Photo ${index + 1}`}
              className="photo-preview"
            />
            <div className="photo-actions">
              <button
                type="button"
                className="photo-remove-btn"
                onClick={() => handleRemove(index)}
                disabled={disabled}
                aria-label="Remove photo"
              >
                ×
              </button>
              <span className="photo-index">{index + 1}</span>
            </div>
            {index === 0 && (
              <div className="photo-cover-badge">Cover</div>
            )}
          </div>
        ))}

        {photos.length < MAX_PHOTOS && (
          <button
            type="button"
            className="photo-add-btn"
            onClick={handleClick}
            disabled={disabled}
          >
            <svg viewBox="0 0 24 24" width="32" height="32">
              <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span>Add photo</span>
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleInputChange}
        style={{ display: 'none' }}
      />
    </div>
  );
};

export default PhotoUploader;

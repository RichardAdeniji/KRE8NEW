import React, { useState, useRef, useCallback, useEffect } from 'react';
import './PhotoUploader.css';

const MAX_PHOTOS = 5;

/** Stable id per File so reorder/remove does not remount previews. */
const fileIdMap = new WeakMap();
let fileIdSeq = 0;

function getFileId(file) {
  if (!file) return 'empty';
  if (file._uid) return file._uid;
  if (fileIdMap.has(file)) return fileIdMap.get(file);
  const id = 'ph-' + (++fileIdSeq);
  try {
    fileIdMap.set(file, id);
  } catch (_) {
    /* ignore */
  }
  try {
    Object.defineProperty(file, '_uid', { value: id, enumerable: false });
  } catch (_) {
    /* ignore */
  }
  return id;
}

const PhotoUploader = ({ photos, onChange, disabled }) => {
  const fileInputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [previewUrls, setPreviewUrls] = useState({});
  const dragFromRef = useRef(null);

  useEffect(() => {
    const next = {};
    const created = [];
    (photos || []).forEach((file) => {
      const id = getFileId(file);
      if (file instanceof File || file instanceof Blob) {
        const url = URL.createObjectURL(file);
        next[id] = url;
        created.push(url);
      } else if (file && (file.preview || file.url)) {
        next[id] = file.preview || file.url;
      }
    });
    setPreviewUrls(next);
    return () => {
      created.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch (_) {
          /* ignore */
        }
      });
    };
  }, [photos]);

  const handleFileSelect = useCallback(
    (files) => {
      if (disabled) return;

      const newPhotos = Array.from(files).filter((file) => file.type.startsWith('image/'));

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
      onChange([...photos, ...photosToAdd]);
    },
    [photos, onChange, disabled]
  );

  const handleDropZone = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      setDragOver(false);

      if (disabled) return;

      const files = e.dataTransfer.files;
      if (files && files.length) handleFileSelect(files);
    },
    [disabled, handleFileSelect]
  );

  const handleDragOver = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!disabled) {
        setDragOver(true);
      }
    },
    [disabled]
  );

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
    onChange(photos.filter((_, i) => i !== index));
  };

  const handleMove = useCallback(
    (fromIndex, toIndex) => {
      if (disabled) return;
      if (fromIndex === toIndex) return;
      if (fromIndex < 0 || toIndex < 0) return;
      if (fromIndex >= photos.length || toIndex >= photos.length) return;
      const updated = photos.slice();
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, moved);
      onChange(updated);
    },
    [disabled, photos, onChange]
  );

  const handleClick = () => {
    if (disabled || photos.length >= MAX_PHOTOS) return;
    fileInputRef.current?.click();
  };

  return (
    <div className="photo-uploader">
      <div className="photo-uploader-header">
        <span className="photo-count">
          {photos.length}/{MAX_PHOTOS} photos
        </span>
        <span className="photo-hint">Drag or use arrows to reorder · first is cover</span>
      </div>

      <div
        className={`photo-grid ${dragOver ? 'photo-grid--dragover' : ''}`}
        onDrop={handleDropZone}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        {photos.map((photo, index) => {
          const id = getFileId(photo);
          const src = previewUrls[id] || '';
          return (
            <div
              key={id}
              className="photo-item"
              draggable={!disabled}
              onDragStart={(e) => {
                if (disabled) {
                  e.preventDefault();
                  return;
                }
                dragFromRef.current = index;
                e.dataTransfer.setData('text/plain', String(index));
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(e) => {
                if (disabled) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
              }}
              onDrop={(e) => {
                if (disabled) return;
                e.preventDefault();
                e.stopPropagation();
                let fromIndex = parseInt(e.dataTransfer.getData('text/plain'), 10);
                if (Number.isNaN(fromIndex) && dragFromRef.current != null) {
                  fromIndex = dragFromRef.current;
                }
                if (!Number.isNaN(fromIndex) && fromIndex !== index) {
                  handleMove(fromIndex, index);
                }
                dragFromRef.current = null;
              }}
              onDragEnd={() => {
                dragFromRef.current = null;
              }}
            >
              {src ? (
                <img src={src} alt={`Photo ${index + 1}`} className="photo-preview" draggable={false} />
              ) : (
                <div className="photo-preview photo-preview--empty" />
              )}
              <div className="photo-actions">
                <button
                  type="button"
                  className="photo-remove-btn"
                  onClick={() => handleRemove(index)}
                  disabled={disabled}
                  aria-label={`Remove photo ${index + 1}`}
                >
                  ×
                </button>
              </div>
              <span className="photo-index" aria-hidden>
                {index + 1}
              </span>
              {index === 0 && <div className="photo-cover-badge">Cover</div>}
              <div className="photo-reorder">
                <button
                  type="button"
                  className="photo-move-btn"
                  disabled={disabled || index === 0}
                  onClick={() => handleMove(index, index - 1)}
                  aria-label={`Move photo ${index + 1} earlier`}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="photo-move-btn"
                  disabled={disabled || index >= photos.length - 1}
                  onClick={() => handleMove(index, index + 1)}
                  aria-label={`Move photo ${index + 1} later`}
                >
                  ›
                </button>
              </div>
            </div>
          );
        })}

        {photos.length < MAX_PHOTOS && (
          <button
            type="button"
            className="photo-add-btn"
            onClick={handleClick}
            disabled={disabled}
          >
            <svg viewBox="0 0 24 24" width="32" height="32">
              <path
                d="M12 5v14M5 12h14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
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

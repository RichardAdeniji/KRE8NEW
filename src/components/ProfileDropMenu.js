import React from 'react';

/**
 * Fixed full-screen drop actions (Edit / Delete).
 * Renders outside the grid so no parent stacking context can block taps.
 */
export default function ProfileDropMenu({ drop, deletingId, onClose, onEdit, onDelete }) {
  if (!drop) return null;

  return (
    <div
      className="cp-drop-menu-overlay"
      role="presentation"
      onClick={onClose}
      onKeyDown={function (e) {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <div
        className="cp-drop-menu"
        role="menu"
        aria-label="Drop actions"
        onClick={function (e) {
          e.stopPropagation();
        }}
        onMouseDown={function (e) {
          e.stopPropagation();
        }}
        onTouchStart={function (e) {
          e.stopPropagation();
        }}
      >
        <p className="cp-drop-menu-title">{drop.title || 'Drop'}</p>
        <button
          type="button"
          className="cp-drop-menu-item"
          role="menuitem"
          onClick={function (e) {
            e.preventDefault();
            e.stopPropagation();
            onEdit(drop);
          }}
        >
          Edit
        </button>
        <button
          type="button"
          className="cp-drop-menu-item cp-drop-menu-item--danger"
          role="menuitem"
          disabled={deletingId === drop.id}
          onClick={function (e) {
            e.preventDefault();
            e.stopPropagation();
            onDelete(drop);
          }}
        >
          {deletingId === drop.id ? 'Deleting…' : 'Delete'}
        </button>
        <button
          type="button"
          className="cp-drop-menu-item cp-drop-menu-item--muted"
          role="menuitem"
          onClick={function (e) {
            e.preventDefault();
            e.stopPropagation();
            onClose();
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { buildApiUrl } from '../utils/api';
import './Blog.css';

const TOPICS = {
  'Creator Tips': '#EBE7E0',
  Hiring: '#31C58C',
  Portfolios: '#D3C8AE',
  Money: '#9ADBB9',
  Community: '#C7E9D5',
  Tools: '#24844F',
};

const CATEGORY_LIST = Object.keys(TOPICS);

const STAFF_TYPES = ['admin', 'super_admin', 'moderator', 'platform_admin'];

const isStaffUser = (user) => {
  if (!user) return false;
  const type = (user.userType || '').toLowerCase();
  const role = (user.role || '').toLowerCase();
  return STAFF_TYPES.includes(type) || STAFF_TYPES.includes(role) || role === 'admin';
};

const topicColor = (topic) => TOPICS[topic] || '#EBE7E0';

const metaLine = (p) => [p.author, p.date, p.readTime].filter(Boolean).join(' · ');

const emptyForm = (user) => ({
  title: '',
  excerpt: '',
  body: '',
  category: 'Community',
  cover: '',
  featured: false,
  status: 'draft',
  author: user?.fullName || '',
});

const authHeaders = () => {
  const token = localStorage.getItem('kre8_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const authHeadersMultipart = () => {
  const token = localStorage.getItem('kre8_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const PostEditorModal = ({ open, initial, onClose, onSaved, user }) => {
  const [form, setForm] = useState(initial || emptyForm(user));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (open) setForm(initial || emptyForm(user));
  }, [open, initial, user]);

  if (!open) return null;

  const set = (key) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: val }));
  };

  const handleCoverFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      body.append('cover', file);
      const res = await fetch(buildApiUrl('/blog/upload-cover'), {
        method: 'POST',
        headers: authHeadersMultipart(),
        body,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.url) {
        toast.error(data.message || 'Could not upload image');
        return;
      }
      setForm((f) => ({ ...f, cover: data.url }));
      toast.success('Cover image uploaded');
    } catch {
      toast.error('Network error while uploading');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const clearCover = () => setForm((f) => ({ ...f, cover: '' }));

  const submit = async (statusOverride) => {
    const status = statusOverride || form.status;
    if (!form.title.trim()) {
      toast.error('Title is required');
      return;
    }
    if (status === 'published' && !form.excerpt.trim()) {
      toast.error('Excerpt is required to publish');
      return;
    }
    if (uploading) {
      toast.error('Wait for the cover upload to finish');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        excerpt: form.excerpt.trim(),
        body: form.body,
        category: form.category,
        cover: form.cover.trim() || null,
        featured: !!form.featured,
        status,
        author: form.author.trim() || user?.fullName || 'KRE8 Staff',
      };
      const isEdit = !!form.id;
      const url = isEdit ? buildApiUrl(`/blog/posts/${form.id}`) : buildApiUrl('/blog/posts');
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        toast.error(data.message || 'Could not save post');
        return;
      }
      toast.success(isEdit ? 'Post updated' : 'Post created');
      onSaved(data.post);
      onClose();
    } catch {
      toast.error('Network error while saving');
    } finally {
      setSaving(false);
    }
  };

  const busy = saving || uploading;

  return (
    <div className="blog-modal-overlay" role="dialog" aria-modal="true">
      <div className="blog-modal">
        <div className="blog-modal-header">
          <h2>{form.id ? 'Edit post' : 'New post'}</h2>
          <button type="button" className="blog-modal-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="blog-modal-body">
          <label className="blog-field">
            <span>Title</span>
            <input value={form.title} onChange={set('title')} placeholder="Post title" />
          </label>
          <label className="blog-field">
            <span>Excerpt</span>
            <textarea rows={2} value={form.excerpt} onChange={set('excerpt')} placeholder="Short summary (required to publish)" />
          </label>
          <label className="blog-field">
            <span>Body</span>
            <textarea rows={10} value={form.body} onChange={set('body')} placeholder="Write the full article…" />
          </label>
          <div className="blog-field-row">
            <label className="blog-field">
              <span>Category</span>
              <select value={form.category} onChange={set('category')}>
                {CATEGORY_LIST.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="blog-field">
              <span>Author</span>
              <input value={form.author} onChange={set('author')} placeholder="Author name" />
            </label>
          </div>
          <div className="blog-field">
            <span>Cover image (optional)</span>
            <div className="blog-cover-upload">
              {form.cover ? (
                <div className="blog-cover-preview">
                  <img src={form.cover} alt="Cover preview" />
                  <div className="blog-cover-preview-actions">
                    <button type="button" className="blog-btn blog-btn--sm blog-btn--alt" onClick={() => fileInputRef.current && fileInputRef.current.click()} disabled={busy}>Replace</button>
                    <button type="button" className="blog-btn blog-btn--sm blog-btn--danger" onClick={clearCover} disabled={busy}>Remove</button>
                  </div>
                </div>
              ) : (
                <button type="button" className="blog-cover-dropzone" onClick={() => fileInputRef.current && fileInputRef.current.click()} disabled={busy}>
                  {uploading ? 'Uploading…' : 'Upload from device'}
                  <span className="blog-cover-dropzone-hint">JPG, PNG, WebP or GIF · max 5MB</span>
                </button>
              )}
              <input ref={fileInputRef} type="file" accept="image/*" className="blog-cover-file-input" onChange={handleCoverFile} disabled={busy} />
              <label className="blog-field blog-cover-url-field">
                <span>Or paste image URL</span>
                <input value={form.cover} onChange={set('cover')} placeholder="https://…" disabled={uploading} />
              </label>
            </div>
          </div>
          <label className="blog-check">
            <input type="checkbox" checked={!!form.featured} onChange={set('featured')} />
            Featured on blog home
          </label>
        </div>
        <div className="blog-modal-footer">
          <button type="button" className="blog-btn blog-btn--alt" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="blog-btn blog-btn--alt" onClick={() => submit('draft')} disabled={busy}>{saving ? 'Saving…' : 'Save draft'}</button>
          <button type="button" className="blog-btn" onClick={() => submit('published')} disabled={busy}>{saving ? 'Saving…' : 'Publish'}</button>
        </div>
      </div>
    </div>
  );
};

export { PostEditorModal, TOPICS, CATEGORY_LIST, topicColor, metaLine, emptyForm, authHeaders, authHeadersMultipart, isStaffUser, STAFF_TYPES };

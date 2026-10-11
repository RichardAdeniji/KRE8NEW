import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import Navbar from '../components/Navbar';
import { useUser } from '../context/UserContext';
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
  return (
    STAFF_TYPES.includes(type) ||
    STAFF_TYPES.includes(role) ||
    role === 'admin'
  );
};

const topicColor = (topic) => TOPICS[topic] || '#EBE7E0';

const metaLine = (p) =>
  [p.author, p.date, p.readTime].filter(Boolean).join(' · ');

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
    const val =
      e.target.type === 'checkbox' ? e.target.checked : e.target.value;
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

  const clearCover = () => {
    setForm((f) => ({ ...f, cover: '' }));
  };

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
      const url = isEdit
        ? buildApiUrl(`/blog/posts/${form.id}`)
        : buildApiUrl('/blog/posts');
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
          <button type="button" className="blog-modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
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
                    <button
                      type="button"
                      className="blog-btn blog-btn--sm blog-btn--alt"
                      onClick={() => fileInputRef.current && fileInputRef.current.click()}
                      disabled={busy}
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      className="blog-btn blog-btn--sm blog-btn--danger"
                      onClick={clearCover}
                      disabled={busy}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="blog-cover-dropzone"
                  onClick={() => fileInputRef.current && fileInputRef.current.click()}
                  disabled={busy}
                >
                  {uploading ? 'Uploading…' : 'Upload from device'}
                  <span className="blog-cover-dropzone-hint">JPG, PNG, WebP or GIF · max 5MB</span>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="blog-cover-file-input"
                onChange={handleCoverFile}
                disabled={busy}
              />
              <label className="blog-field blog-cover-url-field">
                <span>Or paste image URL</span>
                <input
                  value={form.cover}
                  onChange={set('cover')}
                  placeholder="https://…"
                  disabled={uploading}
                />
              </label>
            </div>
          </div>

          <label className="blog-check">
            <input type="checkbox" checked={!!form.featured} onChange={set('featured')} />
            Featured on blog home
          </label>
        </div>
        <div className="blog-modal-footer">
          <button type="button" className="blog-btn blog-btn--alt" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="blog-btn blog-btn--alt" onClick={() => submit('draft')} disabled={busy}>
            {saving ? 'Saving…' : 'Save draft'}
          </button>
          <button type="button" className="blog-btn" onClick={() => submit('published')} disabled={busy}>
            {saving ? 'Saving…' : 'Publish'}
          </button>
        </div>
      </div>
    </div>
  );
};

const BlogContent = ({ user, staff }) => {
  const [topic, setTopic] = useState('All');
  const [term, setTerm] = useState('');
  const [shown, setShown] = useState(6);
  const [posts, setPosts] = useState([]);
  const [statusFilter, setStatusFilter] = useState(staff ? 'all' : 'published');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      let path;
      if (staff) {
        path = '/blog/posts?all=1';
        if (statusFilter === 'draft' || statusFilter === 'published') {
          path = `/blog/posts?status=${statusFilter}`;
        }
      } else {
        path = '/blog/posts?status=published';
      }
      const res = await fetch(buildApiUrl(path), { headers: authHeaders() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setFailed(true);
        setPosts([]);
        return;
      }
      setPosts(data.posts || []);
    } catch {
      setFailed(true);
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, staff]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const topicsList = useMemo(() => ['All', ...CATEGORY_LIST], []);

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return posts.filter((p) => {
      if (!staff && p.status && p.status !== 'published') return false;
      const matchTopic = topic === 'All' || p.category === topic;
      const matchTerm =
        !q ||
        `${p.title || ''} ${p.excerpt || ''}`.toLowerCase().includes(q);
      return matchTopic && matchTerm;
    });
  }, [posts, topic, term, staff]);

  const handleDelete = async (post) => {
    if (!window.confirm(`Delete “${post.title}”? This cannot be undone.`)) return;
    try {
      const res = await fetch(buildApiUrl(`/blog/posts/${post.id}`), {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        toast.error(data.message || 'Could not delete');
        return;
      }
      toast.success('Post deleted');
      setPosts((list) => list.filter((p) => p.id !== post.id));
    } catch {
      toast.error('Network error while deleting');
    }
  };

  const openNew = () => {
    setEditing(emptyForm(user));
    setEditorOpen(true);
  };

  const openEdit = (post) => {
    setEditing({
      id: post.id,
      title: post.title || '',
      excerpt: post.excerpt || '',
      body: post.body || '',
      category: post.category || 'Community',
      cover: post.cover || '',
      featured: !!post.featured,
      status: post.status || 'draft',
      author: post.author || user?.fullName || '',
    });
    setEditorOpen(true);
  };

  const featured =
    filtered.find((p) => p.featured && (!p.status || p.status === 'published')) ||
    filtered.find((p) => !p.status || p.status === 'published') ||
    filtered[0];
  const rest = featured ? filtered.filter((p) => p !== featured) : filtered;

  return (
    <>
      <header className="blog-hero">
        <div className="blog-wrap">
          {staff && (
            <div className="blog-staff-toolbar">
              <div className="blog-staff-toolbar-left">
                <span className="blog-staff-label">Staff CMS</span>
                <div className="blog-status-filters" role="group" aria-label="Filter by status">
                  {['all', 'published', 'draft'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      className="blog-filter-chip blog-filter-chip--sm"
                      aria-pressed={statusFilter === s}
                      onClick={() => setStatusFilter(s)}
                    >
                      {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" className="blog-btn" onClick={openNew}>
                + New post
              </button>
            </div>
          )}

          <div className="blog-hero-row">
            <div>
              <h1 className="blog-hero-title">
                Stories for people who <em>make</em> things.
              </h1>
            </div>
            <div className="blog-hero-aside">
              <p className="blog-hero-desc">
                Guides, creator stories and hiring advice from the KRE8 community.
              </p>
              <input
                className="blog-search"
                type="search"
                placeholder="Search articles"
                aria-label="Search articles"
                value={term}
                onChange={(e) => {
                  setTerm(e.target.value);
                  setShown(6);
                }}
              />
            </div>
          </div>

          <div className="blog-filters" role="group" aria-label="Filter by topic">
            {topicsList.map((t) => (
              <button
                key={t}
                type="button"
                className="blog-filter-chip"
                aria-pressed={t === topic}
                onClick={() => {
                  setTopic(t);
                  setShown(6);
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="blog-wrap">
        {loading && (
          <div className="blog-posts" aria-busy="true">
            <div className="blog-skeleton" />
            <div className="blog-skeleton" />
            <div className="blog-skeleton" />
          </div>
        )}

        {!loading && failed && (
          <p className="blog-empty">
            We couldn't load articles right now. Please try again later.
          </p>
        )}

        {!loading && !failed && filtered.length === 0 && (
          <div className="blog-empty-state">
            <p className="blog-empty">
              {staff
                ? 'No posts yet. Write the first one.'
                : 'No articles published yet. Check back soon.'}
            </p>
            {staff && (
              <button type="button" className="blog-btn" onClick={openNew}>
                Write a post
              </button>
            )}
          </div>
        )}

        {!loading && !failed && filtered.length > 0 && (
          <>
            {featured && (
              <div className="blog-feat-wrap">
                <Link
                  to={`/blog/${featured.slug || featured.id}`}
                  className="blog-feat"
                >
                  <div
                    className="blog-feat-cover"
                    style={{ '--c': topicColor(featured.category) }}
                  >
                    {featured.cover ? (
                      <img src={featured.cover} alt="" />
                    ) : (
                      featured.title
                    )}
                  </div>
                  <div className="blog-feat-body">
                    <span className="blog-lab">{featured.category}</span>
                    {staff && featured.status === 'draft' && (
                      <span className="blog-draft-badge">Draft</span>
                    )}
                    <h2>{featured.title}</h2>
                    <p className="blog-exc">{featured.excerpt}</p>
                    <div className="blog-meta">{metaLine(featured)}</div>
                  </div>
                </Link>
                {staff && (
                  <div className="blog-card-actions blog-card-actions--feat">
                    <button type="button" className="blog-btn blog-btn--sm" onClick={() => openEdit(featured)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="blog-btn blog-btn--sm blog-btn--danger"
                      onClick={() => handleDelete(featured)}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="blog-posts" aria-live="polite">
              {rest.slice(0, shown).map((p) => (
                <div key={p.id || p.slug || p.title} className="blog-post-wrap">
                  <Link
                    to={`/blog/${p.slug || p.id}`}
                    className="blog-post"
                  >
                    <div
                      className="blog-post-cover"
                      style={{ '--c': topicColor(p.category) }}
                    >
                      {p.cover ? (
                        <img src={p.cover} alt="" loading="lazy" />
                      ) : (
                        p.title
                      )}
                    </div>
                    <div className="blog-post-body">
                      <span className="blog-meta">{p.category}</span>
                      {staff && p.status === 'draft' && (
                        <span className="blog-draft-badge">Draft</span>
                      )}
                      <h3>{p.title}</h3>
                      <p className="blog-exc">{p.excerpt}</p>
                      <div className="blog-meta">{metaLine(p)}</div>
                    </div>
                  </Link>
                  {staff && (
                    <div className="blog-card-actions blog-card-actions--card">
                      <button type="button" className="blog-btn blog-btn--sm" onClick={() => openEdit(p)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="blog-btn blog-btn--sm blog-btn--danger"
                        onClick={() => handleDelete(p)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {rest.length > shown && (
              <div className="blog-more">
                <button
                  type="button"
                  className="blog-btn blog-btn--alt"
                  onClick={() => setShown((n) => n + 6)}
                >
                  Load more articles
                </button>
              </div>
            )}
          </>
        )}

        <div className="blog-cta">
          {staff ? (
            <>
              <h2>Got a story worth telling?</h2>
              <button type="button" className="blog-btn" onClick={openNew}>
                Write a post
              </button>
            </>
          ) : (
            <>
              <h2>Ready to start job hunting?</h2>
              <Link to="/gigs" className="blog-btn">
                Browse jobs
              </Link>
            </>
          )}
        </div>
      </main>

      {staff && (
        <PostEditorModal
          open={editorOpen}
          initial={editing}
          user={user}
          onClose={() => setEditorOpen(false)}
          onSaved={() => loadPosts()}
        />
      )}
    </>
  );
};

const Blog = () => {
  const { user, loading: authLoading } = useUser();
  const staff = isStaffUser(user);

  return (
    <div className="blog-page">
      <Helmet>
        <title>Blog – KRE8</title>
        <meta
          name="description"
          content="Stories, tips and guides for Nigerian creatives and the people who hire them."
        />
        <meta property="og:title" content="Blog – KRE8" />
        <meta property="og:url" content="https://kre8.ng/blog" />
      </Helmet>

      <Navbar />

      {authLoading ? (
        <div className="blog-coming-soon">
          <div className="blog-coming-soon-card blog-coming-soon-card--loading">
            <div className="blog-skeleton" style={{ height: 24, width: 120, margin: '0 auto 16px' }} />
            <div className="blog-skeleton" style={{ height: 48, width: '60%', margin: '0 auto 12px' }} />
            <div className="blog-skeleton" style={{ height: 16, width: '80%', margin: '0 auto' }} />
          </div>
        </div>
      ) : (
        <BlogContent user={user} staff={staff} />
      )}
    </div>
  );
};

export default Blog;

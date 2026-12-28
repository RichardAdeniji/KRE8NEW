import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { buildApiUrl } from '../utils/api';
import {
  PostEditorModal,
  CATEGORY_LIST,
  topicColor,
  metaLine,
  emptyForm,
  authHeaders,
} from './PostEditorModal';
import './Blog.css';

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
      const matchTerm = !q || `${p.title || ''} ${p.excerpt || ''}`.toLowerCase().includes(q);
      return matchTopic && matchTerm;
    });
  }, [posts, topic, term, staff]);

  const handleDelete = async (post) => {
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;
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
        {loading && !posts.length && (
          <div className="blog-posts" aria-busy="true">
            <div className="blog-skeleton" />
            <div className="blog-skeleton" />
            <div className="blog-skeleton" />
          </div>
        )}

        {(!loading || posts.length > 0) && failed && (
          <p className="blog-empty">We couldn't load articles right now. Please try again later.</p>
        )}

        {(!loading || posts.length > 0) && !failed && filtered.length === 0 && (
          <div className="blog-empty-state">
            <p className="blog-empty">
              {staff ? 'No posts yet. Write the first one.' : 'No articles published yet. Check back soon.'}
            </p>
            {staff && (
              <button type="button" className="blog-btn" onClick={openNew}>
                Write a post
              </button>
            )}
          </div>
        )}

        {(!loading || posts.length > 0) && !failed && filtered.length > 0 && (
          <>
            {featured && (
              <div className="blog-feat-wrap">
                <Link to={`/blog/${featured.slug || featured.id}`} className="blog-feat">
                  <div className="blog-feat-cover" style={{ '--c': topicColor(featured.category) }}>
                    {featured.cover ? <img src={featured.cover} alt="" /> : featured.title}
                  </div>
                  <div className="blog-feat-body">
                    <span className="blog-lab">{featured.category}</span>
                    {staff && featured.status === 'draft' && <span className="blog-draft-badge">Draft</span>}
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
                    <button type="button" className="blog-btn blog-btn--sm blog-btn--danger" onClick={() => handleDelete(featured)}>
                      Delete
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="blog-posts" aria-live="polite">
              {rest.slice(0, shown).map((p) => (
                <div key={p.id || p.slug || p.title} className="blog-post-wrap">
                  <Link to={`/blog/${p.slug || p.id}`} className="blog-post">
                    <div className="blog-post-cover" style={{ '--c': topicColor(p.category) }}>
                      {p.cover ? <img src={p.cover} alt="" loading="lazy" /> : p.title}
                    </div>
                    <div className="blog-post-body">
                      <span className="blog-meta">{p.category}</span>
                      {staff && p.status === 'draft' && <span className="blog-draft-badge">Draft</span>}
                      <h3>{p.title}</h3>
                      <p className="blog-exc">{p.excerpt}</p>
                      <div className="blog-meta">{metaLine(p)}</div>
                    </div>
                  </Link>
                  {staff && (
                    <div className="blog-card-actions">
                      <button type="button" className="blog-btn blog-btn--sm" onClick={() => openEdit(p)}>
                        Edit
                      </button>
                      <button type="button" className="blog-btn blog-btn--sm blog-btn--danger" onClick={() => handleDelete(p)}>
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {rest.length > shown && (
              <div className="blog-more">
                <button type="button" className="blog-btn blog-btn--alt" onClick={() => setShown((n) => n + 6)}>
                  Show more
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {staff && (
        <PostEditorModal
          open={editorOpen}
          initial={editing}
          onClose={() => setEditorOpen(false)}
          onSaved={() => loadPosts()}
          user={user}
        />
      )}
    </>
  );
};

export default BlogContent;

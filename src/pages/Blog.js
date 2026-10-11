import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Navbar from '../components/Navbar';
import { useUser } from '../context/UserContext';
import './Blog.css';

/** Set this to your blog API URL when ready.
 *  Expected JSON array fields:
 *  title, excerpt, category, author, date, readTime, cover, url, featured
 */
const POSTS_ENDPOINT = null;

const TOPICS = {
  'Creator Tips': '#EBE7E0',
  Hiring: '#31C58C',
  Portfolios: '#D3C8AE',
  Money: '#9ADBB9',
  Community: '#C7E9D5',
  Tools: '#24844F',
};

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

const BlogComingSoon = () => (
  <div className="blog-coming-soon">
    <div className="blog-coming-soon-card">
      <span className="blog-coming-soon-kicker">Blog</span>
      <h1 className="blog-coming-soon-title">
        Coming <em>soon</em>
      </h1>
      <p className="blog-coming-soon-desc">
        We're putting together stories, tips and guides for Nigerian creatives
        and the people who hire them. Check back shortly.
      </p>
      <div className="blog-coming-soon-actions">
        <Link to="/gigs" className="blog-btn">
          Browse jobs
        </Link>
        <Link to="/" className="blog-btn blog-btn--alt">
          Back home
        </Link>
      </div>
    </div>
  </div>
);

const BlogContent = () => {
  const [topic, setTopic] = useState('All');
  const [term, setTerm] = useState('');
  const [shown, setShown] = useState(6);
  const [posts, setPosts] = useState(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(!!POSTS_ENDPOINT);

  useEffect(() => {
    if (!POSTS_ENDPOINT) {
      setPosts(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setFailed(false);
      try {
        const res = await fetch(POSTS_ENDPOINT);
        if (!res.ok) throw new Error('fetch failed');
        const data = await res.json();
        if (!cancelled) setPosts(Array.isArray(data) ? data : data.posts || []);
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const topicsList = useMemo(() => ['All', ...Object.keys(TOPICS)], []);

  const filtered = useMemo(() => {
    if (!posts) return null;
    const q = term.trim().toLowerCase();
    return posts.filter((p) => {
      const matchTopic = topic === 'All' || p.category === topic;
      const matchTerm =
        !q ||
        `${p.title || ''} ${p.excerpt || ''}`.toLowerCase().includes(q);
      return matchTopic && matchTerm;
    });
  }, [posts, topic, term]);

  const handleTopic = useCallback((t) => {
    setTopic(t);
    setShown(6);
  }, []);

  const handleSearch = useCallback((e) => {
    setTerm(e.target.value);
    setShown(6);
  }, []);

  const placeholderTopics =
    topic === 'All' ? Object.keys(TOPICS) : [topic, topic, topic, topic, topic];

  return (
    <>
      <header className="blog-hero">
        <div className="blog-wrap">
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
                onChange={handleSearch}
              />
            </div>
          </div>

          <div
            className="blog-filters"
            role="group"
            aria-label="Filter by topic"
          >
            {topicsList.map((t) => (
              <button
                key={t}
                type="button"
                className="blog-filter-chip"
                aria-pressed={t === topic}
                onClick={() => handleTopic(t)}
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
            We couldn't load articles right now. Refresh to try again.
          </p>
        )}

        {!loading && !failed && !posts && (
          <>
            <div
              className="blog-feat blog-feat--placeholder"
              style={{ borderStyle: 'dashed' }}
            >
              <div
                className="blog-feat-cover"
                style={{ '--c': topicColor(placeholderTopics[0]) }}
              >
                Featured article cover
              </div>
              <div className="blog-feat-body">
                <span className="blog-lab">{placeholderTopics[0]}</span>
                <h2>Featured article title</h2>
                <p className="blog-exc">
                  A short excerpt appears here, pulled from the article.
                </p>
                <div className="blog-meta">Author · Date · Read time</div>
              </div>
            </div>

            <div className="blog-posts">
              {placeholderTopics.slice(1, 6).map((x, i) => (
                <div key={`${x}-${i}`} className="blog-post blog-post--placeholder">
                  <div
                    className="blog-post-cover"
                    style={{ '--c': topicColor(x) }}
                  >
                    Cover image
                  </div>
                  <div className="blog-post-body">
                    <span className="blog-meta">{x}</span>
                    <h3>Article title</h3>
                    <p className="blog-exc">Short excerpt of the article.</p>
                    <div className="blog-meta">Author · Date · Read time</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="blog-note">
              <b>Prototype slots.</b> Dashed cards are layout placeholders, not
              real articles. Set <code>POSTS_ENDPOINT</code> in{' '}
              <code>src/pages/Blog.js</code> to your blog API (fields:{' '}
              <code>
                title, excerpt, category, author, date, readTime, cover, url,
                featured
              </code>
              ) and they are replaced with real posts.
            </div>
          </>
        )}

        {!loading && !failed && filtered && (
          <>
            {filtered.length === 0 ? (
              <p className="blog-empty">
                No articles match. Try another topic or search.
              </p>
            ) : (
              (() => {
                const featured =
                  filtered.find((p) => p.featured) || filtered[0];
                const rest = filtered.filter((p) => p !== featured);
                return (
                  <>
                    <a
                      className="blog-feat"
                      href={featured.url || '#'}
                      {...(featured.url?.startsWith('http')
                        ? { target: '_blank', rel: 'noopener noreferrer' }
                        : {})}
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
                        <h2>{featured.title}</h2>
                        <p className="blog-exc">{featured.excerpt}</p>
                        <div className="blog-meta">{metaLine(featured)}</div>
                      </div>
                    </a>

                    <div className="blog-posts" aria-live="polite">
                      {rest.slice(0, shown).map((p, i) => (
                        <a
                          key={p.url || p.title || i}
                          className="blog-post"
                          href={p.url || '#'}
                          {...(p.url?.startsWith('http')
                            ? { target: '_blank', rel: 'noopener noreferrer' }
                            : {})}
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
                            <h3>{p.title}</h3>
                            <p className="blog-exc">{p.excerpt}</p>
                            <div className="blog-meta">{metaLine(p)}</div>
                          </div>
                        </a>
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
                );
              })()
            )}
          </>
        )}

        <div className="blog-cta">
          <h2>Got a story worth telling?</h2>
          <Link to="/auth" className="blog-btn">
            Join KRE8
          </Link>
        </div>
      </main>
    </>
  );
};

const Blog = () => {
  const { user, loading: authLoading } = useUser();
  const staff = isStaffUser(user);

  return (
    <div className="blog-page">
      <Helmet>
        <title>{staff ? 'Blog – KRE8' : 'Blog coming soon – KRE8'}</title>
        <meta
          name="description"
          content="Stories, tips and guides for Nigerian creatives and the people who hire them."
        />
        <meta property="og:title" content="Blog – KRE8" />
        <meta
          property="og:description"
          content="Stories, tips and guides for Nigerian creatives and the people who hire them."
        />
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
      ) : staff ? (
        <BlogContent />
      ) : (
        <BlogComingSoon />
      )}
    </div>
  );
};

export default Blog;

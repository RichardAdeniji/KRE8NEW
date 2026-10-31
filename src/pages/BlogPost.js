import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import { SITE_URL, ORGANIZATION_ID } from '../seo/siteSeo';
import './Blog.css';

const TOPICS = {
  'Creator Tips': '#EBE7E0',
  Hiring: '#31C58C',
  Portfolios: '#D3C8AE',
  Money: '#9ADBB9',
  Community: '#C7E9D5',
  Tools: '#24844F',
};

const topicColor = (topic) => TOPICS[topic] || '#EBE7E0';

const authHeaders = () => {
  const token = localStorage.getItem('kre8_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

function renderBody(body) {
  const text = String(body || '').trim();
  if (!text) {
    return <p className="blog-article-empty">This post has no body yet.</p>;
  }

  const blocks = text.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return blocks.map((block, i) => {
    const lines = block.split('\n');
    return (
      <p key={i}>
        {lines.map((line, j) => (
          <React.Fragment key={j}>
            {line}
            {j < lines.length - 1 && <br />}
          </React.Fragment>
        ))}
      </p>
    );
  });
}

const BlogPost = () => {
  const { slug } = useParams();
  const { user } = useUser();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setNotFound(false);
      setPost(null);
      try {
        const res = await fetch(buildApiUrl(`/blog/posts/${encodeURIComponent(slug)}`), {
          headers: authHeaders(),
        });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok || !data.success || !data.post) {
          setNotFound(true);
          return;
        }
        setPost(data.post);
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    if (slug) load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const meta = post
    ? [post.author, post.date, post.readTime].filter(Boolean).join(' · ')
    : '';

  const postPath = post ? `/blog/${post.slug || post.id}` : `/blog/${slug || ''}`;
  const postUrl = `${SITE_URL}${postPath}`;
  const desc =
    (post && (post.excerpt || String(post.body || '').slice(0, 155))) ||
    'Stories and tips for Nigerian creators on KRE8.';

  const articleLd =
    post && post.status !== 'draft'
      ? {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: post.title,
          description: desc,
          image: post.cover ? [post.cover] : undefined,
          datePublished: post.publishedAt || post.date || undefined,
          dateModified: post.updatedAt || post.publishedAt || post.date || undefined,
          author: post.author
            ? { '@type': 'Person', name: post.author }
            : { '@type': 'Organization', name: 'KRE8' },
          publisher: {
            '@type': 'Organization',
            '@id': ORGANIZATION_ID,
            name: 'KRE8',
            logo: {
              '@type': 'ImageObject',
              url: `${SITE_URL}/Logo.png`,
            },
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': postUrl,
          },
        }
      : null;

  return (
    <div className="blog-page">
      <Helmet>
        <title>{post ? `${post.title} · KRE8 Blog` : 'Article · KRE8 Blog'}</title>
        <meta name="description" content={desc} />
        {post?.status === 'draft' ? (
          <meta name="robots" content="noindex, nofollow" />
        ) : (
          <meta name="robots" content="index, follow" />
        )}
        <link rel="canonical" href={postUrl} />
        {post && (
          <>
            <meta property="og:type" content="article" />
            <meta property="og:title" content={post.title} />
            <meta property="og:description" content={desc} />
            <meta property="og:url" content={postUrl} />
            <meta property="og:site_name" content="KRE8" />
            {post.cover && <meta property="og:image" content={post.cover} />}
            <meta name="twitter:card" content={post.cover ? 'summary_large_image' : 'summary'} />
            <meta name="twitter:title" content={post.title} />
            <meta name="twitter:description" content={desc} />
            {post.cover && <meta name="twitter:image" content={post.cover} />}
          </>
        )}
        {articleLd && (
          <script type="application/ld+json">{JSON.stringify(articleLd)}</script>
        )}
      </Helmet>

      <div className="blog-wrap blog-article-wrap">
        <Link to="/blog" className="blog-back">
          ← Back to blog
        </Link>

        {loading && (
          <div className="blog-article-loading">
            <div className="blog-skeleton" style={{ height: 280, marginBottom: 24 }} />
            <div className="blog-skeleton" style={{ height: 40, width: '70%', marginBottom: 12 }} />
            <div className="blog-skeleton" style={{ height: 18, width: '40%', marginBottom: 28 }} />
            <div className="blog-skeleton" style={{ height: 16, width: '100%', marginBottom: 10 }} />
            <div className="blog-skeleton" style={{ height: 16, width: '95%', marginBottom: 10 }} />
            <div className="blog-skeleton" style={{ height: 16, width: '88%' }} />
          </div>
        )}

        {!loading && notFound && (
          <div className="blog-empty-state">
            <p className="blog-empty">We couldn't find that article.</p>
            <Link to="/blog" className="blog-btn">
              Browse all posts
            </Link>
          </div>
        )}

        {!loading && post && (
          <article className="blog-article">
            <header className="blog-article-header">
              <span className="blog-lab">{post.category}</span>
              {post.status === 'draft' && (
                <span className="blog-draft-badge">Draft</span>
              )}
              <h1 className="blog-article-title">{post.title}</h1>
              <div className="blog-meta blog-article-meta">{meta}</div>
            </header>

            <div
              className="blog-article-cover"
              style={{ '--c': topicColor(post.category) }}
            >
              {post.cover ? (
                <img src={post.cover} alt="" />
              ) : (
                <span className="blog-article-cover-fallback">{post.title}</span>
              )}
            </div>

            {post.excerpt && (
              <p className="blog-article-lede">{post.excerpt}</p>
            )}

            <div className="blog-article-body">{renderBody(post.body)}</div>

            <footer className="blog-article-footer">
              <Link to="/blog" className="blog-btn blog-btn--alt">
                ← More stories
              </Link>
              <Link to="/browse-creatives" className="blog-btn">
                Browse creators
              </Link>
            </footer>
          </article>
        )}
      </div>
    </div>
  );
};

export default BlogPost;

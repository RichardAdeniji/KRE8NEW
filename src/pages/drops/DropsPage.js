import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Navbar from '../../components/Navbar';
import { fetchDrops } from '../../utils/dropsApi';
import { formatNaira } from '../../utils/money';
import { DROP_CATEGORY_FILTERS, DROP_CATEGORY_COLORS } from '../../constants/dropCategories';
import './drops-shared.css';
import './DropsPage.css';

const DropsPage = () => {
  const [drops, setDrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await fetchDrops({
          page: 1,
          limit: 24,
          category: category === 'All' ? undefined : category,
          search: search.trim() || undefined,
        });
        if (!cancelled && data.success) setDrops(data.drops || []);
      } catch (e) {
        console.error(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [category, search]);

  return (
    <div className="drops-page">
      <Helmet>
        <title>Drops</title>
        <meta
          name="description"
          content="Limited-time digital products from Nigerian creatives on KRE8."
        />
      </Helmet>
      <Navbar />

      <div className="drops-container">
        <div className="drops-kicker">
          <div className="drops-kicker-rule" />
          <span className="drops-kicker-text">KRE8 Drops</span>
        </div>
        <h1 className="drops-headline">
          Limited work.
          <br />
          <span className="drops-headline-highlight">Real access.</span>
        </h1>
        <p className="drops-lead">
          Buy digital products from creators — assets, video, tutorials, courses, and music. Access
          stays after the sale ends.
        </p>

        <div className="drops-toolbar">
          <input
            type="search"
            className="drops-search"
            placeholder="Search Drops…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="drops-chips">
            {DROP_CATEGORY_FILTERS.map((c) => (
              <button
                key={c}
                type="button"
                className={`drops-chip ${category === c ? 'active' : ''}`}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {loading && <div className="drops-empty">Loading Drops…</div>}

        {!loading && drops.length === 0 && (
          <div className="drops-empty">
            <p>No Drops yet in this filter.</p>
            <Link to="/drops/create" className="drops-btn drops-btn-primary" style={{ marginTop: 12 }}>
              Create a Drop
            </Link>
          </div>
        )}

        {!loading && drops.length > 0 && (
          <div className="drops-blog-grid">
            {drops.map((drop) => (
              <Link
                key={drop.id}
                to={`/drops/${drop.slug || drop.id}`}
                className="drops-blog-card"
              >
                <div
                  className="drops-blog-cover"
                  style={{
                    '--c': DROP_CATEGORY_COLORS[drop.category] || '#EBE7E0',
                  }}
                >
                  {drop.coverImage ? (
                    <img src={drop.coverImage} alt="" loading="lazy" />
                  ) : (
                    drop.title
                  )}
                </div>
                <div className="drops-blog-body">
                  <span className="drops-blog-meta">{drop.category}</span>
                  {drop.onSale ? (
                    <span className="drops-blog-live">Live</span>
                  ) : (
                    <span className="drops-blog-ended">Ended</span>
                  )}
                  <h3>{drop.title}</h3>
                  {drop.creator && (
                    <p className="drops-blog-exc">
                      by {drop.creator.fullName}
                      {drop.creator.username ? ` · @${drop.creator.username}` : ''}
                    </p>
                  )}
                  <div className="drops-blog-footer">
                    <span className="drops-gold">{formatNaira(drop.price)}</span>
                    {(drop._count?.purchases ?? 0) > 0 && (
                      <span className="drops-blog-meta">{drop._count.purchases} sales</span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DropsPage;

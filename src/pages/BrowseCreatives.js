import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { buildApiUrl } from '../utils/api';
import { fetchDrops } from '../utils/dropsApi';
import { useUser } from '../context/UserContext';
import './BrowseCreatives.css';

const CRAFTS = [
  'Video editing',
  'Music',
  'Graphic design',
  'Photography',
  'Writing',
  'Animation',
  'UI/UX design',
  'Web development',
];

const RECENTS_KEY = 'kre8_browse_recents';
const MAX_RECENTS = 8;

function norm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/^@/, '')
    .trim();
}

function scoreMatch(hay, q) {
  const t = norm(hay);
  if (!t || !q) return 0;
  if (t.startsWith(q)) return 2;
  if (t.includes(q)) return 1;
  return 0;
}

function highlight(text, q) {
  const raw = String(text || '');
  if (!q) return raw;
  const lower = raw.toLowerCase();
  const k = norm(q);
  const i = lower.indexOf(k);
  if (i < 0) return raw;
  return (
    <>
      {raw.slice(0, i)}
      <span className="bc-hl">{raw.slice(i, i + k.length)}</span>
      {raw.slice(i + k.length)}
    </>
  );
}

function initials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function avatarUrl(user) {
  if (!user?.profilePicture) return null;
  const p = user.profilePicture;
  return p.startsWith('http') ? p : buildApiUrl(p);
}

function craftOf(user) {
  return user.primarySkill || user.secondarySkill || 'Creator';
}

function naira(price) {
  const n = Number(price);
  if (!(n > 0)) return 'Free';
  return '₦' + n.toLocaleString('en-NG');
}

function dropThumb(drop) {
  const primary = drop.primaryContent;
  if (primary?.thumbnailUrl) return primary.thumbnailUrl;
  const assets = drop.assets || [];
  for (const a of assets) {
    if (a.thumbnailUrl) return a.thumbnailUrl;
  }
  return null;
}

function loadRecents(canStore) {
  if (!canStore) return [];
  try {
    const raw = localStorage.getItem(RECENTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.slice(0, MAX_RECENTS) : [];
  } catch {
    return [];
  }
}

function saveRecents(list, canStore) {
  if (!canStore) return;
  try {
    localStorage.setItem(RECENTS_KEY, JSON.stringify(list.slice(0, MAX_RECENTS)));
  } catch {
    /* ignore */
  }
}

const IconSearch = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

const IconX = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

const IconClock = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const BrowseCreatives = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useUser();
  const canStoreRecents = !!isAuthenticated;

  const [creators, setCreators] = useState([]);
  const [drops, setDrops] = useState([]);
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('top');
  const [cat, setCat] = useState('All');
  const [busy, setBusy] = useState(false);
  const [recents, setRecents] = useState(() => loadRecents(!!localStorage.getItem('kre8_token')));

  const inputRef = useRef(null);
  const shellRef = useRef(null);
  const debounceRef = useRef(null);
  const [debouncedQ, setDebouncedQ] = useState('');

  useEffect(() => {
    setRecents(loadRecents(canStoreRecents));
  }, [canStoreRecents]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [usersRes, dropsRes] = await Promise.all([
          fetch(buildApiUrl('/users/all')).then((r) => r.json()).catch(() => null),
          fetchDrops({ page: 1, limit: 48, ranked: true }).catch(() => null),
        ]);
        if (cancelled) return;
        if (usersRes?.success && Array.isArray(usersRes.users)) {
          const list = usersRes.users.filter(
            (u) => u.userType === 'creative' || u.userType === 'freelancer' || u.primarySkill || u.username
          );
          setCreators(list);
        }
        if (dropsRes?.success && Array.isArray(dropsRes.drops)) {
          setDrops(dropsRes.drops);
        } else if (Array.isArray(dropsRes?.data)) {
          setDrops(dropsRes.data);
        }
      } catch (err) {
        console.error('Browse load error', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounce query for results
  useEffect(() => {
    if (!q.trim()) {
      setDebouncedQ('');
      setBusy(false);
      return undefined;
    }
    setBusy(true);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedQ(q);
      setBusy(false);
    }, 250);
    return () => clearTimeout(debounceRef.current);
  }, [q]);

  const addRecent = useCallback(
    (label) => {
      if (!canStoreRecents || !label) return;
      setRecents((prev) => {
        const next = [label, ...prev.filter((x) => x !== label)].slice(0, MAX_RECENTS);
        saveRecents(next, true);
        return next;
      });
    },
    [canStoreRecents]
  );

  const clearRecents = () => {
    setRecents([]);
    saveRecents([], canStoreRecents);
  };

  const removeRecent = (idx) => {
    setRecents((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      saveRecents(next, canStoreRecents);
      return next;
    });
  };

  const openPanel = () => setOpen(true);
  const closePanel = () => {
    setOpen(false);
    inputRef.current?.blur();
  };

  const filteredGrid = useMemo(() => {
    if (cat === 'All') return creators;
    const k = norm(cat);
    return creators.filter((c) => {
      const skills = [
        c.primarySkill,
        c.secondarySkill,
        ...(c.additionalSkills ? String(c.additionalSkills).split(',').map((s) => s.trim()) : []),
      ]
        .filter(Boolean)
        .map(norm);
      return skills.some((s) => s.includes(k) || k.includes(s));
    });
  }, [creators, cat]);

  const searchResults = useMemo(() => {
    const k = norm(debouncedQ);
    if (!k) return { people: [], drops: [] };

    const people = creators
      .map((p) => {
        const s = Math.max(
          scoreMatch(p.fullName, k),
          scoreMatch(p.username, k),
          scoreMatch(p.primarySkill, k),
          scoreMatch(p.secondarySkill, k),
          scoreMatch(p.location, k) * 0.9,
          scoreMatch(p.bio, k) * 0.5
        );
        return { p, s };
      })
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.p);

    const dropHits = drops
      .map((d) => {
        const s = Math.max(
          scoreMatch(d.title, k),
          scoreMatch(d.category, k),
          scoreMatch(d.description, k) * 0.6,
          scoreMatch(d.creator?.username, k),
          scoreMatch(d.creator?.fullName, k)
        );
        return { d, s };
      })
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.d);

    return { people, drops: dropHits };
  }, [creators, drops, debouncedQ]);

  // Click outside to close
  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (shellRef.current && !shellRef.current.contains(e.target)) {
        closePanel();
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') closePanel();
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const goPerson = (person) => {
    const handle = person.username || person.id;
    addRecent(person.username ? `@${person.username}` : person.fullName);
    closePanel();
    setQ('');
    navigate(`/profile/${handle}`);
  };

  const goDrop = (drop) => {
    addRecent(drop.title);
    closePanel();
    setQ('');
    navigate(`/drops/${drop.slug || drop.id}`);
  };

  const applyCraft = (craft) => {
    setCat(craft);
    addRecent(craft);
    setQ('');
    closePanel();
  };

  const renderPanel = () => {
    const query = q.trim();

    if (!query) {
      if (!canStoreRecents) {
        return (
          <p className="bc-no" style={{ padding: '30px 20px', margin: 0, color: '#6b6a66' }}>
            Sign in to save recent searches.
          </p>
        );
      }
      if (!recents.length) {
        return (
          <p className="bc-no" style={{ padding: '30px 20px', margin: 0, color: '#6b6a66' }}>
            Your recent searches will show up here.
          </p>
        );
      }
      return (
        <>
          <div className="bc-sl">
            Recent
            <button type="button" onClick={clearRecents}>
              Clear all
            </button>
          </div>
          {recents.map((r, i) => (
            <div key={`${r}-${i}`} style={{ display: 'flex', alignItems: 'center' }}>
              <button
                type="button"
                className="bc-rw"
                style={{ flex: 1 }}
                onClick={() => {
                  setQ(r);
                  setTab('top');
                  inputRef.current?.focus();
                }}
              >
                <span className="bc-ic">
                  <IconClock />
                </span>
                <span className="bc-ri">
                  <b>{r}</b>
                </span>
              </button>
              <button
                type="button"
                className="bc-rm"
                aria-label={`Remove ${r} from recent searches`}
                onClick={() => removeRecent(i)}
              >
                <IconX />
              </button>
            </div>
          ))}
        </>
      );
    }

    const tabs = (
      <div className="bc-tabs" role="tablist">
        {[
          ['top', 'Top'],
          ['creators', 'Creators'],
          ['drops', 'Drops'],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            className="bc-tab"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
          >
            {label}
          </button>
        ))}
      </div>
    );

    if (busy) {
      return (
        <>
          {tabs}
          {[0, 1, 2].map((i) => (
            <div className="bc-sk" key={i}>
              <i style={{ width: 44, height: 44, borderRadius: '50%' }} />
              <div style={{ flex: 1, display: 'grid', gap: 7 }}>
                <i style={{ height: 13, width: `${58 - i * 9}%` }} />
                <i style={{ height: 11, width: `${36 + i * 6}%` }} />
              </div>
            </div>
          ))}
        </>
      );
    }

    const { people, drops: dropHits } = searchResults;
    const top = tab === 'top';
    const showPeople = top || tab === 'creators';
    const showDrops = top || tab === 'drops';

    const peopleSlice = top ? people.slice(0, 4) : people;
    const dropsSlice = top ? dropHits.slice(0, 3) : dropHits;

    let body = null;
    const sections = [];

    if (showPeople && peopleSlice.length) {
      sections.push(
        <React.Fragment key="people">
          {top && <div className="bc-sl">Creators</div>}
          {peopleSlice.map((p) => {
            const av = avatarUrl(p);
            return (
              <button key={p.id} type="button" className="bc-rw" onClick={() => goPerson(p)}>
                <span className="bc-av" style={!av ? { background: '#24844F', color: '#fff' } : undefined}>
                  {av ? <img src={av} alt="" /> : initials(p.fullName)}
                </span>
                <span className="bc-ri">
                  <b>{highlight(p.fullName || 'Creator', debouncedQ)}</b>
                  <span>
                    {highlight(p.username ? `@${p.username}` : '', debouncedQ)}
                    {p.username ? ' · ' : ''}
                    {highlight(craftOf(p), debouncedQ)}
                    {p.location ? ` · ${p.location}` : ''}
                  </span>
                </span>
              </button>
            );
          })}
        </React.Fragment>
      );
    }

    if (showDrops && dropsSlice.length) {
      sections.push(
        <React.Fragment key="drops">
          {top && <div className="bc-sl">Drops</div>}
          {dropsSlice.map((d) => {
            const thumb = dropThumb(d);
            const free = d.isFree === true || !(Number(d.price) > 0);
            return (
              <button key={d.id} type="button" className="bc-rw" onClick={() => goDrop(d)}>
                <span className="bc-th">
                  {thumb ? <img src={thumb} alt="" /> : null}
                </span>
                <span className="bc-ri">
                  <b>{highlight(d.title || 'Drop', debouncedQ)}</b>
                  <span>
                    {d.creator?.username ? `@${d.creator.username}` : d.creator?.fullName || 'Creator'}
                    {d.category ? ` · ${d.category}` : ''}
                  </span>
                </span>
                <span className={`bc-bd${free ? ' bc-free' : ''}`}>{naira(d.price)}</span>
              </button>
            );
          })}
        </React.Fragment>
      );
    }

    if (!sections.length) {
      const any = people.length || dropHits.length;
      const lab = top ? '' : tab === 'creators' ? 'creators' : 'Drops';
      body = (
        <div className="bc-no">
          <h3>
            {any ? `No ${lab} for “${query}”` : `No results for “${query}”`}
          </h3>
          <p>
            {any
              ? 'Check another tab, or try a different spelling.'
              : 'Try a name, craft, or place like Abuja.'}
          </p>
        </div>
      );
    } else {
      body = sections;
    }

    return (
      <>
        {tabs}
        {body}
      </>
    );
  };

  return (
    <div className="bc-page">
      <Helmet>
        <title>Browse Creatives</title>
        <meta
          name="description"
          content="Discover Nigerian creators and Drops on KRE8. Search by name, craft, or city."
        />
      </Helmet>

      <div className={`bc-shell${open ? ' bc-open' : ''}`} ref={shellRef}>
        <h1 className="bc-title">
          Browse <em>creatives</em>
        </h1>
        <p className="bc-lead">
          Find creators and Drops. Search by name, @username, craft, or place.
        </p>

        <header className="bc-top">
          <div className="bc-bar" role="search">
            <IconSearch />
            <input
              ref={inputRef}
              type="search"
              placeholder="Search creators and Drops"
              aria-label="Search creators and Drops"
              autoComplete="off"
              enterKeyHint="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setTab('top');
                if (!open) openPanel();
              }}
              onFocus={() => openPanel()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && q.trim()) {
                  addRecent(q.trim());
                }
              }}
            />
            {q ? (
              <button
                type="button"
                className="bc-clr"
                aria-label="Clear search"
                onClick={() => {
                  setQ('');
                  inputRef.current?.focus();
                }}
              >
                <IconX />
              </button>
            ) : null}
          </div>
          <button
            type="button"
            className="bc-cancel"
            onClick={() => {
              setQ('');
              closePanel();
            }}
          >
            Cancel
          </button>
        </header>

        <section className="bc-panel" hidden={!open} aria-label="Search results">
          {renderPanel()}
        </section>

        <div className="bc-main">
          <div className="bc-chips" role="group" aria-label="Filter by craft">
            {['All', ...CRAFTS].map((c) => (
              <button
                key={c}
                type="button"
                className="bc-chip"
                aria-pressed={cat === c}
                onClick={() => setCat(c)}
              >
                {c}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="bc-loading-main" aria-busy="true">
              {Array.from({ length: 8 }).map((_, i) => (
                <span key={i} />
              ))}
            </div>
          ) : filteredGrid.length === 0 ? (
            <div className="bc-empty-main">
              <p>No creators in this craft yet.</p>
              <button type="button" className="bc-chip" onClick={() => setCat('All')}>
                Show all
              </button>
            </div>
          ) : (
            <div className="bc-grid">
              {filteredGrid.map((p) => {
                const av = avatarUrl(p);
                const craft = craftOf(p);
                const handle = p.username || p.id;
                return (
                  <Link
                    key={p.id}
                    to={`/profile/${handle}`}
                    className="bc-tile"
                    aria-label={`${p.fullName}, ${craft}`}
                  >
                    {av ? (
                      <img src={av} alt="" loading="lazy" decoding="async" />
                    ) : (
                      <span className="bc-tile-fallback">{initials(p.fullName)}</span>
                    )}
                    <span className="bc-craft">{craft}</span>
                    <span className="bc-user">{p.username ? `@${p.username}` : p.fullName}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BrowseCreatives;

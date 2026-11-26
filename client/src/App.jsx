import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import { CHANNELS, STATUSES, STATUS_LABELS } from './constants.js';
import AllPosts from './components/AllPosts.jsx';
import Board from './components/Board.jsx';
import CalendarView from './components/CalendarView.jsx';
import Overview from './components/Overview.jsx';
import PostForm from './components/PostForm.jsx';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: '⌂' },
  { id: 'board', label: 'Content Board', icon: '▤' },
  { id: 'calendar', label: 'Calendar', icon: '▦' },
  { id: 'posts', label: 'All Posts', icon: '≡' },
];

function getErrorMessage(error) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export default function App() {
  const [posts, setPosts] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [page, setPage] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [activePost, setActivePost] = useState(null);
  const [initialDate, setInitialDate] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showConflicts, setShowConflicts] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [postResult, conflictResult] = await Promise.all([
        api.getPosts(),
        api.getConflicts(),
        api.getHealth(),
      ]);
      setPosts(postResult);
      setConflicts(conflictResult.conflicts || []);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const overlapIds = useMemo(
    () => new Set(conflicts.flatMap((group) => group.posts.map((post) => post._id))),
    [conflicts]
  );
  const counts = useMemo(
    () => Object.fromEntries(STATUSES.map((status) => [status, posts.filter((post) => post.status === status).length])),
    [posts]
  );

  function navigate(nextPage) {
    setPage(nextPage);
    setMobileNavOpen(false);
  }

  function openForm(post = null, date = '') {
    setFormOpen(true);
    setActivePost(post);
    setInitialDate(date);
    setFormError('');
  }

  function closeForm() {
    if (saving) return;
    setFormOpen(false);
    setActivePost(null);
    setInitialDate('');
    setFormError('');
  }

  async function submitPost(values) {
    setSaving(true);
    setFormError('');
    try {
      let allowOverlap = false;
      while (true) {
        try {
          const payload = { ...values, ...(allowOverlap ? { allowOverlap: true } : {}) };
          if (activePost) await api.updatePost(activePost._id, payload);
          else await api.createPost(payload);
          setFormOpen(false);
          setActivePost(null);
          setInitialDate('');
          setToast(activePost ? 'Post updated.' : 'Draft created.');
          await loadData();
          return;
        } catch (error) {
          if (error.status === 409 && !allowOverlap) {
            if (window.confirm('An overlapping post already exists. Save anyway?')) {
              allowOverlap = true;
              continue;
            }
            return;
          }
          if (error.status === 400 && error.errors?.length) {
            setFormError(`${error.message} ${error.errors.map((item) => item.message).join(' ')}`);
          } else {
            setFormError(getErrorMessage(error));
          }
          return;
        }
      }
    } finally {
      setSaving(false);
    }
  }

  async function movePost(post, direction) {
    const nextStatus = STATUSES[STATUSES.indexOf(post.status) + direction];
    if (!nextStatus) return;
    try {
      try {
        await api.updateStatus(post._id, nextStatus);
      } catch (error) {
        if (error.status !== 409 || !window.confirm('An overlapping post already exists. Save anyway?')) throw error;
        await api.updateStatus(post._id, nextStatus, true);
      }
      setToast(`Moved to ${STATUS_LABELS[nextStatus]}.`);
      await loadData();
    } catch (error) {
      setToast(getErrorMessage(error));
    }
  }

  async function deletePost(post) {
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;
    try {
      await api.deletePost(post._id);
      setToast('Post deleted.');
      await loadData();
    } catch (error) {
      setToast(getErrorMessage(error));
    }
  }

  const pageTitles = {
    overview: ['Overview', 'Your content, at a glance.'],
    board: ['Content Board', 'Move every idea forward.'],
    calendar: ['Calendar', 'Plan your publishing schedule.'],
    posts: ['All Posts', 'Search and manage your content.'],
  };
  const [title, subtitle] = pageTitles[page];

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar${mobileNavOpen ? ' sidebar-open' : ''}`}>
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); navigate('overview'); }}>
          <span className="brand-mark">C</span>
          <span>content<span className="brand-light">flow</span></span>
        </a>
        <p className="nav-label">WORKSPACE</p>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`nav-item${page === item.id ? ' nav-item-active' : ''}`}
              onClick={() => navigate(item.id)}
              aria-current={page === item.id ? 'page' : undefined}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>{item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="workspace-card">
            <span className="workspace-mark">C</span>
            <span><strong>ContentFlow</strong><small>Workspace</small></span>
            <span className="workspace-menu" aria-hidden="true">···</span>
          </div>
          <p className="sidebar-footnote">Plan smarter. Create consistently.</p>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <button className="mobile-menu-button" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation">☰</button>
          <div className="breadcrumbs"><span>Workspace</span><span className="breadcrumb-separator">/</span><strong>{title}</strong></div>
          <button className="button button-primary topbar-create" onClick={() => openForm()}><span aria-hidden="true">＋</span> Create post</button>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div><p className="eyebrow">CONTENTFLOW</p><h1>{title}</h1><p>{subtitle}</p></div>
            {page !== 'overview' && <button className="button button-primary page-create" onClick={() => openForm()}><span aria-hidden="true">＋</span> New post</button>}
          </div>

          {loadError && (
            <section className="load-error" role="alert">
              <div><strong>Couldn’t load your content</strong><p>{loadError}</p></div>
              <button className="button button-quiet" onClick={loadData}>Retry</button>
            </section>
          )}

          {overlapIds.size > 0 && (
            <section className="conflict-banner">
              <span className="conflict-symbol" aria-hidden="true">!</span>
              <div className="conflict-copy">
                <strong>{overlapIds.size} posts have scheduling conflicts</strong>
                <span>Posts share a channel and planned date.</span>
              </div>
              <button className="text-button" onClick={() => setShowConflicts((value) => !value)} aria-expanded={showConflicts}>
                {showConflicts ? 'Hide details' : 'Inspect conflicts'}
              </button>
            </section>
          )}
          {showConflicts && overlapIds.size > 0 && (
            <section className="conflict-details" aria-label="Scheduling conflicts">
              {conflicts.map((group) => (
                <div className="conflict-group" key={`${group.channel}-${group.plannedDate}`}>
                  <strong>{group.channel} · {new Date(`${group.plannedDate}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</strong>
                  <span>{group.posts.map((post) => post.title).join(' · ')}</span>
                </div>
              ))}
            </section>
          )}

          {loading && posts.length === 0 && !loadError ? (
            <div className="loading-state"><span className="spinner" /> Loading your content…</div>
          ) : !loadError || posts.length > 0 ? (
            <>
              {page === 'overview' && <Overview posts={posts} counts={counts} conflicts={conflicts} onNavigate={navigate} onCreate={() => openForm()} onEdit={openForm} />}
              {page === 'board' && <Board posts={posts} overlapIds={overlapIds} onEdit={openForm} onDelete={deletePost} onMove={movePost} onAdd={() => openForm()} />}
              {page === 'calendar' && <CalendarView posts={posts} overlapIds={overlapIds} onAdd={(date) => openForm(null, date)} onEdit={openForm} />}
              {page === 'posts' && <AllPosts posts={posts} overlapIds={overlapIds} onEdit={openForm} onDelete={deletePost} />}
            </>
          ) : null}
          <footer className="page-footer"><span>Plan smarter. Create consistently.</span><span>ContentFlow</span></footer>
        </div>
      </main>

      {formOpen && <PostForm post={activePost} initialDate={initialDate} serverError={formError} busy={saving} onClose={closeForm} onSubmit={submitPost} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

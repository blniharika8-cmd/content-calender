import { CHANNEL_COLORS, STATUS_LABELS } from '../constants.js';

function getTodayKey() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

export default function Overview({ posts, counts, conflicts, onNavigate, onCreate, onEdit }) {
  const upcoming = posts
    .filter((post) => post.status === 'scheduled' && post.plannedDate >= getTodayKey())
    .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate))
    .slice(0, 4);

  return (
    <div className="overview-page">
      <section className="welcome-panel">
        <div>
          <p className="eyebrow">YOUR WORKSPACE</p>
          <h2>Welcome back, Creator</h2>
          <p>Here's your content planning overview.</p>
        </div>
        <span className="welcome-mark" aria-hidden="true">C</span>
      </section>

      <section className="stats-grid" aria-label="Post statistics">
        <article className="stat-card stat-total"><span className="stat-icon">▤</span><div><p>Total posts</p><strong>{posts.length}</strong></div></article>
        {['draft', 'review', 'scheduled', 'published'].map((status) => (
          <article className="stat-card" key={status}>
            <span className={`stat-icon icon-${status}`}>{({ draft: '✎', review: '◷', scheduled: '▦', published: '✓' })[status]}</span>
            <div><p>{STATUS_LABELS[status]}</p><strong>{counts[status] || 0}</strong></div>
          </article>
        ))}
      </section>

      <div className="overview-columns">
        <section className="content-panel upcoming-panel">
          <header className="section-heading">
            <div><h2>Upcoming posts</h2><p>Your next scheduled content</p></div>
            <button className="text-button" onClick={() => onNavigate('calendar')}>Open calendar <span aria-hidden="true">→</span></button>
          </header>
          {upcoming.length ? (
            <div className="upcoming-list">
              {upcoming.map((post) => (
                <button className="upcoming-item" key={post._id} onClick={() => onEdit(post)}>
                  <span className="upcoming-date">
                    <strong>{new Date(`${post.plannedDate}T00:00:00`).getDate()}</strong>
                    <small>{new Date(`${post.plannedDate}T00:00:00`).toLocaleDateString(undefined, { month: 'short' })}</small>
                  </span>
                  <span className="upcoming-details"><strong>{post.title}</strong><small>{post.channel} · {post.assignee || 'Unassigned'}</small></span>
                  <span className="upcoming-channel-dot" style={{ '--channel-color': CHANNEL_COLORS[post.channel] }} />
                </button>
              ))}
            </div>
          ) : (
            <div className="panel-empty"><span className="empty-icon">▦</span><strong>Nothing scheduled yet</strong><span>Scheduled posts will appear here.</span></div>
          )}
        </section>

        <section className="content-panel quick-actions-panel">
          <header className="section-heading"><div><h2>Quick actions</h2><p>Jump back into your workflow</p></div></header>
          <div className="quick-actions">
            <button className="quick-action primary-action" onClick={onCreate}><span className="quick-action-icon">＋</span><span><strong>Create post</strong><small>Start a new draft</small></span><span className="quick-arrow">→</span></button>
            <button className="quick-action" onClick={() => onNavigate('calendar')}><span className="quick-action-icon">▦</span><span><strong>Open calendar</strong><small>See your schedule</small></span><span className="quick-arrow">→</span></button>
            <button className="quick-action" onClick={() => onNavigate('board')}><span className="quick-action-icon">▤</span><span><strong>View content board</strong><small>Track post progress</small></span><span className="quick-arrow">→</span></button>
          </div>
        </section>
      </div>
      {conflicts.length > 0 && <p className="overview-conflict-note">{conflicts.length} channel and date combination{conflicts.length === 1 ? '' : 's'} need attention.</p>}
    </div>
  );
}

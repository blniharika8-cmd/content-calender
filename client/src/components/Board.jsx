import { CHANNEL_COLORS, STATUSES, STATUS_LABELS } from '../constants.js';

function PostCard({ post, onEdit, onDelete, onMove, isOverlap }) {
  const statusIndex = STATUSES.indexOf(post.status);
  const date = new Date(`${post.plannedDate}T00:00:00`);

  return (
    <article className={`post-card${isOverlap ? ' has-overlap' : ''}`}>
      <div className="card-topline">
        <span className="channel-chip" style={{ '--channel-color': CHANNEL_COLORS[post.channel] }}>
          <span className="channel-dot" />{post.channel}
        </span>
        {isOverlap && <span className="overlap-badge">Overlap</span>}
      </div>
      <h3>{post.title}</h3>
      {post.caption && <p className="card-caption">{post.caption}</p>}
      <div className="post-meta">
        <span aria-label="Planned date">▦ {date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
        <span aria-label="Assignee">◉ {post.assignee || 'Unassigned'}</span>
      </div>
      <div className="card-actions">
        <button className="icon-button" disabled={statusIndex === 0} onClick={() => onMove(post, -1)} aria-label="Move to previous status" title="Previous status">←</button>
        <button className="icon-button" disabled={statusIndex === STATUSES.length - 1} onClick={() => onMove(post, 1)} aria-label="Move to next status" title="Next status">→</button>
        <span className="action-spacer" />
        <button className="icon-button" onClick={() => onEdit(post)} aria-label="Edit post" title="Edit">✎</button>
        <button className="icon-button danger-icon" onClick={() => onDelete(post)} aria-label="Delete post" title="Delete">×</button>
      </div>
    </article>
  );
}

export default function Board({ posts, overlapIds, onEdit, onDelete, onMove, onAdd }) {
  return (
    <section className="board-grid" aria-label="Content status board">
      {STATUSES.map((status) => {
        const statusPosts = posts.filter((post) => post.status === status);
        return (
          <div className="board-column" key={status}>
            <header className="column-heading">
              <span className={`status-dot status-${status}`} />
              <h2>{status === 'review' ? 'Review' : STATUS_LABELS[status]}</h2>
              <span className="column-count">{statusPosts.length}</span>
              <button className="column-add" onClick={onAdd} aria-label={`Create a post from ${STATUS_LABELS[status]} column`} title="New posts start as Draft">＋</button>
            </header>
            <div className="column-cards">
              {statusPosts.length ? statusPosts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  isOverlap={overlapIds.has(post._id)}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onMove={onMove}
                />
              )) : <p className="empty-column">No posts yet</p>}
            </div>
          </div>
        );
      })}
    </section>
  );
}

import { useMemo, useState } from 'react';
import { CHANNELS, CHANNEL_COLORS, STATUSES, STATUS_LABELS } from '../constants.js';

function PostActions({ post, onEdit, onDelete }) {
  return (
    <div className="post-list-actions">
      <button className="text-button" onClick={() => onEdit(post)}>Edit</button>
      <button className="text-button danger-text" onClick={() => onDelete(post)}>Delete</button>
    </div>
  );
}

function PostSummary({ post, onEdit }) {
  return (
    <button className="post-summary" onClick={() => onEdit(post)}>
      <span className="post-summary-title">{post.title}</span>
      <span className="post-summary-caption">{post.caption || 'No caption added'}</span>
    </button>
  );
}

export default function AllPosts({ posts, overlapIds, onEdit, onDelete }) {
  const [search, setSearch] = useState('');
  const [channel, setChannel] = useState('');
  const [status, setStatus] = useState('');
  const [sortOrder, setSortOrder] = useState('earliest');

  const filteredPosts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return posts
      .filter((post) => !query || post.title.toLowerCase().includes(query))
      .filter((post) => !channel || post.channel === channel)
      .filter((post) => !status || post.status === status)
      .sort((a, b) => sortOrder === 'latest'
        ? b.plannedDate.localeCompare(a.plannedDate)
        : a.plannedDate.localeCompare(b.plannedDate));
  }, [posts, search, channel, status, sortOrder]);

  const hasFilters = search || channel || status || sortOrder !== 'earliest';
  function clearFilters() {
    setSearch('');
    setChannel('');
    setStatus('');
    setSortOrder('earliest');
  }

  return (
    <section className="content-panel all-posts-panel">
      <div className="posts-toolbar">
        <label className="search-field">
          <span aria-hidden="true">⌕</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search posts by title" aria-label="Search posts by title" />
        </label>
        <label className="filter-field"><span>Channel</span>
          <select value={channel} onChange={(event) => setChannel(event.target.value)} aria-label="Filter by channel">
            <option value="">All channels</option>{CHANNELS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="filter-field"><span>Status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>{STATUSES.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}
          </select>
        </label>
        <label className="filter-field"><span>Planned date</span>
          <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} aria-label="Sort by planned date">
            <option value="earliest">Earliest first</option><option value="latest">Latest first</option>
          </select>
        </label>
        {hasFilters && <button className="text-button clear-filters" onClick={clearFilters}>Clear filters</button>}
      </div>
      <p className="results-count">{filteredPosts.length} {filteredPosts.length === 1 ? 'post' : 'posts'}</p>
      {filteredPosts.length ? (
        <>
          <div className="posts-table-wrap">
            <table className="posts-table">
              <thead><tr><th>Post</th><th>Channel</th><th>Status</th><th>Planned date</th><th>Assignee</th><th aria-label="Actions" /></tr></thead>
              <tbody>
                {filteredPosts.map((post) => (
                  <tr key={post._id}>
                    <td><div className="table-title"><PostSummary post={post} onEdit={onEdit} /><span className="mobile-overlap">{overlapIds.has(post._id) && <span className="overlap-badge">Overlap</span>}</span></div></td>
                    <td><span className="channel-chip" style={{ '--channel-color': CHANNEL_COLORS[post.channel] }}><span className="channel-dot" />{post.channel}</span></td>
                    <td><span className={`status-pill status-pill-${post.status}`}>{STATUS_LABELS[post.status]}</span></td>
                    <td className="date-cell">{new Date(`${post.plannedDate}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                    <td className="assignee-cell">{post.assignee || 'Unassigned'}</td>
                    <td><div className="desktop-overlap">{overlapIds.has(post._id) && <span className="overlap-badge">Overlap</span>}<PostActions post={post} onEdit={onEdit} onDelete={onDelete} /></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="posts-mobile-list">
            {filteredPosts.map((post) => (
              <article className="mobile-post-card" key={post._id}>
                <div className="mobile-post-top"><span className="channel-chip" style={{ '--channel-color': CHANNEL_COLORS[post.channel] }}><span className="channel-dot" />{post.channel}</span>{overlapIds.has(post._id) && <span className="overlap-badge">Overlap</span>}</div>
                <PostSummary post={post} onEdit={onEdit} />
                <div className="mobile-post-meta"><span className={`status-pill status-pill-${post.status}`}>{STATUS_LABELS[post.status]}</span><span>{new Date(`${post.plannedDate}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span><span>{post.assignee || 'Unassigned'}</span></div>
                <PostActions post={post} onEdit={onEdit} onDelete={onDelete} />
              </article>
            ))}
          </div>
        </>
      ) : (
        <div className="panel-empty"><span className="empty-icon">≡</span><strong>{posts.length ? 'No posts match these filters' : 'No posts yet'}</strong><span>{posts.length ? 'Try adjusting or clearing your filters.' : 'Create a post to start planning your content.'}</span>{posts.length > 0 && hasFilters && <button className="text-button" onClick={clearFilters}>Clear filters</button>}</div>
      )}
    </section>
  );
}

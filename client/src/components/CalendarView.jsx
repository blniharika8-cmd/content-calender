import { useMemo, useState } from 'react';
import { CHANNEL_COLORS } from '../constants.js';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export default function CalendarView({ posts, overlapIds, onAdd, onEdit }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(first);
    start.setDate(first.getDate() - offset);
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [month]);
  const todayKey = dateKey(new Date());

  return (
    <section className="calendar-panel" aria-label="Monthly content calendar">
      <header className="calendar-toolbar">
        <div>
          <h2>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
          <p>Click a day to plan a post</p>
        </div>
        <div className="month-actions">
          <button className="icon-button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month">←</button>
          <button className="today-button" onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>Today</button>
          <button className="icon-button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month">→</button>
        </div>
      </header>
      <div className="calendar-grid">
        {WEEKDAYS.map((day) => <div className="weekday" key={day}>{day}</div>)}
        {cells.map((date) => {
          const key = dateKey(date);
          const dayPosts = posts.filter((post) => post.plannedDate === key);
          const hasConflict = dayPosts.some((post) => overlapIds.has(post._id));
          const inMonth = monthKey(date) === monthKey(month);
          return (
            <div className={`calendar-day${inMonth ? '' : ' outside-month'}${hasConflict ? ' calendar-day-conflict' : ''}`} key={key} onClick={() => onAdd(key)}>
              <button
                className={`day-number${key === todayKey ? ' is-today' : ''}`}
                onClick={(event) => { event.stopPropagation(); onAdd(key); }}
                aria-label={`Add post on ${date.toLocaleDateString()}`}
              >
                {date.getDate()}
              </button>
              <div className="day-posts">
                {dayPosts.map((post) => (
                  <button
                    className="calendar-post"
                    key={post._id}
                    style={{ '--channel-color': CHANNEL_COLORS[post.channel] }}
                    onClick={(event) => { event.stopPropagation(); onEdit(post); }}
                    title={`${post.title} · ${post.channel}${overlapIds.has(post._id) ? ' · Overlap' : ''}`}
                  >
                    <span className="calendar-post-title">{post.title}</span>
                    {overlapIds.has(post._id) && <span className="calendar-conflict-mark" aria-label="Scheduling overlap">!</span>}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

import { Edit2, Plus, Trash2 } from 'lucide-react';
import { PLATFORM_MAP, STATUS_MAP } from '../constants/platforms.js';
import { resolveMediaUrl } from '../api/client.js';
import PlatformBadge from './PlatformBadge.jsx';
import StatusBadge from './StatusBadge.jsx';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dateKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatTime(date) {
  return new Date(date).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function groupPostsByDay(posts) {
  const map = new Map();
  for (const post of posts) {
    const key = dateKey(post.scheduledAt);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(post);
  }
  for (const list of map.values()) {
    list.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  }
  return map;
}

export default function CalendarGrid({
  view,
  currentDate,
  posts,
  onSelectDate,
  onEditPost,
  onDeletePost,
}) {
  const grouped = groupPostsByDay(posts);
  const todayKey = dateKey(new Date());

  if (view === 'month') {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = firstOfMonth.getDay();
    const gridStart = new Date(year, month, 1 - startOffset);

    const cells = Array.from({ length: 42 }, (_, idx) => {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + idx);
      return d;
    });

    return (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-slate-200">
          {cells.map((cellDate) => {
            const key = dateKey(cellDate);
            const inCurrentMonth = cellDate.getMonth() === month;
            const isToday = key === todayKey;
            const dayPosts = grouped.get(key) || [];

            return (
              <div
                key={key}
                onClick={() => onSelectDate(cellDate)}
                className={`group min-h-[120px] cursor-pointer p-2 transition hover:bg-indigo-50/30 ${
                  inCurrentMonth ? 'bg-white' : 'bg-slate-50/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                      isToday
                        ? 'bg-indigo-600 text-white'
                        : inCurrentMonth
                          ? 'text-slate-800'
                          : 'text-slate-400'
                    }`}
                  >
                    {cellDate.getDate()}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectDate(cellDate);
                    }}
                    className="rounded-md p-1 text-slate-400 opacity-0 transition hover:bg-indigo-100 hover:text-indigo-700 group-hover:opacity-100"
                    title="Schedule post on this date"
                    aria-label={`Schedule post on ${key}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-1.5 space-y-1">
                  {dayPosts.slice(0, 3).map((post) => {
                    const statusStyle = STATUS_MAP[post.status]?.calendarClass || STATUS_MAP.Draft.calendarClass;
                    const PlatformIcon = PLATFORM_MAP[post.platform]?.icon;

                    return (
                      <div
                        key={post._id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditPost(post);
                        }}
                        className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition ${statusStyle}`}
                        title={`${post.title} (${post.platform} • ${post.status})`}
                      >
                        {PlatformIcon && <PlatformIcon className="h-3 w-3 shrink-0" />}
                        <span className="truncate flex-1">{post.title}</span>
                        <span className="hidden text-[10px] opacity-75 xl:inline">
                          {formatTime(post.scheduledAt)}
                        </span>
                      </div>
                    );
                  })}
                  {dayPosts.length > 3 && (
                    <p className="px-1 text-[11px] font-medium text-indigo-600">
                      +{dayPosts.length - 3} more
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (view === 'week') {
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());

    const weekDays = Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + idx);
      return d;
    });

    return (
      <div className="grid gap-3 md:grid-cols-7">
        {weekDays.map((dayDate) => {
          const key = dateKey(dayDate);
          const isToday = key === todayKey;
          const dayPosts = grouped.get(key) || [];

          return (
            <div
              key={key}
              className={`flex min-h-[280px] flex-col rounded-2xl border bg-white p-3 shadow-sm ${
                isToday ? 'border-indigo-400 ring-2 ring-indigo-500/15' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <p className="text-xs font-medium uppercase text-slate-500">
                    {WEEKDAYS[dayDate.getDay()]}
                  </p>
                  <p
                    className={`mt-0.5 text-base font-bold ${
                      isToday ? 'text-indigo-600' : 'text-slate-900'
                    }`}
                  >
                    {dayDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectDate(dayDate)}
                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                  title="Add post"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex-1 space-y-2">
                {dayPosts.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => onSelectDate(dayDate)}
                    className="flex h-full min-h-[120px] w-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs font-medium text-slate-400 transition hover:border-indigo-300 hover:text-indigo-600"
                  >
                    + Add post
                  </button>
                ) : (
                  dayPosts.map((post) => {
                    const statusStyle = STATUS_MAP[post.status]?.calendarClass || STATUS_MAP.Draft.calendarClass;
                    const PlatformIcon = PLATFORM_MAP[post.platform]?.icon;

                    return (
                      <div
                        key={post._id}
                        className={`rounded-xl p-2.5 transition ${statusStyle}`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px] font-semibold">
                          <span className="inline-flex items-center gap-1">
                            {PlatformIcon && <PlatformIcon className="h-3.5 w-3.5" />}
                            <span>{formatTime(post.scheduledAt)}</span>
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditPost(post)}
                              className="rounded p-0.5 hover:bg-white/70"
                              aria-label={`Edit ${post.title}`}
                            >
                              <Edit2 className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeletePost(post)}
                              className="rounded p-0.5 text-red-600 hover:bg-white/70"
                              aria-label={`Delete ${post.title}`}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        <p
                          onClick={() => onEditPost(post)}
                          className="mt-1 cursor-pointer text-xs font-semibold leading-snug"
                        >
                          {post.title}
                        </p>
                        <p className="mt-0.5 text-[10px] opacity-75">{post.status}</p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Day view
  const activeKey = dateKey(currentDate);
  const dayPosts = grouped.get(activeKey) || [];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">
            {currentDate.toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </h3>
          <p className="text-sm text-slate-500">
            {dayPosts.length} {dayPosts.length === 1 ? 'post' : 'posts'} scheduled for this day
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectDate(currentDate)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          <span>Add Post for Day</span>
        </button>
      </div>

      {dayPosts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 text-center">
          <p className="text-base font-semibold text-slate-800">No posts scheduled on this day</p>
          <p className="mt-1 text-sm text-slate-500">
            Click the button above to plan content for this date.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {dayPosts.map((post) => {
            const statusStyle = STATUS_MAP[post.status]?.calendarClass || STATUS_MAP.Draft.calendarClass;
            const mediaSrc = resolveMediaUrl(post.imageUrl);

            return (
              <div
                key={post._id}
                className={`flex flex-col gap-4 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center ${statusStyle}`}
              >
                {mediaSrc && (
                  <img
                    src={mediaSrc}
                    alt={post.title}
                    className="h-20 w-full shrink-0 rounded-xl object-cover sm:w-28"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold">{formatTime(post.scheduledAt)}</span>
                    <PlatformBadge platform={post.platform} size="xs" />
                    <StatusBadge status={post.status} />
                  </div>
                  <h4 className="mt-1.5 text-base font-semibold text-slate-900">{post.title}</h4>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">{post.description}</p>
                  {post.hashtags?.length > 0 && (
                    <p className="mt-1.5 text-xs font-medium text-indigo-700">
                      {post.hashtags.join(' ')}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEditPost(post)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePost(post)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

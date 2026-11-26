import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Loader2, Plus } from 'lucide-react';
import { postsApi } from '../api/client.js';
import { PLATFORMS, STATUSES } from '../constants/platforms.js';
import CalendarGrid from '../components/CalendarGrid.jsx';
import { useToast } from '../context/ToastContext.jsx';

const VIEWS = [
  { id: 'month', label: 'Monthly' },
  { id: 'week', label: 'Weekly' },
  { id: 'day', label: 'Daily' },
];

export default function CalendarPage({
  refreshKey,
  onCreatePost,
  onEditPost,
  onDeletePost,
}) {
  const toast = useToast();
  const [view, setView] = useState('month');
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [platformFilter, setPlatformFilter] = useState('All');
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await postsApi.list({ platform: platformFilter });
      setPosts(data.posts || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load calendar posts.');
    } finally {
      setLoading(false);
    }
  }, [platformFilter, toast]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts, refreshKey]);

  const stepDate = (direction) => {
    setCurrentDate((prev) => {
      const next = new Date(prev);
      if (view === 'month') next.setMonth(prev.getMonth() + direction);
      else if (view === 'week') next.setDate(prev.getDate() + 7 * direction);
      else next.setDate(prev.getDate() + direction);
      return next;
    });
  };

  const periodLabel = useMemo(() => {
    if (view === 'month') {
      return currentDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    }
    if (view === 'week') {
      const start = new Date(currentDate);
      start.setDate(currentDate.getDate() - currentDate.getDay());
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      const startStr = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const endStr = end.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      return `${startStr} – ${endStr}`;
    }
    return currentDate.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, [currentDate, view]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Content Calendar</h1>
          <p className="mt-1 text-sm text-slate-500">
            Click any date to schedule content, or click a post to edit or delete it.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onCreatePost(currentDate)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          <span>Schedule Post</span>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => stepDate(-1)}
              className="rounded-lg p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900"
              aria-label="Previous period"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCurrentDate(new Date())}
              className="rounded-lg px-3 py-1 text-xs font-semibold text-slate-700 transition hover:bg-white"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => stepDate(1)}
              className="rounded-lg p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900"
              aria-label="Next period"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <h2 className="ml-1 flex items-center gap-2 text-base font-semibold text-slate-900">
            <CalendarIcon className="h-4 w-4 text-indigo-600" />
            <span>{periodLabel}</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            aria-label="Filter calendar by platform"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Platforms</option>
            {PLATFORMS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {VIEWS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  view === item.id
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Status Color Legend */}
      <div className="flex flex-wrap items-center gap-4 px-1 text-xs text-slate-600">
        <span className="font-semibold text-slate-500">Status colors:</span>
        {STATUSES.map((s) => (
          <span key={s.value} className="inline-flex items-center gap-1.5 font-medium">
            <span className={`h-2.5 w-2.5 rounded-full ${s.dotClass}`} />
            <span>{s.label}</span>
          </span>
        ))}
      </div>

      {loading ? (
        <div className="flex min-h-[360px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        </div>
      ) : (
        <CalendarGrid
          view={view}
          currentDate={currentDate}
          posts={posts}
          onSelectDate={(date) => onCreatePost(date)}
          onEditPost={onEditPost}
          onDeletePost={onDeletePost}
        />
      )}
    </div>
  );
}

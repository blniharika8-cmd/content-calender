import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FileEdit,
  Hourglass,
  Loader2,
  Plus,
} from 'lucide-react';
import { postsApi } from '../api/client.js';
import { PLATFORM_MAP, STATUSES } from '../constants/platforms.js';
import StatCard from '../components/StatCard.jsx';
import PlatformBadge from '../components/PlatformBadge.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useToast } from '../context/ToastContext.jsx';

function formatRelative(dateStr) {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function DashboardPage({ refreshKey, onCreatePost, onEditPost }) {
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async () => {
    setLoading(true);
    try {
      const data = await postsApi.getStats();
      setStats(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadStats();
  }, [loadStats, refreshKey]);

  if (loading && !stats) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  const counts = stats?.counts || {
    total: 0,
    scheduled: 0,
    published: 0,
    draft: 0,
    pending: 0,
  };
  const upcoming = stats?.upcoming || [];
  const recentActivity = stats?.recentActivity || [];
  const byPlatform = stats?.byPlatform || [];

  const publishRate = counts.total > 0 ? Math.round((counts.published / counts.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track your content pipeline, upcoming schedule, and platform distribution.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/calendar"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <span>Open Calendar</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => onCreatePost()}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            <span>New Post</span>
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Scheduled Posts"
          value={counts.scheduled}
          subtitle="Queued on your calendar"
          icon={CalendarCheck2}
          iconBg="bg-indigo-50"
          iconColor="text-indigo-600"
        />
        <StatCard
          title="Published Posts"
          value={counts.published}
          subtitle={`${publishRate}% of ${counts.total} total posts`}
          icon={CheckCircle2}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
        />
        <StatCard
          title="Draft Posts"
          value={counts.draft}
          subtitle="Ideas in progress"
          icon={FileEdit}
          iconBg="bg-slate-100"
          iconColor="text-slate-600"
        />
        <StatCard
          title="Pending Posts"
          value={counts.pending}
          subtitle="Awaiting review or approval"
          icon={Hourglass}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
        />
      </div>

      {/* Upcoming + Content Performance Overview */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Upcoming Scheduled Posts */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">Upcoming Scheduled Posts</h2>
            </div>
            <Link to="/posts" className="text-xs font-semibold text-indigo-600 hover:underline">
              View all
            </Link>
          </div>

          {upcoming.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm font-semibold text-slate-800">No upcoming scheduled posts</p>
              <p className="mt-1 text-xs text-slate-500">
                Schedule a post with a future date to see it here.
              </p>
              <button
                type="button"
                onClick={() => onCreatePost()}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Schedule Post</span>
              </button>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {upcoming.map((post) => (
                <div
                  key={post._id}
                  onClick={() => onEditPost(post)}
                  className="flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl px-2 py-3 transition hover:bg-slate-50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{post.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {new Date(post.scheduledAt).toLocaleString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <PlatformBadge platform={post.platform} size="xs" />
                    <StatusBadge status={post.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Content Performance Overview */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">Content Performance Overview</h2>
            </div>
            <span className="text-xs font-medium text-slate-500">{counts.total} total</span>
          </div>

          <div className="mt-4 space-y-5">
            {/* Completion Rate */}
            <div className="rounded-xl bg-slate-50 p-3.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Publishing Completion Rate</span>
                <span className="text-emerald-700">{publishRate}%</span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${publishRate}%` }}
                />
              </div>
            </div>

            {/* Status Pipeline */}
            <div>
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Pipeline by Status
              </p>
              <div className="space-y-2.5">
                {STATUSES.map((s) => {
                  const value = counts[s.value.toLowerCase()] || 0;
                  const pct = counts.total > 0 ? Math.round((value / counts.total) * 100) : 0;
                  return (
                    <div key={s.value}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">{s.label}</span>
                        <span className="text-slate-500">
                          {value} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${s.barClass}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Platform Mix */}
            <div>
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Distribution by Platform
              </p>
              <div className="space-y-2">
                {byPlatform.map((item) => {
                  const cfg = PLATFORM_MAP[item.platform];
                  const Icon = cfg?.icon;
                  const pct = counts.total > 0 ? Math.round((item.count / counts.total) * 100) : 0;
                  return (
                    <div key={item.platform} className="flex items-center gap-3 text-xs">
                      <div className="flex w-28 shrink-0 items-center gap-1.5 font-medium text-slate-700">
                        {Icon && <Icon className="h-3.5 w-3.5 text-slate-500" />}
                        <span className="truncate">{item.platform}</span>
                      </div>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            cfg?.accentBar || 'bg-indigo-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-semibold text-slate-600">
                        {item.count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Recent Activity */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
          </div>
        </div>

        {recentActivity.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No activity yet. Create your first content post to start tracking updates.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {recentActivity.map((post) => (
              <div
                key={post._id}
                onClick={() => onEditPost(post)}
                className="flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl px-2 py-3 transition hover:bg-slate-50"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{post.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Updated {formatRelative(post.updatedAt)} &bull; Scheduled for{' '}
                    {new Date(post.scheduledAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <PlatformBadge platform={post.platform} size="xs" />
                  <StatusBadge status={post.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

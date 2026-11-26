import { useCallback, useEffect, useState } from 'react';
import { FileText, Loader2, Plus, Search } from 'lucide-react';
import { postsApi } from '../api/client.js';
import { PLATFORMS, STATUSES } from '../constants/platforms.js';
import PostCard from '../components/PostCard.jsx';
import Modal from '../components/Modal.jsx';
import PostPreview from '../components/PostPreview.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const STATUS_TABS = ['All', ...STATUSES.map((s) => s.value)];

export default function PostsPage({
  refreshKey,
  onCreatePost,
  onEditPost,
  onDeletePost,
}) {
  const { user } = useAuth();
  const toast = useToast();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('upcoming');
  const [previewPost, setPreviewPost] = useState(null);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await postsApi.list({
        status: statusFilter,
        platform: platformFilter,
        search: search.trim(),
        sort,
      });
      setPosts(data.posts || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load posts.');
    } finally {
      setLoading(false);
    }
  }, [platformFilter, search, sort, statusFilter, toast]);

  useEffect(() => {
    const timer = setTimeout(loadPosts, 150);
    return () => clearTimeout(timer);
  }, [loadPosts, refreshKey]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Posts</h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, preview, edit, and manage all your social media posts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onCreatePost()}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          <span>Create Post</span>
        </button>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab === 'All' ? 'All Posts' : `${tab} Posts`}
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, caption, or #hashtag..."
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            aria-label="Filter by platform"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Platforms</option>
            {PLATFORMS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort posts"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="upcoming">Schedule Date ↑</option>
            <option value="oldest">Schedule Date ↓</option>
            <option value="updated">Recently Updated</option>
            <option value="newest">Newest Created</option>
          </select>
        </div>
      </div>

      {/* Posts List */}
      {loading ? (
        <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        </div>
      ) : posts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <FileText className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900">No posts found</h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {search || statusFilter !== 'All' || platformFilter !== 'All'
              ? 'Try clearing your search or changing the active filters.'
              : 'Get started by creating your first content post.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {(search || statusFilter !== 'All' || platformFilter !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('All');
                  setPlatformFilter('All');
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => onCreatePost()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              <span>Create Post</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {posts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              onPreview={setPreviewPost}
              onEdit={onEditPost}
              onDelete={onDeletePost}
            />
          ))}
        </div>
      )}

      {/* Quick Preview Modal */}
      <Modal
        open={Boolean(previewPost)}
        onClose={() => setPreviewPost(null)}
        title="Post Preview"
        maxWidth="max-w-lg"
      >
        {previewPost && (
          <PostPreview
            title={previewPost.title}
            description={previewPost.description}
            platform={previewPost.platform}
            status={previewPost.status}
            scheduledAt={previewPost.scheduledAt}
            hashtags={previewPost.hashtags}
            imagePreview={previewPost.imageUrl}
            authorName={user?.name || 'Your Brand'}
          />
        )}
      </Modal>
    </div>
  );
}

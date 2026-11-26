import { CalendarClock, Edit2, Eye, Image as ImageIcon, Trash2 } from 'lucide-react';
import { resolveMediaUrl } from '../api/client.js';
import PlatformBadge from './PlatformBadge.jsx';
import StatusBadge from './StatusBadge.jsx';

export default function PostCard({ post, onEdit, onDelete, onPreview }) {
  const formattedDate = new Date(post.scheduledAt).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const mediaSrc = resolveMediaUrl(post.imageUrl);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      {mediaSrc ? (
        <div className="relative h-40 w-full overflow-hidden bg-slate-100">
          <img
            src={mediaSrc}
            alt={post.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        </div>
      ) : (
        <div className="flex h-24 items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 text-slate-300">
          <ImageIcon className="h-7 w-7" />
        </div>
      )}

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PlatformBadge platform={post.platform} size="xs" />
          <StatusBadge status={post.status} />
        </div>

        <h3 className="mt-3 line-clamp-1 text-base font-semibold text-slate-900">
          {post.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-600">{post.description}</p>

        {post.hashtags?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {post.hashtags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
              >
                {tag}
              </span>
            ))}
            {post.hashtags.length > 4 && (
              <span className="px-1 text-[11px] text-slate-400">
                +{post.hashtags.length - 4}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-center gap-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
            <span>{formattedDate}</span>
          </div>

          <div className="mt-3 flex items-center gap-2">
            {onPreview && (
              <button
                type="button"
                onClick={() => onPreview(post)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Preview</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onEdit(post)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <Edit2 className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(post)}
              className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-red-50/60 p-1.5 text-red-600 transition hover:bg-red-100"
              aria-label={`Delete ${post.title}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

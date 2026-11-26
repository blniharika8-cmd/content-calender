import { CalendarClock, Image as ImageIcon } from 'lucide-react';
import { PLATFORM_MAP } from '../constants/platforms.js';
import { resolveMediaUrl } from '../api/client.js';
import PlatformBadge from './PlatformBadge.jsx';
import StatusBadge from './StatusBadge.jsx';

export default function PostPreview({
  title,
  description,
  platform,
  status,
  scheduledAt,
  hashtags = [],
  imagePreview,
  authorName = 'Your Brand',
}) {
  const platformConfig = PLATFORM_MAP[platform] || PLATFORM_MAP.Instagram;
  const formattedDate = scheduledAt
    ? new Date(scheduledAt).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'Not scheduled yet';

  const normalizedTags = Array.isArray(hashtags)
    ? hashtags
    : String(hashtags || '')
        .split(/[\s,]+/)
        .map((t) => t.trim().replace(/^#+/, ''))
        .filter(Boolean)
        .map((t) => `#${t}`);

  const resolvedImg = resolveMediaUrl(imagePreview);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className={`h-1.5 w-full ${platformConfig.accentBar}`} />

      <div className="p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
              {authorName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">{authorName}</p>
              <p className="text-xs text-slate-500">{platformConfig.handle}</p>
            </div>
          </div>
          <StatusBadge status={status || 'Draft'} />
        </div>

        <div className="mt-3">
          <PlatformBadge platform={platform} size="xs" />
        </div>

        <h4 className="mt-3 text-base font-semibold text-slate-900">
          {title?.trim() || 'Your post title will appear here'}
        </h4>

        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600">
          {description?.trim() ||
            'Start typing your caption or post description to preview how your content looks before saving.'}
        </p>

        {normalizedTags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {normalizedTags.map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          {resolvedImg ? (
            <img
              src={resolvedImg}
              alt={title || 'Post preview'}
              className="h-48 w-full object-cover"
            />
          ) : (
            <div className="flex h-36 flex-col items-center justify-center gap-1.5 text-slate-400">
              <ImageIcon className="h-7 w-7" />
              <span className="text-xs font-medium">No image attached</span>
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
          <span>{formattedDate}</span>
        </div>
      </div>
    </div>
  );
}

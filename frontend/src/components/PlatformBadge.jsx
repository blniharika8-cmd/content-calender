import { PLATFORM_MAP } from '../constants/platforms.js';

export default function PlatformBadge({ platform, size = 'sm' }) {
  const config = PLATFORM_MAP[platform];
  if (!config) {
    return (
      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
        {platform}
      </span>
    );
  }

  const Icon = config.icon;
  const padding = size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${config.badgeClass} ${padding}`}
    >
      <Icon className={size === 'xs' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      <span>{config.label}</span>
    </span>
  );
}

import { STATUS_MAP } from '../constants/platforms.js';

export default function StatusBadge({ status }) {
  const config = STATUS_MAP[status] || STATUS_MAP.Draft;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${config.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dotClass}`} />
      <span>{config.label}</span>
    </span>
  );
}

import { Facebook, Instagram, Linkedin, Twitter, Youtube } from 'lucide-react';

export const PLATFORMS = [
  {
    value: 'Instagram',
    label: 'Instagram',
    icon: Instagram,
    badgeClass: 'bg-pink-50 text-pink-700 border-pink-200',
    accentBar: 'bg-pink-500',
    handle: '@yourbrand',
  },
  {
    value: 'Facebook',
    label: 'Facebook',
    icon: Facebook,
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    accentBar: 'bg-blue-600',
    handle: 'Your Brand Page',
  },
  {
    value: 'LinkedIn',
    label: 'LinkedIn',
    icon: Linkedin,
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    accentBar: 'bg-sky-600',
    handle: 'Your Company',
  },
  {
    value: 'X (Twitter)',
    label: 'X (Twitter)',
    icon: Twitter,
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
    accentBar: 'bg-slate-800',
    handle: '@yourbrand',
  },
  {
    value: 'YouTube',
    label: 'YouTube',
    icon: Youtube,
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    accentBar: 'bg-red-600',
    handle: 'Your Channel',
  },
];

export const PLATFORM_MAP = Object.fromEntries(PLATFORMS.map((p) => [p.value, p]));

export const STATUSES = [
  {
    value: 'Draft',
    label: 'Draft',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    calendarClass: 'bg-slate-100 text-slate-800 border-l-4 border-l-slate-400 hover:bg-slate-200/70',
    dotClass: 'bg-slate-400',
    barClass: 'bg-slate-400',
  },
  {
    value: 'Pending',
    label: 'Pending',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    calendarClass: 'bg-amber-50 text-amber-900 border-l-4 border-l-amber-500 hover:bg-amber-100/80',
    dotClass: 'bg-amber-500',
    barClass: 'bg-amber-500',
  },
  {
    value: 'Scheduled',
    label: 'Scheduled',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    calendarClass: 'bg-indigo-50 text-indigo-900 border-l-4 border-l-indigo-500 hover:bg-indigo-100/80',
    dotClass: 'bg-indigo-500',
    barClass: 'bg-indigo-500',
  },
  {
    value: 'Published',
    label: 'Published',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    calendarClass: 'bg-emerald-50 text-emerald-900 border-l-4 border-l-emerald-500 hover:bg-emerald-100/80',
    dotClass: 'bg-emerald-500',
    barClass: 'bg-emerald-500',
  },
];

export const STATUS_MAP = Object.fromEntries(STATUSES.map((s) => [s.value, s]));

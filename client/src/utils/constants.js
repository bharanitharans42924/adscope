export const PLATFORMS = [
  'Meta (Facebook)',
  'Instagram',
  'Google Search',
  'Google Display',
  'LinkedIn',
  'YouTube',
  'TikTok',
  'X (Twitter)',
  'Pinterest',
  'Other',
];

export const CREATIVE_FORMATS = [
  'Static Image',
  'Video',
  'Carousel',
  'Text / Search',
  'Story / Reel',
  'Display Banner',
  'Interactive / Poll',
  'Influencer / UGC',
];

export const MESSAGE_CATEGORIES = [
  'Uncategorized',
  'Promotional / Discount',
  'Product Launch / Innovation',
  'Social Proof / Trust',
  'Urgency / Scarcity',
  'Educational / Value-Driven',
  'Brand Storytelling',
  'Comparison / Competitive',
  'Seasonal / Event',
];

export const CHART_COLORS = [
  '#2563EB', // blue-600
  '#7C3AED', // violet-600
  '#0EA5E9', // sky-500
  '#10B981', // emerald-500
  '#F59E0B', // amber-500
  '#EC4899', // pink-500
  '#6366F1', // indigo-500
  '#14B8A6', // teal-500
];

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatRelativeTime(value) {
  if (!value) return '';
  const diffSec = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatDate(value);
}

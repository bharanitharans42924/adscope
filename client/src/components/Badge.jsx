const VARIANTS = {
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/15',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  rose: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  slate: 'bg-slate-100 text-slate-700 ring-slate-500/15',
  navy: 'bg-slate-900 text-white ring-slate-900/20',
};

export default function Badge({ children, variant = 'slate', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        VARIANTS[variant] || VARIANTS.slate
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function DataOriginBadge({ type = 'measured' }) {
  if (type === 'ai') {
    return (
      <Badge variant="violet" className="text-[11px] font-semibold uppercase tracking-wide">
        AI / NLP Interpretation
      </Badge>
    );
  }
  return (
    <Badge variant="blue" className="text-[11px] font-semibold uppercase tracking-wide">
      Measured Data
    </Badge>
  );
}

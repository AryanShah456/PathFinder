import type { ApplicationStatus, ListingStatus, OpportunityType } from '@/types/database';

export function StatusBadge({ status }: { status: ApplicationStatus | ListingStatus }) {
  const styles: Record<string, string> = {
    Pending: 'bg-yellow-400/10 text-yellow-400 border-yellow-400/30',
    Accepted: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    Declined: 'bg-red-500/10 text-red-400 border-red-500/30',
    Open: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    Closed: 'bg-gray-500/10 text-gray-400 border-gray-500/30',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
        styles[status] || styles.Pending
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function TypeBadge({ type }: { type: OpportunityType }) {
  const isShadow = type === 'Job Shadowing';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${
        isShadow
          ? 'border-blue-500/30 bg-blue-500/10 text-blue-400'
          : 'border-yellow-400/30 bg-yellow-400/10 text-yellow-400'
      }`}
    >
      {type}
    </span>
  );
}

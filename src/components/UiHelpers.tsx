import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="border border-dashed border-white/12 bg-[#111114]/60 rounded-lg px-6 py-12 text-center">
      <Inbox className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
      <h3 className="text-base font-semibold text-zinc-200 mb-1.5">{title}</h3>
      <p className="text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
      <div>
        <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-wide text-white leading-none">
          {title}
        </h2>
        {subtitle && <p className="text-sm text-zinc-400 mt-2">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function MatchStatusText({ status }: { status: string }) {
  const lower = status.toLowerCase();
  if (lower === 'live' || lower === 'ongoing') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-red-600 text-white rounded-sm">
        LIVE
      </span>
    );
  }
  if (lower === 'open' || lower === 'released') {
    return <span className="text-xs font-semibold text-emerald-400">{status}</span>;
  }
  if (lower === 'upcoming' || lower === 'scheduled') {
    return <span className="text-xs font-semibold text-orange-400">{status}</span>;
  }
  if (lower === 'full' || lower === 'closed' || lower === 'archived') {
    return <span className="text-xs font-semibold text-red-400">{status}</span>;
  }
  return <span className="text-xs font-semibold text-zinc-400">{status}</span>;
}

export function DemoMarker({ isDemo }: { isDemo?: boolean }) {
  if (!isDemo) return null;
  return (
    <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400">
      Demo
    </span>
  );
}

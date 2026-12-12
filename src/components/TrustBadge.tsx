import { ShieldCheck, Shield, ShieldAlert } from 'lucide-react';
import { getTrustBadge } from '@/hooks/useTrustNetwork';

interface TrustBadgeProps {
  level: string;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

export default function TrustBadge({ level, size = 'sm', showLabel = false }: TrustBadgeProps) {
  const badge = getTrustBadge(level);
  const iconSize = size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5';

  const Icon = level === 'quantum-trusted' ? ShieldCheck : level === 'partially-trusted' ? Shield : ShieldAlert;

  return (
    <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[8px] font-label ${badge.bg} ${badge.color}`}>
      <Icon className={iconSize} />
      {showLabel && badge.label}
    </span>
  );
}

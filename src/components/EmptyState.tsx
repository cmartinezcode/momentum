import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  tone?: 'default' | 'green' | 'lavender';
  compact?: boolean;
}

export default function EmptyState({ icon: Icon, title, description, action, tone = 'default', compact = false }: EmptyStateProps) {
  return (
    <div className={`empty-state empty-${tone} ${compact ? 'empty-compact' : ''}`}>
      <span className="empty-icon" aria-hidden="true">
        <Icon size={22} />
      </span>
      <div className="empty-copy">
        <p className="empty-title">{title}</p>
        {description && <p className="empty-description">{description}</p>}
      </div>
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

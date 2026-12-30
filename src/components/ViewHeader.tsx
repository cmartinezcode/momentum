import type { ReactNode } from 'react';

interface ViewHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}

export default function ViewHeader({ eyebrow, title, subtitle, children }: ViewHeaderProps) {
  return (
    <header className="view-head">
      <div className="view-head-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="view-title">{title}</h1>
        {subtitle && <p className="view-sub">{subtitle}</p>}
      </div>
      {children && <div className="view-actions">{children}</div>}
    </header>
  );
}

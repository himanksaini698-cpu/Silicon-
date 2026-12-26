import React from 'react';
import { Plus } from 'lucide-react';

interface GlassButtonProps {
  label: string;
  trailingIcon: React.ReactNode;
  onClick: () => void;
  ariaLabel?: string;
  testId?: string;
}

/**
 * Reusable frosted-glass pill button with backdrop blur, hairline border,
 * subtle elevation, and spring press feedback.
 */
export const GlassButton: React.FC<GlassButtonProps> = ({
  label,
  trailingIcon,
  onClick,
  ariaLabel,
  testId,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? label}
      data-testid={testId}
      className="glass-pill-button group flex h-[60px] w-full cursor-pointer items-center justify-between rounded-full px-4 text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900/[0.06] text-slate-900 transition-transform duration-200 group-hover:scale-105 group-hover:bg-slate-900/[0.1]">
        <Plus className="h-[18px] w-[18px]" strokeWidth={2.25} />
      </span>

      <span className="whitespace-nowrap px-3 text-[16px] font-semibold tracking-[-0.01em] text-slate-900">
        {label}
      </span>

      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/85 text-slate-700 shadow-xs ring-1 ring-slate-900/5 transition-transform duration-200 group-hover:scale-105">
        {trailingIcon}
      </span>
    </button>
  );
};

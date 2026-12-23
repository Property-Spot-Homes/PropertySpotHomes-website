import * as React from 'react';
import { cn } from './Button';

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(
  ({ className, active, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        className={cn(
          'inline-flex items-center justify-center rounded-full border px-4 py-2 text-xs font-medium transition-all duration-150',
          active
            ? 'border-brand-orange bg-brand-orange/10 text-brand-orange shadow-sm font-semibold'
            : 'border-border bg-white text-body hover:border-gray-300 hover:text-ink',
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);
Chip.displayName = 'Chip';

export { Chip };

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-full font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/40 disabled:pointer-events-none disabled:opacity-50 active:brightness-95',
  {
    variants: {
      variant: {
        primary:
          'bg-brand-orange text-white hover:bg-[#CF5033] shadow-brand shadow-md',
        secondary:
          'border-2 border-brand-orange text-brand-orange bg-transparent hover:bg-brand-orange/5',
        gradient:
          'bg-gradient-brand-h text-white hover:opacity-95 shadow-lg shadow-brand-purple/20',
        ghost:
          'bg-transparent text-body hover:bg-black/5 hover:text-ink',
        outline:
          'border border-border bg-white text-ink hover:bg-surface hover:border-gray-300',
        icon:
          'p-2 rounded-full text-body hover:bg-black/5 hover:text-ink',
      },
      size: {
        sm: 'h-9 px-4 text-xs',
        md: 'h-11 px-6 text-sm',
        lg: 'min-h-[52px] py-3 px-8 text-base font-bold',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, isLoading, children, disabled, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? (
          <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : null}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants, cn };

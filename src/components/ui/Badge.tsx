import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './Button';

const badgeVariants = cva(
  'inline-flex items-center rounded-sm px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider transition-colors',
  {
    variants: {
      variant: {
        available: 'bg-success-light text-emerald-800',
        published: 'bg-success-light text-emerald-800',
        sold: 'bg-error-light text-red-800',
        rented: 'bg-blue-100 text-blue-800',
        draft: 'bg-warning-light text-amber-800',
        unpublished: 'bg-gray-100 text-gray-700',
        featured: 'bg-gradient-brand text-white shadow-sm',
        outline: 'border border-border text-body bg-white',
      },
    },
    defaultVariants: {
      variant: 'available',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };

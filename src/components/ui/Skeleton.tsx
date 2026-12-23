import * as React from 'react';
import { cn } from './Button';

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-shimmer rounded-md bg-gray-200', className)}
      {...props}
    />
  );
}

export { Skeleton };

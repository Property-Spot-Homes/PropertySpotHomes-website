'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, RefreshCcw, Home } from 'lucide-react';
import { Button, buttonVariants, cn } from '@/components/ui/Button';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center bg-surface px-4 text-center">
      <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-6">
        <AlertTriangle className="w-12 h-12 text-red-600" />
      </div>
      
      <h1 className="text-3xl sm:text-4xl font-extrabold font-heading text-ink mb-4">
        Something went wrong!
      </h1>
      
      <p className="text-body max-w-md mx-auto mb-10 text-lg">
        We encountered an unexpected error while trying to load this page. Please try again.
      </p>
      
      <div className="flex flex-col sm:flex-row gap-4">
        <Button onClick={() => reset()} variant="primary" size="lg" className="w-full sm:w-auto bg-red-600 hover:bg-red-700">
          <RefreshCcw className="w-4 h-4 mr-2" />
          Try Again
        </Button>
        <Link href="/" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full sm:w-auto')}>
          <Home className="w-4 h-4 mr-2" />
          Back to Home
        </Link>
      </div>
    </div>
  );
}

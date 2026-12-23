import React from 'react';
import Link from 'next/link';
import { Home, Search } from 'lucide-react';
import { buttonVariants, cn } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center bg-surface px-4 text-center">
      <div className="w-24 h-24 bg-brand-orange/10 rounded-full flex items-center justify-center mb-6">
        <Search className="w-12 h-12 text-brand-orange" />
      </div>
      
      <h1 className="text-4xl sm:text-6xl font-extrabold font-heading text-ink mb-4">404</h1>
      <h2 className="text-2xl sm:text-3xl font-bold text-ink mb-6">Page Not Found</h2>
      
      <p className="text-body max-w-md mx-auto mb-10 text-lg">
        The property or page you are looking for doesn&apos;t exist, has been sold, or moved to a new address.
      </p>
      
      <div className="flex flex-col sm:flex-row gap-4">
        <Link href="/" className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full sm:w-auto')}>
          <Home className="w-4 h-4 mr-2" />
          Back to Home
        </Link>
        <Link href="/buy" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full sm:w-auto')}>
          Browse Properties
        </Link>
      </div>
    </div>
  );
}

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, Home, Search, ArrowRight } from 'lucide-react';
import { buttonVariants, cn } from '@/components/ui/Button';

export default function ThankYouPage() {
  return (
    <div className="min-h-[80vh] bg-surface flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 sm:p-12 text-center shadow-xl border border-border">
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="w-10 h-10 text-emerald-600" />
        </div>
        
        <h1 className="text-3xl font-extrabold font-heading text-ink mb-4">
          Thank You!
        </h1>
        <p className="text-body text-base leading-relaxed mb-8">
          Your request has been successfully received. One of our real estate experts will review your details and contact you shortly.
        </p>

        <div className="space-y-4">
          <Link href="/buy" className={cn(buttonVariants({ variant: 'primary' }), 'w-full justify-center py-4')}>
            <Search className="w-5 h-5 mr-2" />
            Continue Browsing Properties
          </Link>
          
          <Link href="/" className={cn(buttonVariants({ variant: 'outline' }), 'w-full justify-center py-4')}>
            <Home className="w-5 h-5 mr-2" />
            Back to Home
          </Link>
        </div>
      </div>
      
      <div className="mt-8 text-center text-sm text-muted max-w-md">
        Need immediate assistance? Call us directly at <br/>
        <a href="tel:+917219765947" className="font-bold text-brand-orange hover:underline">+91 7219765947</a>
      </div>
    </div>
  );
}

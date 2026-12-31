'use client';

import { useState, useTransition } from 'react';
import { Heart } from 'lucide-react';
import { toggleSaveProperty } from '@/lib/api/saved-properties';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/components/ui/Button';
import { useRouter } from 'next/navigation';

interface SavePropertyButtonProps {
  propertyId: string;
  initialSaved?: boolean;
}

export function SavePropertyButton({ propertyId, initialSaved = false }: SavePropertyButtonProps) {
  const [isSaved, setIsSaved] = useState(initialSaved);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const handleToggle = () => {
    startTransition(async () => {
      // Optimistic update
      const prevState = isSaved;
      setIsSaved(!prevState);

      const result = await toggleSaveProperty(propertyId);

      if (!result.success) {
        setIsSaved(prevState); // revert on error
        if (result.error?.includes('sign in')) {
          toast({
            title: 'Login Required',
            description: 'Please sign in to save properties to your shortlist.',
            type: 'error',
          });
          const params = new URLSearchParams(window.location.search);
          params.set('auth', 'login');
          router.push(`${window.location.pathname}?${params.toString()}`, { scroll: false });
        } else {
          toast({
            title: 'Error',
            description: result.error || 'Could not save property.',
            type: 'error',
          });
        }
      } else {
        toast({
          title: result.saved ? 'Property Saved!' : 'Removed',
          description: result.saved
            ? 'Added to your saved list. View it in your Profile.'
            : 'Property removed from your saved list.',
          type: result.saved ? 'success' : 'info',
        });
      }
    });
  };

  return (
    <button
      onClick={handleToggle}
      disabled={isPending}
      aria-label={isSaved ? 'Remove from saved' : 'Save property'}
      title={isSaved ? 'Remove from saved' : 'Save to shortlist'}
      className={cn(
        'flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold transition-all',
        isSaved
          ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'
          : 'bg-white border-border text-body hover:border-rose-300 hover:text-rose-500',
        isPending && 'opacity-60 cursor-not-allowed'
      )}
    >
      <Heart
        className={cn(
          'w-4 h-4 transition-colors',
          isSaved ? 'fill-rose-500 text-rose-500' : 'text-gray-400'
        )}
      />
      {isSaved ? 'Saved' : 'Save'}
    </button>
  );
}
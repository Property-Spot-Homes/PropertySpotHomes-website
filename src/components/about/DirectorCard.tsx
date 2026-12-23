import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Card } from '@/components/ui/Card';
import { cn } from '@/components/ui/Button';
import {
  getDirectorInitials,
  type DirectorProfile,
} from '@/lib/data/directors';

interface DirectorPortraitProps {
  name: string;
  photo: string | null;
  sizes: string;
  priority?: boolean;
  className?: string;
  imageClassName?: string;
  circleClassName?: string;
  initialsClassName?: string;
}

export function DirectorPortrait({
  name,
  photo,
  sizes,
  priority = false,
  className,
  imageClassName,
  circleClassName = 'w-24 h-24',
  initialsClassName = 'text-3xl',
}: DirectorPortraitProps) {
  return (
    <div
      className={cn(
        'relative aspect-[4/5] w-full overflow-hidden bg-gradient-to-br from-brand-orange/15 via-[#FDF2EE] to-surface',
        className
      )}
    >
      {photo ? (
        <Image
          src={photo}
          alt={name}
          fill
          sizes={sizes}
          priority={priority}
          className={cn('object-cover object-top', imageClassName)}
        />
      ) : (
        <div
          aria-hidden="true"
          className="w-full h-full flex items-center justify-center"
        >
          <div
            className={cn(
              'rounded-full bg-white border-2 border-brand-orange/30 shadow-sm flex items-center justify-center',
              circleClassName
            )}
          >
            <span
              className={cn(
                'font-extrabold font-heading tracking-wider text-[#B83D1F]',
                initialsClassName
              )}
            >
              {getDirectorInitials(name)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export function DirectorCard({ director }: { director: DirectorProfile }) {
  return (
    <Link
      href={`/about/directors/${director.slug}`}
      aria-label={`View profile of ${director.name}`}
      className="group block h-full rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2"
    >
      <Card
        hoverEffect={true}
        className="h-full rounded-2xl border-border bg-white shadow-sm group-hover:border-brand-orange/60 group-hover:shadow-md flex flex-col"
      >
        <DirectorPortrait
          name={director.name}
          photo={director.photo}
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
          imageClassName="group-hover:scale-105 transition-transform duration-500 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <div className="p-6 text-center flex-1 flex flex-col justify-center">
          <h3 className="text-xl font-bold text-ink group-hover:text-[#B83D1F] transition-colors">
            {director.name}
          </h3>
          <p className="text-[#B83D1F] font-medium text-sm mt-2">
            {director.designation}
          </p>
        </div>
      </Card>
    </Link>
  );
}

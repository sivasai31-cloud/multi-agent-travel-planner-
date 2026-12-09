import { ArrowRight, Compass } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import type { TripRequest } from '../../shared/types';

export interface CuratedDestination {
  id: string;
  name: string;
  country: string;
  region: 'india' | 'international';
  season: string;
  description: string;
  suggestedBudget: number;
  style: TripRequest['travelStyle'];
  accommodationType: TripRequest['accommodationType'];
  preferredActivities: string[];
  image: string;
  imageAlt: string;
  layout?: 'featured' | 'standard' | 'wide';
}

interface DestinationCardProps {
  destination: CuratedDestination;
  layout?: 'featured' | 'standard' | 'wide';
  index: number;
  onExplore: (destination: CuratedDestination) => void;
}

export function DestinationCard({
  destination,
  layout,
  index,
  onExplore,
}: DestinationCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const resolvedLayout = layout ?? destination.layout ?? 'standard';
  const isWide = resolvedLayout === 'wide';
  const isFeatured = resolvedLayout === 'featured';

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.6,
        delay: Math.min(index * 0.06, 0.28),
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`group relative h-full overflow-hidden rounded-[22px] border border-[#101C2C]/10 bg-white shadow-[0_14px_40px_rgba(16,28,44,0.07)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_54px_rgba(16,28,44,0.13)] dark:border-white/12 dark:bg-[#101C2C] dark:shadow-[0_16px_44px_rgba(0,0,0,0.35)] ${
        isWide ? 'grid lg:grid-cols-12' : 'flex flex-col justify-between'
      }`}
    >
      {/* Image Canvas */}
      <div
        className={`relative overflow-hidden bg-[#101C2C] ${
          isWide
            ? 'aspect-[16/10] lg:col-span-7 lg:aspect-auto lg:min-h-[340px]'
            : isFeatured
              ? 'aspect-[16/10] lg:aspect-auto lg:h-[360px]'
              : 'aspect-[4/3] lg:aspect-auto lg:h-[260px]'
        }`}
      >
        {imageFailed ? (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[#101C2C] p-6 text-center text-white">
            <Compass className="mb-2 h-8 w-8 text-[#42D6C3]" />
            <span className="font-display text-lg font-semibold">
              {destination.name}, {destination.country}
            </span>
          </div>
        ) : (
          <img
            src={destination.image}
            alt={destination.imageAlt}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        )}

        {/* Editorial Scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101C2C]/85 via-[#101C2C]/15 to-transparent"
        />

        {/* Glass Season Tag */}
        <div className="glass-navy absolute left-4 top-4 rounded-[12px] px-3 py-1.5 text-[11px] font-medium tracking-wide text-white">
          <span className="text-[#42D6C3]">Best Season · </span>
          <span>{destination.season}</span>
        </div>

        {/* Title Overlay on Featured / Standard Images */}
        {!isWide && (
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#42D6C3]">
              {destination.country}
            </div>
            <h3 className="mt-1 font-display text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
              {destination.name}
            </h3>
          </div>
        )}
      </div>

      {/* Editorial Body & CTA */}
      <div
        className={`flex flex-1 flex-col justify-between p-6 ${
          isWide ? 'lg:col-span-5 lg:p-8' : ''
        }`}
      >
        <div>
          {isWide && (
            <div className="mb-3">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#4E5B66] dark:text-[#42D6C3]">
                {destination.country}
              </div>
              <h3 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#101C2C] dark:text-white">
                {destination.name}
              </h3>
            </div>
          )}

          <p className="text-[15px] leading-relaxed text-[#4E5B66] dark:text-white/75">
            {destination.description}
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#101C2C]/10 pt-4 dark:border-white/10">
          <span className="font-mono text-[11px] font-medium text-[#84919C] tabular-nums whitespace-nowrap dark:text-white/60">
            From ${destination.suggestedBudget.toLocaleString()} · {destination.style}
          </span>

          <button
            type="button"
            onClick={() => onExplore(destination)}
            className="group/btn inline-flex shrink-0 items-center gap-1.5 rounded-[12px] px-3 py-2 text-xs font-semibold text-[#101C2C] transition-colors hover:bg-[#42D6C3]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#42D6C3] whitespace-nowrap sm:text-sm dark:text-[#42D6C3] dark:hover:bg-[#42D6C3]/15"
          >
            <span>Explore destination</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-1" />
          </button>
        </div>
      </div>
    </motion.article>
  );
}

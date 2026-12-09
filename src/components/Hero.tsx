import { ArrowRight, ChevronDown } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import { GlassPanel } from './GlassPanel';

interface HeroProps {
  onPlanJourney: () => void;
  onExploreDestinations: () => void;
}

export function Hero({ onPlanJourney, onExploreDestinations }: HeroProps) {
  const containerRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const parallaxY = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? ['0%', '0%'] : ['0%', '14%']
  );

  return (
    <section
      id="hero"
      ref={containerRef}
      className="relative flex min-h-[92vh] w-full items-center overflow-hidden bg-[#101C2C] text-white lg:min-h-screen"
    >
      {/* Full-Screen Cinematic Aerial Coastal Photography with 1.05 -> 1.0 Scale + Subtle Parallax */}
      <motion.div
        style={{ y: parallaxY }}
        initial={prefersReducedMotion ? false : { scale: 1.05 }}
        animate={{ scale: 1 }}
        transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-0"
      >
        <img
          src="/src/assets/images/hero_aerial_coast_1796794693517.jpg"
          alt="Aerial coastal horizon with turquoise ocean coves, dramatic mountain cliffs, terracotta architecture, and golden sunlight"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center"
        />
      </motion.div>

      {/* Midnight Navy Editorial Gradient Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#101C2C]/70 via-[#101C2C]/45 to-[#101C2C]/90"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#101C2C]/80 via-[#101C2C]/35 to-transparent"
      />

      {/* Foreground Content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-24 pt-32 sm:px-6 lg:px-8 lg:pt-36">
        <div className="max-w-3xl">
          {/* Floating Glass Panel with Blur-to-Clear Transition */}
          <motion.div
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, y: 12, filter: 'blur(10px)' }
            }
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.75, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="mb-8 inline-block"
          >
            <GlassPanel
              variant="navy"
              className="inline-flex items-center gap-3 px-4 py-2.5"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[#42D6C3]"
              />
              <span className="text-xs font-medium tracking-wide text-white/95 sm:text-sm">
                Powered by 5 collaborative AI agents
              </span>
            </GlassPanel>
          </motion.div>

          {/* Headline: 72-88px desktop Manrope */}
          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="font-display font-semibold tracking-[-0.03em] text-white"
            style={{
              fontSize: 'clamp(2.85rem, 5.5vw, 5.15rem)',
              lineHeight: 1.03,
            }}
          >
            Your Journey.
            <br />
            <span className="text-[#42D6C3]">Perfectly Planned.</span>
          </motion.h1>

          {/* Supporting Text */}
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="mt-7 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg"
          >
            Five intelligent agents. One seamless journey. Discover destinations, optimize your budget and experience travel planned around you.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.52, ease: [0.22, 1, 0.36, 1] }}
            className="mt-10 flex flex-wrap items-center gap-4"
          >
            <button
              type="button"
              onClick={onPlanJourney}
              className="group inline-flex items-center gap-2.5 rounded-[16px] bg-[#42D6C3] px-7 py-4 text-sm font-semibold text-[#101C2C] shadow-[0_14px_34px_rgba(66,214,195,0.28)] transition-all hover:brightness-105 whitespace-nowrap sm:text-base"
            >
              <span>Plan Your Journey</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>

            <button
              type="button"
              onClick={onExploreDestinations}
              className="glass-navy inline-flex items-center rounded-[16px] px-6 py-4 text-sm font-medium text-white transition-colors hover:border-[#42D6C3]/60 hover:text-[#42D6C3] whitespace-nowrap sm:text-base"
            >
              Explore Destinations
            </button>
          </motion.div>
        </div>
      </div>

      {/* Subtle Scroll Indicator */}
      <motion.button
        type="button"
        onClick={onExploreDestinations}
        aria-label="Scroll to Destination Discovery"
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.9 }}
        className="absolute bottom-7 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.22em] text-white/75 transition-colors hover:text-[#42D6C3]"
      >
        <span>Scroll</span>
        <motion.span
          animate={prefersReducedMotion ? undefined : { y: [0, 5, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChevronDown className="h-4 w-4 text-[#42D6C3]" />
        </motion.span>
      </motion.button>
    </section>
  );
}

import { Menu, Moon, Sun, User, X } from 'lucide-react';
import { AnimatePresence, motion, useScroll } from 'motion/react';
import { useEffect, useState } from 'react';
import type { TravelerProfile } from './SignInModal';

export type ActiveView = 'discover' | 'results' | 'manage';

interface NavbarProps {
  activeView: ActiveView;
  savedTripsCount: number;
  profile: TravelerProfile | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigateHomeSection: (sectionId: string) => void;
  onOpenMyTrips: () => void;
  onOpenSignIn: () => void;
  onStartPlanning: () => void;
}

export function Navbar({
  activeView,
  savedTripsCount,
  profile,
  theme,
  onToggleTheme,
  onNavigateHomeSection,
  onOpenMyTrips,
  onOpenSignIn,
  onStartPlanning,
}: NavbarProps) {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = scrollY.on('change', (latest) => {
      setScrolled(latest > 36);
    });
    return () => unsubscribe();
  }, [scrollY]);

  const useFrostedSurface = scrolled || activeView !== 'discover';

  const handleSectionClick = (sectionId: string) => {
    setMobileOpen(false);
    onNavigateHomeSection(sectionId);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-4 pt-3 sm:px-6 lg:px-8">
      <div
        className={`mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 rounded-[18px] px-3 transition-all duration-300 sm:gap-4 sm:px-6 ${
          useFrostedSurface
            ? 'glass-navy text-white'
            : 'border border-white/15 bg-[#101C2C]/25 text-white backdrop-blur-[8px]'
        }`}
      >
        {/* Brand Mark */}
        <button
          type="button"
          onClick={() => handleSectionClick('hero')}
          className="group flex min-w-0 items-center gap-2.5 text-left focus-visible:outline-none sm:gap-3"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-[#42D6C3]/40 bg-[#101C2C]/90">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M12 3L19.5 19.5L12 15.8L4.5 19.5L12 3Z"
                stroke="#42D6C3"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="11.5" r="1.5" fill="#FFFFFF" />
            </svg>
          </span>
          <span className="font-display text-base font-semibold tracking-tight text-white sm:text-lg whitespace-nowrap">
            IntelliTrip <span className="text-[#42D6C3]">AI</span>
          </span>
        </button>

        {/* Desktop Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 lg:flex"
        >
          <button
            type="button"
            onClick={() => handleSectionClick('hero')}
            className="text-sm font-medium text-white/90 transition-colors hover:text-[#42D6C3] whitespace-nowrap"
          >
            Discover
          </button>
          <button
            type="button"
            onClick={() => handleSectionClick('destinations')}
            className="text-sm font-medium text-white/80 transition-colors hover:text-[#42D6C3] whitespace-nowrap"
          >
            Destinations
          </button>
          <button
            type="button"
            onClick={() => handleSectionClick('how-it-works')}
            className="text-sm font-medium text-white/80 transition-colors hover:text-[#42D6C3] whitespace-nowrap"
          >
            How it works
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenMyTrips();
            }}
            className={`inline-flex items-center gap-2 text-sm font-medium transition-colors whitespace-nowrap ${
              activeView !== 'discover'
                ? 'text-[#42D6C3]'
                : 'text-white/80 hover:text-[#42D6C3]'
            }`}
          >
            <span>My Trips</span>
            {savedTripsCount > 0 && (
              <span className="rounded-md border border-[#42D6C3]/35 bg-[#42D6C3]/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#42D6C3] tabular-nums">
                {savedTripsCount}
              </span>
            )}
          </button>
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={onToggleTheme}
            data-testid="theme-toggle"
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            title={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] border border-white/20 text-white/90 transition-colors hover:border-[#42D6C3]/60 hover:text-[#42D6C3]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[#42D6C3]" />
            ) : (
              <Moon className="h-4 w-4 text-[#42D6C3]" />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenSignIn}
            className="inline-flex h-10 items-center gap-2 rounded-[14px] border border-white/20 px-4 text-sm font-medium text-white/90 transition-colors hover:border-[#42D6C3]/60 hover:text-[#42D6C3] whitespace-nowrap"
          >
            <User className="h-3.5 w-3.5 text-[#42D6C3]" />
            <span>{profile ? profile.name.split(' ')[0] : 'Sign In'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onStartPlanning();
            }}
            className="inline-flex h-10 items-center rounded-[14px] bg-[#42D6C3] px-5 text-sm font-semibold text-[#101C2C] transition-all hover:brightness-105 whitespace-nowrap"
          >
            Start Planning
          </button>
        </div>

        {/* Mobile Actions + Menu Toggle */}
        <div className="flex shrink-0 items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-white/20 text-white"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[#42D6C3]" />
            ) : (
              <Moon className="h-4 w-4 text-[#42D6C3]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onStartPlanning();
            }}
            className="hidden h-11 items-center rounded-[14px] bg-[#42D6C3] px-4 text-xs font-semibold text-[#101C2C] whitespace-nowrap sm:inline-flex"
          >
            Start Planning
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={
              mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            aria-expanded={mobileOpen}
            className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-white/20 text-white"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="glass-navy mx-auto mt-2 max-w-7xl rounded-[18px] p-4 text-white lg:hidden"
          >
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => handleSectionClick('hero')}
                className="flex min-h-[44px] items-center rounded-[12px] px-3 text-left text-sm font-medium text-white hover:bg-white/10"
              >
                Discover
              </button>
              <button
                type="button"
                onClick={() => handleSectionClick('destinations')}
                className="flex min-h-[44px] items-center rounded-[12px] px-3 text-left text-sm font-medium text-white hover:bg-white/10"
              >
                Destinations
              </button>
              <button
                type="button"
                onClick={() => handleSectionClick('how-it-works')}
                className="flex min-h-[44px] items-center rounded-[12px] px-3 text-left text-sm font-medium text-white hover:bg-white/10"
              >
                How it works
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenMyTrips();
                }}
                className="flex min-h-[44px] items-center justify-between rounded-[12px] px-3 text-left text-sm font-medium text-[#42D6C3] hover:bg-white/10"
              >
                <span>My Trips</span>
                {savedTripsCount > 0 && (
                  <span className="font-mono text-xs tabular-nums">
                    {savedTripsCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSignIn();
                }}
                className="flex min-h-[44px] items-center gap-2 rounded-[12px] px-3 text-left text-sm font-medium text-white/85 hover:bg-white/10"
              >
                <User className="h-4 w-4 text-[#42D6C3]" />
                <span>{profile ? `Signed in: ${profile.name}` : 'Sign In'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onStartPlanning();
                }}
                className="mt-2 flex min-h-[44px] items-center justify-center rounded-[14px] bg-[#42D6C3] px-4 text-sm font-semibold text-[#101C2C] sm:hidden"
              >
                Start Planning
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

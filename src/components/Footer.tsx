import { Globe, Mail, Share2 } from 'lucide-react';

interface FooterProps {
  onNavigateSection: (sectionId: string) => void;
  onOpenMyTrips: () => void;
}

export function Footer({ onNavigateSection, onOpenMyTrips }: FooterProps) {
  return (
    <footer className="border-t border-white/10 bg-[#101C2C] py-16 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-[12px] border border-[#42D6C3]/40 bg-white/5">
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
              <span className="font-display text-lg font-semibold tracking-tight text-white">
                IntelliTrip <span className="text-[#42D6C3]">AI</span>
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">
              An intelligent multi-agent travel atelier where five specialized agents collaborate to curate destinations, enforce your budget ceiling, and compose effortless day-by-day journeys.
            </p>
          </div>

          {/* Explore Links */}
          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#42D6C3]">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('hero')}
                  className="transition-colors hover:text-[#42D6C3]"
                >
                  Discover
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('destinations')}
                  className="transition-colors hover:text-[#42D6C3]"
                >
                  Destinations
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('how-it-works')}
                  className="transition-colors hover:text-[#42D6C3]"
                >
                  How it works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenMyTrips}
                  className="transition-colors hover:text-[#42D6C3]"
                >
                  My Trips
                </button>
              </li>
            </ul>
          </div>

          {/* Features */}
          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#42D6C3]">
              Capabilities
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('planner')}
                  className="transition-colors hover:text-[#42D6C3]"
                >
                  Interactive Trip Studio
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('agent-activity')}
                  className="transition-colors hover:text-[#42D6C3]"
                >
                  5-Agent Telemetry
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenMyTrips}
                  className="transition-colors hover:text-[#42D6C3]"
                >
                  Google Maps &amp; ICS Sync
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenMyTrips}
                  className="transition-colors hover:text-[#42D6C3]"
                >
                  PDF Dossier Export
                </button>
              </li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#42D6C3]">
              Contact
            </h3>
            <div className="mt-4 space-y-3 text-sm text-white/75">
              <a
                href="mailto:concierge@intellitrip.ai"
                className="inline-flex items-center gap-2 transition-colors hover:text-[#42D6C3]"
              >
                <Mail className="h-4 w-4 text-[#42D6C3]" />
                <span>Concierge</span>
              </a>
              <div className="flex items-center gap-2.5 pt-1">
                <a
                  href="#hero"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection('hero');
                  }}
                  aria-label="IntelliTrip Global"
                  className="flex h-9 w-9 items-center justify-center rounded-[12px] border border-white/15 text-white/75 transition-colors hover:border-[#42D6C3] hover:text-[#42D6C3]"
                >
                  <Globe className="h-4 w-4" />
                </a>
                <a
                  href="#destinations"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection('destinations');
                  }}
                  aria-label="Share IntelliTrip Destinations"
                  className="flex h-9 w-9 items-center justify-center rounded-[12px] border border-white/15 text-white/75 transition-colors hover:border-[#42D6C3] hover:text-[#42D6C3]"
                >
                  <Share2 className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/55">
          <span>
            © {new Date().getFullYear()} IntelliTrip AI. Intelligent Multi-Agent Travel Planner.
          </span>
          <span>Midnight Navy &amp; Electric Teal Design System</span>
        </div>
      </div>
    </footer>
  );
}

import { AnimatePresence, motion } from 'motion/react';
import { MapPin, User, X } from 'lucide-react';
import { useState } from 'react';

export interface TravelerProfile {
  name: string;
  homeCity: string;
}

interface SignInModalProps {
  isOpen: boolean;
  profile: TravelerProfile | null;
  onClose: () => void;
  onSaveProfile: (profile: TravelerProfile | null) => void;
}

export function SignInModal({
  isOpen,
  profile,
  onClose,
  onSaveProfile,
}: SignInModalProps) {
  const [name, setName] = useState(profile?.name ?? '');
  const [homeCity, setHomeCity] = useState(profile?.homeCity ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Please enter your traveler name (at least 2 characters).');
      return;
    }
    setError(null);
    onSaveProfile({
      name: name.trim(),
      homeCity: homeCity.trim(),
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A131F]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="signin-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[22px] border border-[#101C2C]/10 bg-white p-7 text-[#101C2C] shadow-[0_24px_60px_rgba(16,28,44,0.28)] dark:border-white/15 dark:bg-[#101C2C] dark:text-white"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#4E5B66] dark:text-[#42D6C3]">
                  Traveler Profile
                </p>
                <h2
                  id="signin-modal-title"
                  className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#101C2C] dark:text-white"
                >
                  {profile ? 'Traveler Preferences' : 'Sign In to IntelliTrip AI'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sign in dialog"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#101C2C]/10 text-[#101C2C] transition-colors hover:bg-[#F5F7F6] dark:border-white/15 dark:text-white dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-sm leading-relaxed text-[#4E5B66] dark:text-white/75">
              Save your traveler name and default departure city locally to personalize trip briefs and exported itineraries.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="traveler-name"
                  className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#101C2C] dark:text-white"
                >
                  <User className="h-3.5 w-3.5 text-[#4E5B66] dark:text-[#42D6C3]" />
                  <span>Full Name</span>
                </label>
                <input
                  id="traveler-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aarav Mehta"
                  className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-4 py-3 text-sm text-[#101C2C] placeholder:text-[#84919C] focus:border-[#101C2C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0A131F] dark:text-white dark:focus:border-[#42D6C3]"
                />
              </div>

              <div>
                <label
                  htmlFor="traveler-home-city"
                  className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#101C2C] dark:text-white"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#4E5B66] dark:text-[#42D6C3]" />
                  <span>Default Departure City (Optional)</span>
                </label>
                <input
                  id="traveler-home-city"
                  type="text"
                  value={homeCity}
                  onChange={(e) => setHomeCity(e.target.value)}
                  placeholder="e.g. Mumbai, India"
                  className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-4 py-3 text-sm text-[#101C2C] placeholder:text-[#84919C] focus:border-[#101C2C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0A131F] dark:text-white dark:focus:border-[#42D6C3]"
                />
              </div>

              {error && (
                <p className="text-xs font-medium text-[#101C2C] underline decoration-[#42D6C3] decoration-2 underline-offset-4 dark:text-white">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between gap-3 pt-2">
                {profile ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSaveProfile(null);
                      onClose();
                    }}
                    className="rounded-[14px] border border-[#101C2C]/15 px-4 py-3 text-xs font-semibold text-[#4E5B66] transition-colors hover:border-[#101C2C] hover:text-[#101C2C] dark:border-white/15 dark:text-white/75 dark:hover:border-[#42D6C3] dark:hover:text-[#42D6C3]"
                  >
                    Sign Out
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  className="rounded-[14px] bg-[#42D6C3] px-6 py-3 text-sm font-semibold text-[#101C2C] transition-transform hover:brightness-105 active:scale-[0.99]"
                >
                  {profile ? 'Update Profile' : 'Continue as Traveler'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

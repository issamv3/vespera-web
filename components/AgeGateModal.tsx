'use client';

import { useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ShieldCheck } from 'lucide-react';

export const AGE_VERIFIED_KEY = 'vespera_age_verified_v1';
const AGE_GATE_EVENT = 'vespera-age-gate-change';

function subscribeAgeGate(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(AGE_GATE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(AGE_GATE_EVENT, callback);
  };
}

function getIsAgeUnverified(): boolean {
  try {
    return localStorage.getItem(AGE_VERIFIED_KEY) !== '1';
  } catch {
    return true;
  }
}

export default function AgeGateModal() {
  const pathname = usePathname();
  const unverified = useSyncExternalStore(
    subscribeAgeGate,
    getIsAgeUnverified,
    () => false
  );

  const isPolicyRoute = pathname === '/terms' || pathname === '/privacy';
  const open = unverified && !isPolicyRoute;

  useEffect(() => {
    if (!open) {
      document.documentElement.classList.remove('age-gate-pending');
    } else {
      document.documentElement.classList.add('age-gate-pending');
    }
  }, [open]);

  const handleConfirm = () => {
    try {
      localStorage.setItem(AGE_VERIFIED_KEY, '1');
      document.cookie = 'vespera_age_ok=1; path=/; max-age=31536000; SameSite=Lax';
    } catch {
      // Ignore storage errors
    }
    document.documentElement.classList.remove('age-gate-pending');
    window.dispatchEvent(new Event(AGE_GATE_EVENT));
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="age-gate-title"
          aria-describedby="age-gate-description"
          data-testid="age-gate-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#09090b]/92 p-4 backdrop-blur-xl"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="w-full max-w-md rounded-2xl border border-[#272730] bg-[#101014] p-6 sm:p-8 text-center text-[#f4f4f6] shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
          >
            <div className="mx-auto flex items-center justify-center">
              <img
                src="/illustrations/age-18.svg"
                alt="18+ Adult Content Verification"
                width={120}
                height={120}
                className="h-28 w-28 sm:h-32 sm:w-32 select-none"
              />
            </div>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#febc10]/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#fbbf24]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Age Verification Required</span>
            </div>

            <h1
              id="age-gate-title"
              className="mt-3 font-display text-2xl sm:text-[26px] font-bold tracking-tight text-white"
            >
              Adults Only (18+)
            </h1>

            <p
              id="age-gate-description"
              className="mt-2.5 text-sm leading-relaxed text-[#9ca3af]"
            >
              Vespera contains age-restricted adult videos and hentai animation. By entering this site, you confirm that you are at least 18 years old or the age of majority in your jurisdiction.
            </p>

            <button
              type="button"
              onClick={handleConfirm}
              data-testid="age-gate-confirm"
              className="group/enter mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#febc10] px-5 text-sm font-bold text-[#120d00] shadow-[0_8px_28px_rgba(254,188,16,0.28)] transition-all hover:brightness-105 active:brightness-115 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#febc10]"
            >
              <span>I am 18 or older — Enter</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover/enter:translate-x-0.5 group-active/enter:translate-x-1.5"
                aria-hidden="true"
              />
            </button>

            <div className="mt-4 flex items-center justify-center gap-4 text-xs text-[#9ca3af]">
              <a
                href="https://www.google.com"
                rel="noopener noreferrer"
                className="link-press-gold hover:underline underline-offset-4"
              >
                Leave Site
              </a>
              <span aria-hidden="true">·</span>
              <Link
                href="/terms"
                className="link-press-gold hover:underline underline-offset-4"
              >
                Terms &amp; Policies
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

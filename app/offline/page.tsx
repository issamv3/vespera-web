import type { Metadata } from 'next';
import TopAppBar from '@/components/TopAppBar';
import SiteFooter from '@/components/SiteFooter';
import OfflineView from '@/components/OfflineView';

export const metadata: Metadata = {
  title: 'Offline — Vespera',
  description: 'Internet connection lost. Reconnect to continue streaming on Vespera.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--md-surface)] text-[var(--md-on-surface)]">
      <TopAppBar />
      <main className="flex flex-1 items-center justify-center px-4">
        <OfflineView />
      </main>
      <SiteFooter />
    </div>
  );
}

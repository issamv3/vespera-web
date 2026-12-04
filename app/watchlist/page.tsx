import type { Metadata } from 'next';
import WatchlistClient from '@/components/WatchlistClient';

export const metadata: Metadata = {
  title: 'Watchlist & History — Vespera',
  description: 'Your locally saved watchlist and watch progress history on Vespera.',
  robots: {
    index: false,
    follow: true,
  },
};

interface WatchlistPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function WatchlistPage({ searchParams }: WatchlistPageProps) {
  const params = await searchParams;
  const initialTab = params.tab === 'history' ? 'history' : 'saved';
  return <WatchlistClient initialTab={initialTab} />;
}

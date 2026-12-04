import type { Metadata } from 'next';
import { getMainPage } from '@/lib/scraper';
import TrendingClient from '@/components/TrendingClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Trending & Top Rated Adult Videos — Vespera',
  description:
    'Explore Being Watched, Top Rated, and Most Viewed HD adult videos and hentai charts updated live on Vespera.',
  keywords: ['trending adult videos', 'top rated videos', 'most viewed hentai', 'vespera charts'],
  alternates: {
    canonical: '/trending',
  },
  openGraph: {
    title: 'Trending & Top Rated Adult Videos — Vespera',
    description:
      'Explore Being Watched, Top Rated, and Most Viewed HD adult videos and hentai charts updated live on Vespera.',
    url: '/trending',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Trending & Top Rated Adult Videos — Vespera',
    description:
      'Explore Being Watched, Top Rated, and Most Viewed HD adult videos and hentai charts updated live on Vespera.',
  },
};

export default async function TrendingPage() {
  let initialCatalog = null;
  let initialError: string | null = null;
  try {
    initialCatalog = await getMainPage(1, 1, true);
  } catch (err) {
    initialError = err instanceof Error ? err.message : 'Unable to load trending feed';
  }

  return <TrendingClient initialCatalog={initialCatalog} initialError={initialError} />;
}

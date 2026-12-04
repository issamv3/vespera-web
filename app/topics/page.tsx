import type { Metadata } from 'next';
import { getTopics } from '@/lib/scraper';
import TopicsDirectoryClient from '@/components/TopicsDirectoryClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Adult Categories & Hentai Genres Directory — Vespera',
  description:
    'Browse all indexed adult categories and hentai genres across BrazzPW and WatchHentai on Vespera.',
  keywords: ['adult categories', 'hentai genres', 'video tags', 'uncensored', '3d hentai', 'vespera'],
  alternates: {
    canonical: '/topics',
  },
  openGraph: {
    title: 'Adult Categories & Hentai Genres Directory — Vespera',
    description:
      'Browse all indexed adult categories and hentai genres across BrazzPW and WatchHentai on Vespera.',
    url: '/topics',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Adult Categories & Hentai Genres Directory — Vespera',
    description:
      'Browse all indexed adult categories and hentai genres across BrazzPW and WatchHentai on Vespera.',
  },
};

export default async function TopicsPage() {
  const [brazzRes, whRes] = await Promise.allSettled([
    getTopics('brazzpw'),
    getTopics('watchhentai'),
  ]);

  const brazzTopics = brazzRes.status === 'fulfilled' ? brazzRes.value : [];
  const watchHentaiTopics = whRes.status === 'fulfilled' ? whRes.value : [];

  return (
    <TopicsDirectoryClient
      brazzTopics={brazzTopics}
      watchHentaiTopics={watchHentaiTopics}
    />
  );
}

import type { Metadata } from 'next';
import { getTopics } from '@/lib/scraper';
import TopicsDirectoryClient from '@/components/TopicsDirectoryClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Topics Directory — Vespera',
  description: 'Browse all indexed categories and genres from BrazzPW and WatchHentai on Vespera.',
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

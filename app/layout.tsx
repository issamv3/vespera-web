import type { Metadata, Viewport } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import AgeGateModal from '@/components/AgeGateModal';
import MotionProvider from '@/components/MotionProvider';
import NetworkStatusOverlay from '@/components/NetworkStatusOverlay';
import TopProgressBar from '@/components/TopProgressBar';
import { buildWebsiteJsonLd, getSiteBaseUrl } from '@/lib/seo';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#09090b' },
    { media: '(prefers-color-scheme: light)', color: '#fafafa' },
  ],
  colorScheme: 'dark light',
};

export const metadata: Metadata = {
  metadataBase: new URL(getSiteBaseUrl()),
  applicationName: 'Vespera',
  title: {
    default: 'Vespera — Free HD Adult Videos & Hentai Streaming Catalog',
    template: '%s',
  },
  description:
    'Stream free HD adult videos, uncensored hentai series, and trending clips with an adaptive HLS and MP4 player, fast topic filtering, and zero-account privacy.',
  keywords: [
    'vespera',
    'free hd adult videos',
    'hentai streaming',
    'watch hentai online',
    'uncensored hentai',
    'hls video player',
    'adult streaming catalog',
    '3d hentai series',
  ],
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-video-preview': -1,
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: 'Vespera — Free HD Adult Videos & Hentai Streaming Catalog',
    description:
      'Stream free HD adult videos, uncensored hentai series, and trending clips with an adaptive HLS and MP4 player.',
    url: '/',
    siteName: 'Vespera',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Vespera — Free HD Adult Videos & Hentai Streaming Catalog',
    description:
      'Stream free HD adult videos, uncensored hentai series, and trending clips with an adaptive HLS and MP4 player.',
  },
  other: {
    rating: 'adult',
    RATING: 'RTA-5042-1996-1400-1577-RTA',
  },
};

const AGE_GATE_PREPAINT_SCRIPT = `(function(){try{var p=window.location.pathname;if(p!=='/terms'&&p!=='/privacy'&&localStorage.getItem('vespera_age_verified_v1')!=='1'){document.documentElement.classList.add('age-gate-pending');}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const websiteJsonLd = buildWebsiteJsonLd();

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`dark ${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: AGE_GATE_PREPAINT_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
      </head>
      <body
        className="min-h-screen bg-[var(--md-surface)] text-[var(--md-on-surface)] antialiased selection:bg-[var(--md-primary-container)] selection:text-[var(--md-on-primary-container)]"
        suppressHydrationWarning
      >
        <MotionProvider>
          <TopProgressBar />
          <AgeGateModal />
          <NetworkStatusOverlay />
          {children}
        </MotionProvider>
      </body>
    </html>
  );
}

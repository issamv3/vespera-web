import type { Metadata } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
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

export const metadata: Metadata = {
  title: 'Vespera — Material 3 Video Catalog & HLS Player',
  description:
    'Modern Material 3 streaming catalog and adaptive HLS media player powered by live video indexing.',
  openGraph: {
    title: 'Vespera — Material 3 Video Catalog & HLS Player',
    description:
      'Modern Material 3 streaming catalog and adaptive HLS media player powered by live video indexing.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Vespera — Material 3 Video Catalog & HLS Player',
    description:
      'Modern Material 3 streaming catalog and adaptive HLS media player powered by live video indexing.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`dark ${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="min-h-screen bg-[var(--md-surface)] text-[var(--md-on-surface)] antialiased selection:bg-[var(--md-primary-container)] selection:text-[var(--md-on-primary-container)]"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}

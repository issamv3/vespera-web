import { ImageResponse } from 'next/og';

export const alt = 'Vespera — Free HD Adult Video & Hentai Streaming Catalog';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          backgroundColor: '#09090b',
          color: '#f4f4f6',
          backgroundImage:
            'radial-gradient(circle at 82% 20%, rgba(254, 188, 16, 0.22), transparent 52%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              backgroundColor: '#16161b',
              border: '2px solid #febc10',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#febc10',
              fontSize: 32,
              fontWeight: 800,
            }}
          >
            V
          </div>
          <span style={{ fontSize: 32, fontWeight: 700, color: '#febc10' }}>Vespera</span>
          <span
            style={{
              marginLeft: 14,
              fontSize: 18,
              fontWeight: 700,
              color: '#120d00',
              backgroundColor: '#febc10',
              padding: '6px 14px',
              borderRadius: 999,
            }}
          >
            18+ HD CATALOG
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 940 }}>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.08, letterSpacing: '-0.03em' }}>
            Stream HD Adult Videos &amp; Uncensored Hentai Series
          </div>
          <div style={{ fontSize: 28, color: '#9ca3af', lineHeight: 1.35 }}>
            Multi-source streaming catalog, adaptive HLS &amp; MP4 player, instant episode switching, and zero-account privacy.
          </div>
        </div>

        <div style={{ display: 'flex', gap: 28, fontSize: 22, color: '#fbbf24', fontWeight: 600 }}>
          <span>Adaptive HD Player</span>
          <span>·</span>
          <span>BrazzPW Feed</span>
          <span>·</span>
          <span>WatchHentai Archive</span>
        </div>
      </div>
    ),
    { ...size }
  );
}

import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#09090b',
          borderRadius: 38,
          border: '4px solid rgba(254, 188, 16, 0.35)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: 999,
              backgroundColor: '#febc10',
              marginBottom: 8,
            }}
          />
          <div
            style={{
              fontSize: 88,
              fontWeight: 800,
              color: '#febc10',
              lineHeight: 0.9,
              letterSpacing: '-0.04em',
            }}
          >
            V
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}

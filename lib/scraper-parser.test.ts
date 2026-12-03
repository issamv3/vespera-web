import test from 'node:test';
import assert from 'node:assert/strict';
import {
  derivePreviewUrlFromPoster,
  extractM3u8Sources,
  extractM3u8Url,
  parseAjaxVars,
  parseCards,
  parseM3u8MasterVariants,
  parsePlayerSrc,
  parsePreviewSnippet,
  parseTopics,
  parseTotalPages,
  parseVideoDetail,
  rewriteM3u8Playlist,
} from './scraper-parser';
import {
  decodeWatchHentaiCipherUrl,
  extractWatchHentaiVideoUrls,
  parseWatchHentaiCards,
  parseWatchHentaiDetail,
  parseWatchHentaiMetaUrl,
  parseWatchHentaiNonce,
  parseWatchHentaiSearchJson,
  parseWatchHentaiTotalPages,
} from './watchhentai-parser';
import {
  detectSourceFromUrl,
  fixUrl,
  isAllowedBrazzUrl,
  isAllowedSourceUrl,
  isAllowedWatchHentaiUrl,
  isSafeExternalUrl,
  normalizeVideoKey,
} from './url-safety';

test('fixUrl normalizes relative, protocol-relative, and absolute URLs', () => {
  assert.equal(fixUrl('/video/123/'), 'https://brazzpw.xyz/video/123/');
  assert.equal(fixUrl('//cdn.example.com/a.jpg'), 'https://cdn.example.com/a.jpg');
  assert.equal(fixUrl('videos/page/2/'), 'https://brazzpw.xyz/videos/page/2/');
  assert.equal(fixUrl('javascript:alert(1)'), null);
  assert.equal(fixUrl(''), null);
});

test('SSRF and multi-source guards block private hosts while permitting BrazzPW and WatchHentai', () => {
  assert.equal(isSafeExternalUrl('http://127.0.0.1:8080/a'), false);
  assert.equal(isSafeExternalUrl('http://localhost/secret'), false);
  assert.equal(isSafeExternalUrl('http://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafeExternalUrl('http://10.0.0.1/'), false);
  assert.equal(isSafeExternalUrl('file:///etc/passwd'), false);
  assert.equal(isAllowedBrazzUrl('https://brazzpw.xyz/player/?id=1'), true);
  assert.equal(isAllowedWatchHentaiUrl('https://watchhentai.net/series/sample/'), true);
  assert.equal(isAllowedSourceUrl('https://watchhentai.net/videos/ep-1/'), true);
  assert.equal(isAllowedSourceUrl('https://evil.example.com/player/?id=1'), false);
  assert.equal(detectSourceFromUrl('https://watchhentai.net/genre/3d/'), 'watchhentai');
  assert.equal(detectSourceFromUrl('https://brazzpw.xyz/videos/'), 'brazzpw');
  assert.equal(
    normalizeVideoKey('https://brazzpw.xyz/video/1/demo/?autoplay=1'),
    'https://brazzpw.xyz/video/1/demo'
  );
});

test('derivePreviewUrlFromPoster and parsePreviewSnippet extract real preview trailers', () => {
  const poster =
    'https://media-public-ht.project1content.com/m=eaAaGwFb/231/27f/7fd/a1c/4f7/4a3/715/d61/e94/157/7e/poster/poster_01.jpg';
  assert.equal(
    derivePreviewUrlFromPoster(poster),
    'https://prog-public-ht.project1content.com/231/27f/7fd/a1c/4f7/4a3/715/d61/e94/157/7e/mediabook/mediabook_320p.mp4'
  );
  assert.equal(derivePreviewUrlFromPoster('https://example.com/thumb.jpg'), null);

  const snippet =
    '<video width="100%" autoplay loop muted><source src="https://prog-public-ht.project1content.com/abc/mediabook/mediabook_320p.mp4" type="video/mp4"></video>';
  assert.equal(
    parsePreviewSnippet(snippet),
    'https://prog-public-ht.project1content.com/abc/mediabook/mediabook_320p.mp4'
  );
  assert.equal(parsePreviewSnippet('<img src="/previews/demo.gif" />'), 'https://brazzpw.xyz/previews/demo.gif');
});

test('parseCards extracts cards with source, postId, previewUrl, dates, views, ratings, and posters', () => {
  const html = `
    <div class="videos-list">
      <article class="loop-video" data-post-id="9868001">
        <a href="/video/101/sample-clip/" title="Fallback Title">
          <div class="post-thumbnail">
            <img data-src="https://media-public-ht.project1content.com/m=eaAaGwFb/11/22/33/poster/poster_01.jpg" alt="Alt Title" />
            <span class="views"> 48K</span>
            <span class="duration">29:52</span>
          </div>
          <div class="rating-bar"><span>96%</span></div>
          <header class="entry-header">
            <span>Dec 01: Clean Extracted Title</span>
          </header>
        </a>
      </article>
      <article class="loop-video" data-post-id="102" data-gif="/media/anim.gif">
        <a href="//brazzpw.xyz/video/102/second-clip/">
          <img src="/thumb2.jpg" alt="Second Clip" />
        </a>
      </article>
    </div>
  `;
  const cards = parseCards(html);
  assert.equal(cards.length, 2);
  assert.deepEqual(cards[0], {
    title: 'Clean Extracted Title',
    url: 'https://brazzpw.xyz/video/101/sample-clip/',
    posterUrl: 'https://media-public-ht.project1content.com/m=eaAaGwFb/11/22/33/poster/poster_01.jpg',
    type: 'NSFW',
    source: 'brazzpw',
    sourceName: 'BrazzPW',
    postId: '9868001',
    previewUrl: 'https://prog-public-ht.project1content.com/11/22/33/mediabook/mediabook_320p.mp4',
    previewThumbs: undefined,
    durationLabel: '29:52',
    viewsLabel: '48K',
    ratingLabel: '96%',
    dateLabel: 'Dec 01',
  });
  assert.equal(cards[1].previewUrl, 'https://brazzpw.xyz/media/anim.gif');
  assert.equal(cards[1].postId, '102');
});

test('parseTotalPages, parseTopics, and parseAjaxVars extract pagination, topics, and AJAX config', () => {
  const html = `
    <div class="pagination">
      <a href="/videos/">1</a>
      <a href="/videos/page/2/">2</a>
      <a href="/videos/page/163/">Last</a>
    </div>
    <a href="/videos/tags/12/lesbian/">Lesbian</a>
    <a href="/videos/tags/44/milf/">MILF</a>
    <a href="/videos/tags/44/milf/page/2/">2</a>
    <script>var wpst_ajax_var = {"url":"\\/theme-ajax.php","nonce":"abc123"};</script>
  `;
  assert.equal(parseTotalPages(html, 1), 163);
  assert.deepEqual(parseTopics(html), [
    { name: 'Lesbian', url: 'https://brazzpw.xyz/videos/tags/12/lesbian/' },
    { name: 'MILF', url: 'https://brazzpw.xyz/videos/tags/44/milf/' },
  ]);
  assert.deepEqual(parseAjaxVars(html), {
    url: 'https://brazzpw.xyz/theme-ajax.php',
    nonce: 'abc123',
  });
});

test('parseVideoDetail parses metadata, tags, actors, recommendations, and iframe', () => {
  const html = `
    <html>
      <head>
        <meta itemprop="thumbnailUrl" content="/thumbs/main.jpg" />
        <meta itemprop="uploadDate" content="2025-05-01" />
        <meta itemprop="duration" content="PT24M10S" />
      </head>
      <body>
        <h1 class="entry-title">Midnight Horizon</h1>
        <div class="video-description"><p>Feature presentation summary.</p></div>
        <div class="tags-list"><a>Action</a><a>Drama</a><a>Action</a></div>
        <div class="percentage">94.5%</div>
        <div id="video-actors"><a>Alex Rivera</a><a>Samira Khan</a></div>
        <iframe name="player" src="/player/?id=999"></iframe>
        <div class="under-video-block">
          <article class="loop-video">
            <a href="/video/200/related/">
              <img src="/rel.jpg" alt="Related Video" />
            </a>
          </article>
        </div>
      </body>
    </html>
  `;
  const detail = parseVideoDetail(html, 'https://brazzpw.xyz/video/55/midnight-horizon/');
  assert.ok(detail);
  assert.equal(detail.title, 'Midnight Horizon');
  assert.equal(detail.source, 'brazzpw');
  assert.equal(detail.posterUrl, 'https://brazzpw.xyz/thumbs/main.jpg');
  assert.equal(detail.year, 2025);
  assert.equal(detail.duration, 24);
  assert.equal(detail.score, 94.5);
  assert.deepEqual(detail.tags, ['Action', 'Drama']);
  assert.deepEqual(detail.actors, ['Alex Rivera', 'Samira Khan']);
  assert.equal(detail.data, 'https://brazzpw.xyz/player/?id=999');
  assert.equal(detail.recommendations.length, 1);
});

test('extractM3u8Sources and parsePlayerSrc resolve single or multi-quality streams', () => {
  const playerHtml = `
    <script>
      player.setup({
        sources: [
          { src: "/streams/1080/master.m3u8", label: "1080p" },
          { src: "/streams/720/master.m3u8", label: "720p" }
        ]
      });
    </script>
  `;
  const sources = extractM3u8Sources(playerHtml, 'https://brazzpw.xyz/player/?id=999');
  assert.equal(sources.length, 2);
  assert.deepEqual(sources[0], {
    url: 'https://brazzpw.xyz/streams/1080/master.m3u8',
    label: '1080p',
  });
  assert.equal(
    extractM3u8Url('src: "/streams/master.m3u8"', 'https://brazzpw.xyz/player/?id=999'),
    'https://brazzpw.xyz/streams/master.m3u8'
  );
  assert.equal(
    parsePlayerSrc('<iframe name="player" src="/player/?id=42"></iframe>'),
    'https://brazzpw.xyz/player/?id=42'
  );
});

test('rewriteM3u8Playlist rewrites variants, segments, and key URIs to proxy', () => {
  const m3u8 = [
    '#EXTM3U',
    '#EXT-X-KEY:METHOD=AES-128,URI="keys/enc.key"',
    '#EXTINF:6.0,',
    'seg_001.ts',
  ].join('\n');

  const out = rewriteM3u8Playlist(
    m3u8,
    'https://cdn.example.com/hls/index.m3u8',
    'https://brazzpw.xyz/player/?id=1'
  );

  assert.match(out, /URI="\/api\/proxy\/hls\?url=https%3A%2F%2Fcdn\.example\.com%2Fhls%2Fkeys%2Fenc\.key/);
  assert.match(out, /\/api\/proxy\/hls\?url=https%3A%2F%2Fcdn\.example\.com%2Fhls%2Fseg_001\.ts/);
});

test('parseM3u8MasterVariants extracts and sorts multi-quality variants from master playlists', () => {
  const master = [
    '#EXTM3U',
    '#EXT-X-STREAM-INF:BANDWIDTH=1200000,RESOLUTION=854x480',
    '480p/index.m3u8',
    '#EXT-X-STREAM-INF:BANDWIDTH=4500000,RESOLUTION=1920x1080',
    '1080p/index.m3u8',
    '#EXT-X-STREAM-INF:BANDWIDTH=2600000,RESOLUTION=1280x720',
    '720p/index.m3u8',
  ].join('\n');

  const variants = parseM3u8MasterVariants(master, 'https://cdn.example.com/hls/master.m3u8');
  assert.equal(variants.length, 3);
  assert.deepEqual(
    variants.map((v) => v.label),
    ['1080p', '720p', '480p']
  );
  assert.equal(variants[0].url, 'https://cdn.example.com/hls/1080p/index.m3u8');
});

test('WatchHentai parser extracts cards, pagination, search JSON, episodes, and MP4 streams', () => {
  const listHtml = `
    <div class="items">
      <article>
        <div class="poster">
          <div class="buttonyear"><span>2025</span></div>
          <div class="buttonuncensured"><span>UNC</span></div>
          <img src="data:image/svg+xml;base64,PHN2Zz4=" data-src="/uploads/2025/aika/poster.jpg" alt="Aika" />
        </div>
        <div class="data">
          <h3><a href="/series/aika-id-01/">Aika Series</a></h3>
        </div>
      </article>
    </div>
    <div class="pagination"><span class="pagination__status">Page 1 of 15</span></div>
    <script>var dtAjax = {"nonce":"a78f393b43"};</script>
  `;
  const cards = parseWatchHentaiCards(listHtml);
  assert.equal(cards.length, 1);
  assert.equal(cards[0].source, 'watchhentai');
  assert.equal(cards[0].posterUrl, 'https://watchhentai.net/uploads/2025/aika/poster.jpg');
  assert.equal(cards[0].formatBadge, 'UNC');
  assert.equal(cards[0].dateLabel, '2025');
  assert.equal(parseWatchHentaiTotalPages(listHtml, 1), 15);
  assert.equal(parseWatchHentaiNonce(listHtml), 'a78f393b43');

  const jsonSearch = parseWatchHentaiSearchJson({
    '4997': {
      title: 'I Love You',
      url: 'https://watchhentai.net/series/i-love-you-id-01/',
      img: 'https://watchhentai.net/uploads/poster.jpg',
      extra: { date: '2001' },
    },
  });
  assert.equal(jsonSearch.length, 1);
  assert.equal(jsonSearch[0].source, 'watchhentai');

  const detailHtml = `
    <html>
      <head>
        <meta property="og:image" content="https://watchhentai.net/uploads/cover.jpg" />
        <meta property="og:description" content="Anime summary." />
      </head>
      <body>
        <h1>Aika Series</h1>
        <div class="extra"><span class="C"><a>2025</a></span></div>
        <span class="runtime">24 min</span>
        <div class="sgeneros"><a>Uncensored</a><a>3D</a></div>
        <span class="valor"><a>Studio One</a></span>
        <ul class="episodios">
          <li>
            <a class="tv-ep-card-link" href="/videos/aika-episode-1/">
              <img data-src="/uploads/ep1.jpg" />
              <span class="eptitle">Episode 1</span>
            </a>
          </li>
        </ul>
      </body>
    </html>
  `;
  const detail = parseWatchHentaiDetail(detailHtml, 'https://watchhentai.net/series/aika-id-01/');
  assert.ok(detail);
  assert.equal(detail.source, 'watchhentai');
  assert.equal(detail.year, 2025);
  assert.equal(detail.duration, 24);
  assert.equal(detail.episodes?.length, 1);
  assert.equal(detail.episodes?.[0].url, 'https://watchhentai.net/videos/aika-episode-1/');
  assert.equal(detail.episodes?.[0].posterUrl, 'https://watchhentai.net/uploads/ep1.jpg');

  const epHtml = `
    <meta itemprop="contentUrl" content="/player/71389/1/mp4/" />
    <h1>Aika – Episode 1</h1>
    <div class="pag_episodes">
      <div class="item item-all"><a href="/series/aika-id-01/" title="Aika Series">All Episodes</a></div>
    </div>
  `;
  const epDetail = parseWatchHentaiDetail(epHtml, 'https://watchhentai.net/videos/aika-episode-1/');
  assert.equal(epDetail?.seriesUrl, 'https://watchhentai.net/series/aika-id-01/');
  assert.equal(epDetail?.seriesTitle, 'Aika Series');
  assert.equal(parseWatchHentaiMetaUrl(epHtml), 'https://watchhentai.net/player/71389/1/mp4/');

  const playerHtml = `
    <script type="application/ld+json">
      {"contentUrl":"https://hstorage.xyz/files/I/ichigo-aika/ichigo-aika-1-12.mp4"}
    </script>
    <script>
      var whJwSources = [
        {"file":"MDNOXmYjflhsU0NUYSpIRW9hWVZkKSBJZH0kTmggSUJucVpXeygjSGN8J09nIUpJbVFFV31jfUtkfExwIiJLQ3RdcX57XDxzfitqWCNbX3spSFN9","label":"1080p"},
        {"file":"MDNOXmYjflhsU0NUYSpIRW9hWVZkKSBJZH0kTmggSUJucVpXeygjSGN8J09nIUpJbVFFV31jfUtkfExwIiJLQ3RdcX57XDxzfitqWCNbX3spSFN9","label":"720p"}
      ];
    </script>
  `;
  const extracted = extractWatchHentaiVideoUrls(playerHtml);
  assert.ok(extracted.length >= 1);
  assert.equal(extracted[0].url, 'https://hstorage.xyz/files/I/ichigo-aika/ichigo-aika-1-12.mp4');
  assert.equal(extracted[0].label, '1080p');
  assert.equal(extracted[0].type, 'MP4');
  const decoded = decodeWatchHentaiCipherUrl(
    'MDNOXmYjflhsU0NUYSpIRW9hWVZkKSBJZH0kTmggSUJucVpXeygjSGN8J09nIUpJbVFFV31jfUtkfExwIiJLQ3RdcX57XDxzfitqWCNbX3spSFN9'
  );
  assert.equal(decoded, 'https://hstorage.xyz/files/I/ichigo-aika/ichigo-aika-1-12.mp4');
});

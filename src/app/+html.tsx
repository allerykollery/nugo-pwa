import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ko">
      <head>
        <meta charSet="utf-8" />
        <meta content="width=device-width, initial-scale=1, viewport-fit=cover" name="viewport" />
        <meta content="#27365F" name="theme-color" />
        <meta content="yes" name="mobile-web-app-capable" />
        <meta content="yes" name="apple-mobile-web-app-capable" />
        <meta content="black-translucent" name="apple-mobile-web-app-status-bar-style" />
        <meta content="NUGO" name="apple-mobile-web-app-title" />
        <meta
          content="AI가 먼저 응대하는 안심 현관 방문 관리 서비스"
          name="description"
        />
        <link href="/manifest.webmanifest" rel="manifest" />
        <link href="/nugo-logo.png" rel="icon" type="image/png" />
        <link href="/nugo-logo.png" rel="apple-touch-icon" />
        <title>NUGO · AI 현관</title>
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: responsiveBackground }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

const responsiveBackground = `
  @font-face {
    font-family: 'Paperlogy';
    src: url('/fonts/Paperlogy-4Regular.woff2') format('woff2');
    font-weight: 400;
    font-style: normal;
    font-display: swap;
  }
  @font-face {
    font-family: 'Paperlogy';
    src: url('/fonts/Paperlogy-5Medium.woff2') format('woff2');
    font-weight: 500;
    font-style: normal;
    font-display: swap;
  }
  @font-face {
    font-family: 'Paperlogy';
    src: url('/fonts/Paperlogy-6SemiBold.woff2') format('woff2');
    font-weight: 600;
    font-style: normal;
    font-display: swap;
  }
  @font-face {
    font-family: 'Paperlogy';
    src: url('/fonts/Paperlogy-7Bold.woff2') format('woff2');
    font-weight: 700;
    font-style: normal;
    font-display: swap;
  }
  @font-face {
    font-family: 'Paperlogy';
    src: url('/fonts/Paperlogy-8ExtraBold.woff2') format('woff2');
    font-weight: 800;
    font-style: normal;
    font-display: swap;
  }
  html, body, #root { min-height: 100%; background: #F4F6FB; }
  body { margin: 0; overscroll-behavior-y: none; }
  * { box-sizing: border-box; }
  html, body, button, input, textarea, #root {
    font-family: 'Paperlogy', 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif;
  }
`;

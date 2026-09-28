import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ko">
      <head>
        <meta charSet="utf-8" />
        <meta content="width=device-width, initial-scale=1, viewport-fit=cover" name="viewport" />
        <meta content="#F4F6F1" name="theme-color" />
        <meta content="yes" name="mobile-web-app-capable" />
        <meta content="yes" name="apple-mobile-web-app-capable" />
        <meta content="black-translucent" name="apple-mobile-web-app-status-bar-style" />
        <meta content="NUGO" name="apple-mobile-web-app-title" />
        <meta
          content="AI가 먼저 응대하는 안심 현관 방문 관리 서비스"
          name="description"
        />
        <link href="/manifest.webmanifest" rel="manifest" />
        <link href="/nugo-icon.svg" rel="icon" type="image/svg+xml" />
        <link href="/nugo-icon.svg" rel="apple-touch-icon" />
        <title>NUGO · AI 현관</title>
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: responsiveBackground }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

const responsiveBackground = `
  html, body, #root { min-height: 100%; background: #F4F6F1; }
  body { margin: 0; overscroll-behavior-y: none; }
  * { box-sizing: border-box; }
`;

import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

import { appShellCss, VIEWPORT_CONTENT } from '@/web/appShell';
import PwaHead from '@/web/PwaHead';

// +html.tsx solo se ejecuta en Node durante el renderizado estatico para web,
// por lo que no puede importar constants/theme.ts (arrastra 'react-native').
// Los colores de aqui deben mantenerse en sincronia manual con Colors.light.border
// y Colors.dark.border en apps/mobile/src/constants/theme.ts.
const scrollbarCss = `
  ::-webkit-scrollbar { width: 10px; height: 10px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background-color: #E4E1DA;
    border-radius: 8px;
    border: 2px solid transparent;
    background-clip: padding-box;
  }
  ::-webkit-scrollbar-thumb:hover { background-color: #CFCBC2; }
  * { scrollbar-width: thin; scrollbar-color: #E4E1DA transparent; }

  @media (prefers-color-scheme: dark) {
    ::-webkit-scrollbar-thumb { background-color: #2C2C33; }
    ::-webkit-scrollbar-thumb:hover { background-color: #3A3A42; }
    * { scrollbar-color: #2C2C33 transparent; }
  }
`;

const Root = ({ children }: PropsWithChildren) => (
  <html lang="es">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content={VIEWPORT_CONTENT} />
      <PwaHead />
      <ScrollViewStyleReset />
      <style dangerouslySetInnerHTML={{ __html: scrollbarCss }} />
      <style dangerouslySetInnerHTML={{ __html: appShellCss }} />
    </head>
    <body>{children}</body>
  </html>
);

export default Root;

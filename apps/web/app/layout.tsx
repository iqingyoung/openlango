import type { Metadata } from 'next';
import { TopNav } from '@/components/TopNav';
import './globals.css';

export const metadata: Metadata = {
  title: {
    template: '%s · OpenLango',
    default: 'OpenLango',
  },
  description: 'Open, modular language-learning harness',
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%232D6A51'/%3E%3Cpath d='M16 6l8 10-8 10-8-10z' fill='%23E5FFF0'/%3E%3C/svg%3E",
  },
};

/** 首屏防闪：读 mode / style，旧 preset 迁移（a,b→dark；c,d→light） */
const BOOT = [
  'try{',
  "var mode=localStorage.getItem('openlango-mode');",
  "var style=localStorage.getItem('openlango-style');",
  "if(['light','dark'].indexOf(mode)<0){",
  "var old=localStorage.getItem('openlango-preset');",
  "mode=(old==='c'||old==='d')?'light':'dark';",
  "localStorage.setItem('openlango-mode',mode);}",
  "if(['default','nordic','matcha'].indexOf(style)<0)style='default';",
  "document.documentElement.dataset.mode=mode;",
  "document.documentElement.dataset.style=style;",
  '}catch(e){}',
].join('');

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" data-mode="dark" data-style="default">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Jost:wght@200;300;400;500;600&family=Source+Code+Pro:wght@400;500&family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body>
        <TopNav />
        {children}
      </body>
    </html>
  );
}

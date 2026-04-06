import type { Metadata } from 'next';
import { GAME_TITLE } from '@bubies/shared';
import './globals.css';

export const metadata: Metadata = {
  title: GAME_TITLE,
  description: 'Cozy space-station sim — AI crew, rooms, incidents, and vibes.',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="h-dvh overflow-hidden bg-[#04060a] text-slate-100 antialiased selection:bg-amber-500/30">
        {children}
      </body>
    </html>
  );
}

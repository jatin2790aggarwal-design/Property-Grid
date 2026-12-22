import type { Metadata } from 'next';
import './globals.css';
import { EstateProvider } from '@/components/EstateContext';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'EstateGrid — Property Discovery & Inventory Portal',
  description:
    'Discover verified residential projects across Bengaluru with interactive geo-map exploration, architectural floor plans, INR EMI & stamp-duty calculator, and side-by-side comparison.',
  openGraph: {
    title: 'EstateGrid — Property Discovery & Inventory Portal',
    description:
      'Discover verified residential projects across Bengaluru with interactive geo-map exploration, architectural floor plans, INR EMI & stamp-duty calculator, and side-by-side comparison.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EstateGrid — Property Discovery & Inventory Portal',
    description:
      'Discover verified residential projects across Bengaluru with interactive geo-map exploration, architectural floor plans, INR EMI & stamp-duty calculator, and side-by-side comparison.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&family=Manrope:wght@400;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#f8f9ff] text-[#0b1c30] font-body" suppressHydrationWarning>
        <EstateProvider>
          <AppShell>{children}</AppShell>
        </EstateProvider>
      </body>
    </html>
  );
}

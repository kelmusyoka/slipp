import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Slipp',
  description: 'Receipt capture, VAT/ETIMS and accounting sync for Kenyan businesses.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: 'Investool',
  description: 'Pro Stock Analysis Tool',
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

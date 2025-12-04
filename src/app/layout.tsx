import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "InvesTool - A-Share Assistant",
  description: "Smart investment assistant for Chinese A-Shares",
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

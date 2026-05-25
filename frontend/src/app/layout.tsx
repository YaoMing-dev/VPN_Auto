import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Local SMS Dashboard",
  description: "Quan ly HeroSMS va VPN local",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}

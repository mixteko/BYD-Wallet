import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BYD Wallet",
  description: "Control de gastos, recargas y rendimiento para BYD King",
  applicationName: "BYD Wallet",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "BYD Wallet",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: "/byd-wallet-v2-192.png",
    apple: "/byd-wallet-v2-192.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

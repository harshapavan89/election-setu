import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: {
    default: "ElectionSetu — Election Management Platform",
    template: "%s · ElectionSetu",
  },
  description:
    "ElectionSetu helps campaign teams organize voter records, coordinate field workers and run day-to-day election operations from one place.",
  applicationName: "ElectionSetu",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "ElectionSetu",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title: "ElectionSetu — Election Management Platform",
    description:
      "Organize voter records, coordinate field workers and run election operations from one place.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#1b2a4b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

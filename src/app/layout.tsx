import type { Metadata, Viewport } from "next";
import { AppProvider } from "@/context/AppContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "MY 2027",
  description:
    "خطط لحياتك، وليس فقط ليومك. مفكرتك الشخصية لعام 2027 وما بعده.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/ribbon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/ribbon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/ribbon-180.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MY 2027",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFF9F8",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <link rel="apple-touch-icon" href="/icons/ribbon-180.png" />
      </head>
      <body className="antialiased" suppressHydrationWarning>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}

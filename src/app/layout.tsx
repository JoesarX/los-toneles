import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import AuthProvider from "@/components/AuthProvider";
import PwaRegister from "@/components/PwaRegister";
import QueryProvider from "@/components/QueryProvider";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/react";
import "./globals.css";
import "./toast.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://los-toneles.vercel.app"),
  title: {
    default: "Los Toneles · Comida típica de Tegucigalpa",
    template: "%s · Los Toneles",
  },
  description:
    "Más de 50 años sirviendo la mejor comida típica hondureña en Tegucigalpa. Baleadas, pastelitos, tajadas y más, con el sabor de siempre.",
  keywords: [
    "Los Toneles",
    "comida típica hondureña",
    "Tegucigalpa",
    "baleadas",
    "pastelitos",
    "restaurante Honduras",
  ],
  manifest: "/manifest.webmanifest",
  applicationName: "Los Toneles",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Los Toneles",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    title: "Los Toneles · Comida típica de Tegucigalpa",
    description:
      "Más de 50 años sirviendo la mejor comida típica hondureña en Tegucigalpa.",
    url: "/",
    locale: "es_HN",
    type: "website",
    siteName: "Los Toneles",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Los Toneles · Comida típica de Tegucigalpa",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Los Toneles · Comida típica de Tegucigalpa",
    description:
      "Más de 50 años sirviendo la mejor comida típica hondureña en Tegucigalpa.",
    images: ["/og-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#1E3A5F",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${manrope.variable} ${fraunces.variable}`}
    >
      <body className="min-h-screen bg-cream font-sans text-espresso antialiased">
        <AuthProvider>
          <QueryProvider>{children}</QueryProvider>
        </AuthProvider>
        <PwaRegister />
        <ToastContainer
          position="bottom-right"
          theme="light"
          autoClose={3200}
          newestOnTop
          closeOnClick
          pauseOnFocusLoss
          pauseOnHover
          draggable
          limit={4}
          toastClassName="tonel-toast"
        />
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}

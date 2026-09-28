import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import InlineScript from "@/components/InlineScript";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--font-archivo" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], display: "swap", variable: "--font-mono" });

const description = "MJ's Auto Hub sells quality used cars in Avondale, Auckland. Inspected, PPSR checked, with current WOF and rego.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "MJ's Auto Hub · Used cars in Avondale, Auckland", template: "%s · MJ's Auto Hub" },
  description,
  openGraph: { type: "website", siteName: "MJ's Auto Hub", locale: "en_NZ", description },
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/favicon.svg", type: "image/svg+xml" }],
    apple: "/apple-touch-icon.png",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0c0c0c",
};

// Applies the saved light/dark choice before the page paints, so there's no flash.
const themeScript = `try{if(localStorage.getItem("mj-theme")==="light"){document.documentElement.dataset.theme="light";var m=document.querySelector('meta[name="theme-color"]');if(m)m.content="#f5f3f0"}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NZ" className={`${archivo.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <InlineScript html={themeScript} />
      </head>
      <body>{children}</body>
    </html>
  );
}

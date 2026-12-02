import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LangProvider } from "@/lib/i18n";

export const metadata: Metadata = {
  title: { default: "GrantWorld — One Platform. All Funding Opportunities.", template: "%s | GrantWorld" },
  description: "GRANTWORLD is a global SaaS aggregator of grant programs: state, international, municipal, communal and private funding opportunities from every continent."
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#2563EB" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <LangProvider>{children}</LangProvider>
      </body>
    </html>
  );
}

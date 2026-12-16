import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";

const display = Outfit({ variable: "--font-outfit", subsets: ["latin"] });
const sans = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ADA Playground",
  description: "Spiele, die zeigen, wie Maschinen lernen.",
  icons: { icon: { url: "/favicon.svg", type: "image/png" } },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${display.variable} ${sans.variable} h-full antialiased`}>
      <body className="table-bg flex min-h-full flex-col overflow-x-hidden">{children}</body>
    </html>
  );
}

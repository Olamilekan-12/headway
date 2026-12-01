import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree, Spline_Sans_Mono } from "next/font/google";
import { MotionRoot } from "@/components/motion/motion-root";
import { Notices } from "@/components/notices";
import { serviceBootScript } from "@/lib/theme";
import "./globals.css";

const ui = Figtree({ variable: "--font-ui", subsets: ["latin"] });
const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"], axes: ["opsz", "wdth"] });
const code = Spline_Sans_Mono({ variable: "--font-code", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Headway: project work, laid out like a line", template: "%s · Headway" },
  description: "A project workspace where each project is a line and every task is a stop on it. Board, list and route views over the same work.",
};

export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f4f6fb" }, { media: "(prefers-color-scheme: dark)", color: "#0e1226" }] };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The boot script sets data-service before paint, so the attribute legitimately differs from the server's HTML.
    <html lang="en" className={`${ui.variable} ${display.variable} ${code.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: serviceBootScript }} />
      </head>
      <body className="min-h-dvh">
        <MotionRoot>
          {children}
          <Notices />
        </MotionRoot>
      </body>
    </html>
  );
}

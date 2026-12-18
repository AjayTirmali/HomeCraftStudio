import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "HomeCraft — 2D-to-3D Architectural Design & Visualization",
  description:
    "Interactive 2D floor planning, real-time 3D building geometry, live walking preview, interior/exterior studios, and cinematic architectural presentation.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#060A14] text-slate-100 antialiased selection:bg-cyan-500/30 selection:text-cyan-100">
        {children}
      </body>
    </html>
  );
}

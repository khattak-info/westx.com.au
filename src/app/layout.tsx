import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "WestX Facilities | Western Sydney",
    template: "%s | WestX Facilities",
  },
  description:
    "Facilities management, commercial cleaning, grounds and maintenance across Western Sydney.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

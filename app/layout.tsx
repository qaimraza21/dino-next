import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dino Runner",
  description: "A Chrome-dino-style runner game built with Next.js",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

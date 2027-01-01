import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Loogans Online",
  description: "Explore Loogans Online. Walk the town. Property ownership coming soon.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

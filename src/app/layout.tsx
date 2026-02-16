import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ArtistBlend — Spotify Playlist Generator",
  description:
    "Generate custom Spotify playlists by blending tracks from your liked songs based on the artists you choose.",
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

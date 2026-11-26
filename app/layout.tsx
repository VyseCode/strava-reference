import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Waypoint — Field notes for motion",
    template: "%s | Waypoint",
  },
  description:
    "Log runs, rides and climbs. Explore segments, chase leaderboards and follow your training.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-paper text-ink antialiased">
        {children}
      </body>
    </html>
  );
}

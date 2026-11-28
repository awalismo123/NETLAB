import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "NETLAB — Learn networking by seeing it work",
    template: "%s — NETLAB",
  },
  description:
    "An interactive networking education platform for understanding frames, addresses, protocols, and troubleshooting.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

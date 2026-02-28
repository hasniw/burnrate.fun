import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Burn Rate — When Does Your Startup Die?",
  description: "Enter your finances. Get a brutal countdown to your startup's death. Survival tips included.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

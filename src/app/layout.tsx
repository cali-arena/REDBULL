import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Checkout — REDBULL Demo",
  description: "FSM-driven checkout flow demo",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}

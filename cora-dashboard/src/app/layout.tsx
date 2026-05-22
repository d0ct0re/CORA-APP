import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CORA Dashboard",
  description: "Control Operativo Real-time Assistant"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}


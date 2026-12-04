import type { Metadata } from "next";
import "./globals.css";
import { CartDrawer } from "@/components/cart";
import { Footer } from "@/components/layout";

export const metadata: Metadata = {
  title: "Albuquerque Prints • Desert Lab Poster Studio",
  description: "Museum-grade desert-noir and chemistry-lab prints on 300 GSM archival paper.",
  icons: {
    icon: [],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-neutral-950 text-neutral-100 antialiased selection:bg-yellow-400 selection:text-neutral-950">
        {children}
        <CartDrawer />
        <Footer />
      </body>
    </html>
  );
}

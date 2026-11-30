import type { Metadata } from "next";
import "./globals.css";
import CartDrawer from "@/components/cart/CartDrawer";

export const metadata: Metadata = {
  title: "Albuquerque Prints • Breaking Bad Poster Laboratory",
  description: "Museum-grade Breaking Bad prints on 300 GSM lab paper.",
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
        {/* This makes the drawer slide out on ANY page! */}
        <CartDrawer />
      </body>
    </html>
  );
}

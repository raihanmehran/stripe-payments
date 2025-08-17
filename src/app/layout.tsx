import "./globals.css";
import Link from "next/link";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="border-b sticky top-0 bg-white/80 dark:bg-gray-950/80 backdrop-blur z-10">
          <div className="container py-3 flex items-center gap-4">
            <Link href="/" className="font-semibold">Stripe Starter</Link>
            <nav className="flex gap-3 text-sm">
              <Link href="/checkout">Embedded Checkout</Link>
              <Link href="/admin">Admin</Link>
            </nav>
            <div className="ml-auto text-xs text-gray-500">Test mode</div>
          </div>
        </header>
        <main className="container py-8">{children}</main>
      </body>
    </html>
  );
}

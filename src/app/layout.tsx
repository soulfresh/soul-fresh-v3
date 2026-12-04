import type { Metadata } from "next";
import { Quicksand } from "next/font/google";
import "./globals.scss";

const quicksand = Quicksand({
  variable: "--font-quicksand",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Soul Fresh",
  description: "Soul Fresh software development portfolio",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={quicksand.variable}>
        {children}
      </body>
    </html>
  );
}

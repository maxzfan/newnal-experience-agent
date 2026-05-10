import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Syne, Geist_Mono } from "next/font/google";
import { PhoneFrame } from "@/components/phone-frame";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: "variable",
});

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: "variable",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Omni",
  description: "What you loved. What you'll love next.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${syne.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <PhoneFrame>{children}</PhoneFrame>
      </body>
    </html>
  );
}

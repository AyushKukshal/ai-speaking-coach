import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Speaking Coach — Practice Speaking with AI Feedback",
  description:
    "Get a topic, record your speech in the browser, and receive an AI transcript with feedback on pace, filler words and delivery. Built with Next.js, TypeScript and Groq Whisper.",
  keywords: ["public speaking", "AI coach", "speech practice", "interview practice", "Whisper"],
  authors: [{ name: "Ayush Kukshal", url: "https://github.com/AyushKukshal" }],
  openGraph: {
    title: "AI Speaking Coach",
    description:
      "Practice impromptu speaking and get instant AI feedback on pace, filler words and delivery.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

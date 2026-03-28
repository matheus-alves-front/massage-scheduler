import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/shared/providers/query-provider";
import { Toaster } from "@/shared/providers/toaster";
import { Header } from "@/shared/components/site/header";
import { Footer } from "@/shared/components/site/footer";
import { env } from "@/shared/lib/env";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Clínica Massoterapeuta",
  description: "Agende sua massagem com profissionais verificados.",
  openGraph: {
    title: "Clínica Massoterapeuta",
    description: "Agende sua massagem com profissionais verificados.",
    url: env.siteUrl,
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <QueryProvider>
          <Header />
          <main className="mx-auto min-h-[calc(100vh-8rem)] max-w-6xl px-4 py-8">
            {children}
          </main>
          <Footer />
          <Toaster />
        </QueryProvider>
      </body>
    </html>
  );
}

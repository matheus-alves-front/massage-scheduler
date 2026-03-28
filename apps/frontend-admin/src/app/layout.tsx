import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/shared/providers/query-provider";
import { Toaster } from "@/shared/providers/toaster";
import { AdminHeader } from "@/shared/components/site/admin-header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Painel | Clínica Massoterapeuta",
  description: "Administração e operações da clínica.",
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
          <AdminHeader />
          <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-6xl px-4 py-8">
            {children}
          </main>
          <Toaster />
        </QueryProvider>
      </body>
    </html>
  );
}


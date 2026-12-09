import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { IPhoneFrame } from "@/components/IPhoneFrame";
import { BottomNav } from "@/components/BottomNav";
import { ToastContainer } from "@/components/Toast";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Smart Desa Nusantara - Aplikasi Warga",
  description: "Layanan digital terpadu masyarakat Desa Nusantara",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="antialiased">
        <IPhoneFrame>
          <ToastContainer />
          <main className="flex-1 flex flex-col">{children}</main>
          <BottomNav />
        </IPhoneFrame>
      </body>
    </html>
  );
}

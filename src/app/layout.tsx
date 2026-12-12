import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { IPhoneFrame } from "@/components/IPhoneFrame";
import { BottomNav } from "@/components/BottomNav";
import { ToastContainer } from "@/components/Toast";
import { RealtimeProvider } from "@/components/RealtimeProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Smart Desa Nusantara - Aplikasi Warga",
  description: "Layanan digital terpadu masyarakat Desa Nusantara",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#102A4C",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="antialiased">
        <RealtimeProvider>
          <IPhoneFrame>
            <ToastContainer />
            <main className="min-h-0 flex-1 flex flex-col overflow-y-auto overflow-x-hidden no-scrollbar">
              {children}
            </main>
            <BottomNav />
          </IPhoneFrame>
        </RealtimeProvider>
      </body>
    </html>
  );
}

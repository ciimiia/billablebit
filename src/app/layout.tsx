import type { Metadata } from "next";
import { Inter } from "next/font/google";
import TzSync from "@/components/TzSync";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Timesheet",
  description: "Employee time tracking",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans">
        <TzSync />
        {children}
      </body>
    </html>
  );
}

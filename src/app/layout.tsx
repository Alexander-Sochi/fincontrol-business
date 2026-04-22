import React from "react";
import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import SideBar from "@/components/SideBar/SideBar";
import Header from "@/components/Header/Header";
import { Toaster } from "@/components/ui/sonner";
import { SideBarProvider } from "@/providers/SideBarContext/SideBarContext";
import MainContainer from "@/components/MainContainer/MainContainer";
import ScrollToTop from "@/components/Buttons/ScrollToTop/ScrollToTop";
import PageTransition from "@/components/PageTransition/PageTransition";
import CookieBanner from "@/components/CookieBanner/CookieBanner";
import "../lib/fetchInterceptor";
import "./globals.css";

const roboto = Roboto({
  subsets: ["cyrillic"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "",
  description: "",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${roboto.className} min-w-screen flex min-h-screen overflow-x-hidden bg-gradient-to-br from-slate-100 via-white to-blue-100 antialiased`}
      >
        <SideBarProvider>
          <SideBar />

          <MainContainer>
            <>
              <Header />
              <main>
                <PageTransition>{children}</PageTransition>
                <ScrollToTop />
              </main>
            </>
          </MainContainer>

          <CookieBanner />
          <Toaster />
        </SideBarProvider>
      </body>
    </html>
  );
}

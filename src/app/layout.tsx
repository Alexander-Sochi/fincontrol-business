import React from "react";
import type { Metadata } from "next";
import { PT_Sans } from "next/font/google";
import SideBar from "@/components/SideBar/SideBar";
import Header from "@/components/Header/Header";
import { Toaster } from "@/components/ui/sonner";
import { SideBarProvider } from "@/providers/SideBarContext/SideBarContext";
import CostPriceNotificationsProvider from "@/providers/CostPriceNotificationsProvider/CostPriceNotificationsProvider";
import FetchInterceptorProvider from "@/providers/FetchInterceptorProvider/FetchInterceptorProvider";
import MainContainer from "@/components/MainContainer/MainContainer";
import ScrollToTop from "@/components/Buttons/ScrollToTop/ScrollToTop";
import PageTransition from "@/components/PageTransition/PageTransition";
import CookieBanner from "@/components/CookieBanner/CookieBanner";
import TopMailRuCounter from "@/components/Analytics/TopMailRuCounter";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import "./globals.css";

const ptSans = PT_Sans({
  subsets: ["cyrillic"],
  weight: ["400", "700"],
  variable: "--font-platform",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
  },
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body
        className={`${ptSans.variable} flex min-h-screen w-full overflow-x-clip bg-gradient-to-br from-slate-100 via-white to-blue-100 antialiased`}
      >
        <FetchInterceptorProvider>
          <SideBarProvider>
            <SideBar />

            <MainContainer>
              <>
                <Header />
                <main className="min-w-0">
                  <CostPriceNotificationsProvider>
                    <PageTransition>{children}</PageTransition>
                  </CostPriceNotificationsProvider>
                  <ScrollToTop />
                </main>
              </>
            </MainContainer>

            <CookieBanner />
            <Toaster />
          </SideBarProvider>
        </FetchInterceptorProvider>
        <TopMailRuCounter />
      </body>
    </html>
  );
}

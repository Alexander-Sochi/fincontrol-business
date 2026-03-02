import React from "react";
import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";
import '../lib/fetchInterceptor';
import SideBar from "@/components/SideBar/SideBar";
import Header from "@/components/Header/Header";
import { Toaster } from "@/components/ui/sonner";
import { SideBarProvider } from "@/providers/SideBarContext/SideBarContext";
import MainContainer from "@/components/MainContainer/MainContainer";
import ScrollToTop from "@/components/Buttons/ScrollToTop/ScrollToTop";
import { NotificationsQuantitiesProvider } from "@/providers/NotificationsQuantitiesProvider/NotificationsQuantitiesProvider";
import {
  CheckCircle2,
  Info,
  AlertTriangle,
  XCircle,
  Loader2,
} from "lucide-react";
const roboto = Roboto({
  subsets: ["cyrillic"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "",
  description: "",
};


export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`
          ${roboto.className}
          min-w-screen
          flex
          min-h-screen
          antialiased
          bg-gradient-to-br
          from-slate-100
          via-white
          to-blue-100
        `}
      >
        <SideBarProvider>
          <NotificationsQuantitiesProvider>
            <SideBar />

            <MainContainer>
              <>
                <Header />
                <main>
                  {children}
                  <ScrollToTop />
                </main>
              </>
            </MainContainer>
          <Toaster
            position="bottom-right"
            duration={5000}
            closeButton
            expand
            gap={12}
            visibleToasts={5}
            icons={{
              success: <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
              info: <Info className="h-5 w-5 text-sky-500" />,
              warning: <AlertTriangle className="h-5 w-5 text-amber-500" />,
              error: <XCircle className="h-5 w-5 text-rose-500" />,
              loading: <Loader2 className="h-5 w-5 animate-spin text-slate-400" />,
            }}
            toastOptions={{
              classNames: {
                toast: `
                  flex
                  items-start
                  gap-3
                  rounded-xl
                  border
                  border-slate-200
                  bg-white
                  px-4
                  py-3
                  shadow-sm
                `,
                title: `
                  text-sm
                  font-medium
                  text-slate-900
                `,
                description: `
                  mt-0.5
                  text-xs
                  text-slate-500
                  leading-relaxed
                `,
                success: `
                  border-l-4 border-emerald-500
                `,
                error: `
                  border-l-4 border-rose-500
                `,
                info: `
                  border-l-4 border-sky-500
                `,
                warning: `
                  border-l-4 border-amber-500
                `,
                closeButton: `
                  ml-auto
                  text-slate-400
                  hover:text-slate-600
                  transition
                `,
              },
            }}
          />
          </NotificationsQuantitiesProvider>
        </SideBarProvider>
      </body>
    </html>
  );
}


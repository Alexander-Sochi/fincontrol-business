import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, CalendarDays, Landmark, ShoppingBag } from "lucide-react";

import FinTandemLogo from "@/app/login/FinTandemLogo";
import LoginForm from "@/components/Forms/LoginForm/LoginForm";
import {
  HOME_CANONICAL_URL,
  HOME_SEO_DESCRIPTION,
  HOME_SEO_KEYWORDS,
  HOME_SEO_TITLE,
  LOGO_IMAGE_URL,
  OG_IMAGE_PATH,
  OG_IMAGE_URL,
  SITE_LOCALE,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";

export const metadata: Metadata = {
  title: {
    absolute: HOME_SEO_TITLE,
  },
  description: HOME_SEO_DESCRIPTION,
  keywords: HOME_SEO_KEYWORDS,
  alternates: {
    canonical: HOME_CANONICAL_URL,
  },
  openGraph: {
    title: HOME_SEO_TITLE,
    description: HOME_SEO_DESCRIPTION,
    url: HOME_CANONICAL_URL,
    siteName: SITE_NAME,
    locale: SITE_LOCALE,
    type: "website",
    images: [
      {
        url: OG_IMAGE_PATH,
        width: 1600,
        height: 1100,
        alt: "ФинТандем: ДДС, ОПиУ, платежный календарь и финансовая аналитика бизнеса",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_SEO_TITLE,
    description: HOME_SEO_DESCRIPTION,
    images: [OG_IMAGE_PATH],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: LOGO_IMAGE_URL,
      description: HOME_SEO_DESCRIPTION,
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software-application`,
      name: SITE_NAME,
      url: SITE_URL,
      image: OG_IMAGE_URL,
      operatingSystem: "Web",
      applicationCategory: "BusinessApplication",
      description: HOME_SEO_DESCRIPTION,
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
      featureList: [
        "финансовый учет",
        "управленческий учет",
        "ДДС",
        "ОПиУ",
        "платежный календарь",
        "ABC-анализ",
        "финансовая аналитика",
        "интеграции с банками",
        "интеграции с Wildberries и Ozon",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      description: HOME_SEO_DESCRIPTION,
      inLanguage: "ru-RU",
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
    },
  ],
};

const benefits = [
  {
    title: "ДДС и ОПиУ",
    description:
      "Видите движение денег, прибыль, расходы и маржинальность без ручной сводки таблиц.",
    icon: BarChart3,
  },
  {
    title: "Платежный календарь",
    description:
      "Планируете поступления и списания заранее, чтобы не ловить кассовые разрывы в последний день.",
    icon: CalendarDays,
  },
  {
    title: "Банки и учет",
    description:
      "Автоматизируете управленческий и финансовый учет через интеграции и единый журнал операций.",
    icon: Landmark,
  },
  {
    title: "Маркетплейсы",
    description:
      "Собираете аналитику по Wildberries, Ozon и ассортименту, включая ABC-анализ товаров.",
    icon: ShoppingBag,
  },
];

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <section
        aria-labelledby="home-title"
        className="relative min-h-[calc(100vh-1rem)] overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#07111f_0%,#12213a_42%,#123b39_100%)] px-4 py-8 text-white shadow-[0_30px_90px_-55px_rgba(15,23,42,0.85)] sm:px-6 lg:px-10 lg:py-10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.055)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.045)_1px,transparent_1px)] bg-[size:38px_38px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/70 to-transparent"
        />

        <div className="relative mx-auto grid min-h-[calc(100vh-6rem)] max-w-7xl items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(360px,440px)]">
          <article className="max-w-3xl">
            <div className="mb-8 inline-flex items-center rounded-full border border-cyan-200/20 bg-cyan-200/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-100">
              Финансовый учет без хаоса
            </div>

            <h1
              id="home-title"
              className="text-balance text-[2.35rem] font-bold leading-[1.05] tracking-normal text-white sm:text-[3.2rem] lg:text-[4.4rem]"
            >
              ФинТандем — финансовая платформа для бизнеса
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-200 sm:text-xl sm:leading-9">
              Управляйте финансами бизнеса в одном окне: ДДС, ОПиУ,
              платежный календарь, управленческий учет, ABC-анализ,
              финансовая аналитика, банки, Wildberries, Ozon и маркетплейсы.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center rounded-xl bg-white px-5 text-sm font-semibold text-slate-950 shadow-[0_18px_44px_-24px_rgba(255,255,255,0.8)] transition hover:bg-slate-100"
              >
                Начать работу
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center rounded-xl border border-white/[0.18] bg-white/[0.08] px-5 text-sm font-semibold text-white transition hover:bg-white/[0.12]"
              >
                Войти в кабинет
              </Link>
            </div>

            <div className="mt-10 grid gap-3 sm:grid-cols-2">
              {benefits.map(({ title, description, icon: Icon }) => (
                <section
                  key={title}
                  className="rounded-lg border border-white/10 bg-white/[0.06] p-4 backdrop-blur"
                >
                  <Icon className="mb-3 h-5 w-5 text-amber-200" />
                  <h2 className="text-base font-semibold text-white">
                    {title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    {description}
                  </p>
                </section>
              ))}
            </div>
          </article>

          <aside
            aria-label="Вход в ФинТандем"
            className="rounded-[24px] border border-white/12 bg-[linear-gradient(180deg,rgba(9,19,39,0.94)_0%,rgba(8,17,34,0.96)_100%)] p-6 shadow-[0_28px_80px_-42px_rgba(2,8,23,0.95)] backdrop-blur-2xl sm:p-8"
          >
            <div className="mb-7 text-center">
              <div className="mx-auto mb-5 rounded-[20px] border border-white/10 bg-white/[0.04] px-5 py-5 shadow-[0_10px_30px_rgba(0,0,0,0.18)] backdrop-blur-xl">
                <FinTandemLogo />
              </div>
              <h2 className="text-2xl font-semibold text-white">
                Войти в ФинТандем
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Продолжите работу с отчетами, платежами и финансовой
                аналитикой компании.
              </p>
            </div>

            <LoginForm />
          </aside>

          <div className="sr-only" aria-labelledby="seo-summary-title">
            <h2 id="seo-summary-title">
              ФинТандем для финансового и управленческого учета
            </h2>
            <p>
              ФинТандем помогает предпринимателям и финансовым директорам
              автоматизировать учет бизнеса, анализировать ДДС и ОПиУ,
              контролировать платежный календарь, строить ABC-анализ,
              подключать банки, Wildberries, Ozon и другие маркетплейсы.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

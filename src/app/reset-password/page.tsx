import type { Metadata } from "next";
import Link from "next/link";
import PasswordReset from "@/components/Forms/PasswordReset/PasswordReset";
import Heading from "@/components/Heading/Heading";
import { BookMarkedIcon, MoveLeftIcon, MoveRightIcon } from "lucide-react";

export const metadata: Metadata = {
  title: "Восстановление пароля ФинТандем",
  description:
    "Восстановление доступа к личному кабинету ФинТандем для пользователей финансовой платформы.",
  alternates: {
    canonical: "/reset-password",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function page() {
  return (
    <div>
      <Heading text="Восстановление пароля" />
      <Link
        href="/login"
        className="group mb-12 mr-8 flex items-center gap-1 text-sm text-slate-500 hover:opacity-80"
      >
        <MoveLeftIcon className="" />
        Назад к авторизации
      </Link>
      <div className="rounded-3xl bg-white px-6 py-8">
        <PasswordReset />
        <Link
          href="#"
          className="group mr-8 mt-14 flex items-center gap-1 text-sm text-slate-500 hover:opacity-80 sm:mt-32"
        >
          <BookMarkedIcon size={20} />
          Помощь с сервисом
          <MoveRightIcon className="group-hover:translate-x-2" />
        </Link>
      </div>
    </div>
  );
}

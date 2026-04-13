"use client";

import { useEffect, useState, type ReactNode } from "react";
import MaskedInput from "react-text-mask";

import ChangePassword from "../ChangePassword/ChangePassword";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useStore } from "@/store/store";
import { transformNumberToPhone, transformPhoneNumber } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Building2,
  InfoIcon,
  Phone,
  UserRound,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const schema = z.object({
  firstName: z.string().min(1, "Введите имя"),
  lastName: z.string().min(1, "Введите фамилию"),
  legalEntity: z.string().optional(),
  phone: z
    .string()
    .refine(
      (value) => !value.includes("_"),
      "Номер телефона введен некорректно. Пожалуйста, заполните все цифры.",
    ),
});

function FieldCard({
  icon,
  label,
  hint,
  required = false,
  children,
}: {
  icon: ReactNode;
  label: string;
  hint: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <FormItem className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.22)]">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
          {icon}
        </div>

        <div className="min-w-0">
          <FormLabel className="text-sm font-semibold text-slate-900">
            {label}
            {required ? " *" : ""}
          </FormLabel>
          <p className="mt-1 text-xs leading-5 text-slate-500">{hint}</p>
        </div>
      </div>

      <div className="mt-4">{children}</div>
      <FormMessage className="mt-2 text-xs" />
    </FormItem>
  );
}

export default function ProfileForm() {
  const [isPasswordForm, setIsPasswordForm] = useState(false);
  const { fetchProfileData } = useStore();
  const profileData = useStore((store) => store.profileData);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    mode: "onBlur",
    defaultValues: {
      firstName: "",
      lastName: "",
      legalEntity: "",
      phone: "",
    },
  });

  useEffect(() => {
    if (profileData) {
      form.reset({
        firstName: profileData.FirstName || "",
        lastName: profileData.LastName || "",
        legalEntity: profileData.CompanyName || "",
        phone: profileData.PhoneNumber
          ? transformNumberToPhone(profileData.PhoneNumber)
          : "",
      });
    }
  }, [form, profileData]);

  const onSubmit = async (values: z.infer<typeof schema>) => {
    try {
      const body: Record<string, string> = {
        firstName: values.firstName,
        lastName: values.lastName,
        phoneNumber: transformPhoneNumber(values.phone),
      };

      if (values.legalEntity) {
        body.companyName = values.legalEntity;
      }

      const response = await fetch("/api/auth/user", {
        method: "PUT",
        body: JSON.stringify(body),
        headers: {
          "Content-Type": "application/json",
        },
      });
      const data = await response.json();

      if (data.success) {
        toast.message("Данные успешно изменены");
        await fetchProfileData();
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      console.error(
        error instanceof Error ? error.message : "неизвестная ошибка",
      );
      toast.error(
        `Ошибка изменения данных: ${
          error instanceof Error ? error.message : "неизвестная ошибка"
        }`,
      );
    }
  };

  if (isPasswordForm) {
    return <ChangePassword setIsPasswordForm={setIsPasswordForm} />;
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <div className="rounded-[28px] border border-slate-200 bg-[linear-gradient(135deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))] p-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              <UserRound className="h-3.5 w-3.5 text-blue-600" />
              Основные данные
            </div>
            <h3 className="mt-3 text-xl font-semibold tracking-tight text-slate-950">
              Настройте профиль под свою компанию
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Изменения применятся к вашему рабочему пространству и помогут
              команде быстрее ориентироваться в аккаунте.
            </p>
            <p className="mt-3 text-xs leading-5 text-slate-500">
              Ниже можно изменить контактные данные, а пароль и email для входа
              управляются отдельно ради безопасности.
            </p>
          </div>
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FieldCard
                icon={<UserRound className="h-4 w-4" />}
                label="Имя"
                hint="Как к вам обращаться в интерфейсе и уведомлениях."
                required
              >
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Иван"
                    className="h-12 rounded-2xl border-slate-200 bg-slate-50/80 px-4 text-sm text-slate-900 shadow-none focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-blue-500/10"
                  />
                </FormControl>
              </FieldCard>
            )}
          />

          <FormField
            control={form.control}
            name="lastName"
            render={({ field }) => (
              <FieldCard
                icon={<UserRound className="h-4 w-4" />}
                label="Фамилия"
                hint="Нужна для корректного отображения профиля и документов."
                required
              >
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Иванов"
                    className="h-12 rounded-2xl border-slate-200 bg-slate-50/80 px-4 text-sm text-slate-900 shadow-none focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-blue-500/10"
                  />
                </FormControl>
              </FieldCard>
            )}
          />

          <FormField
            control={form.control}
            name="legalEntity"
            render={({ field }) => (
              <FieldCard
                icon={<Building2 className="h-4 w-4" />}
                label="Юридическое лицо"
                hint="Название компании или ИП для карточки профиля."
              >
                <FormControl>
                  <Input
                    {...field}
                    placeholder="ИП Иванов И.И."
                    className="h-12 rounded-2xl border-slate-200 bg-slate-50/80 px-4 text-sm text-slate-900 shadow-none focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-blue-500/10"
                  />
                </FormControl>
              </FieldCard>
            )}
          />

          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FieldCard
                icon={<Phone className="h-4 w-4" />}
                label="Телефон"
                hint="Контакт для связи по вопросам доступа и учётной записи."
                required
              >
                <FormControl>
                  <MaskedInput
                    {...field}
                    mask={[
                      "(",
                      /[1-9]/,
                      /\d/,
                      /\d/,
                      ")",
                      " ",
                      /\d/,
                      /\d/,
                      /\d/,
                      "-",
                      /\d/,
                      /\d/,
                      "-",
                      /\d/,
                      /\d/,
                    ]}
                    placeholder="(900) 000-00-00"
                    className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                  />
                </FormControl>
              </FieldCard>
            )}
          />
        </div>

        <div className="flex flex-col gap-4 rounded-[28px] border border-slate-200 bg-white p-4 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.18)] lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="text-sm font-semibold text-slate-900">
              Сохраните изменения профиля
            </div>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Кнопка станет активной, когда вы измените данные и форма пройдет
              валидацию.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsPasswordForm(true)}
              className="h-12 rounded-2xl border-slate-200 px-6 text-sm text-slate-700"
            >
              Изменить пароль
            </Button>

            <Button
              type="submit"
              disabled={!form.formState.isDirty || !form.formState.isValid}
              className="h-12 rounded-2xl px-6 text-sm font-medium"
            >
              Сохранить изменения
            </Button>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-[24px] border border-blue-100 bg-blue-50/70 p-4 text-sm text-slate-600">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm">
            <InfoIcon className="h-4 w-4" />
          </div>
          <div>
            Для смены email для логина обратитесь в техподдержку:
            {" "}
            <a
              href="mailto:pf1@werthebest.ru"
              className="font-semibold text-blue-700 underline underline-offset-4"
            >
              pf1@werthebest.ru
            </a>
          </div>
        </div>
      </form>
    </Form>
  );
}

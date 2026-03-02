"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FormField,
  FormItem,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Label } from "@/components/ui/label";

import PhoneInput from "../PhoneInput/PhoneInput";
import TextInput from "../Inputs/TextInput/TextInput";
import PasswordInput from "../Inputs/PasswordInput/PasswordInput";

import PrivacyPolicyPopup from "@/components/PrivacyPolicy/PrivacyPolicy";
import { transformPhoneNumber } from "@/lib/utils";
import { login } from "@/lib/login";
import { useStore } from "@/store/store";

/* =========================
   Schema
========================= */

const formSchema = z
  .object({
    firstName: z.string().min(1, "Введите имя"),
    lastName: z.string().min(1, "Введите фамилию"),
    legalEntity: z.string().optional(),
    phone: z.string().min(14, "Введите телефон"),
    email: z.string().email("Email введён некорректно"),
    password: z
      .string()
      .min(6, "Минимум 6 символов")
      .max(20, "Максимум 20 символов")
      .refine((v) => /[a-z]/.test(v), {
        message: "Добавьте строчную букву",
      })
      .refine((v) => /[A-Z]/.test(v), {
        message: "Добавьте заглавную букву",
      })
      .refine((v) => /\d/.test(v), {
        message: "Добавьте цифру",
      })
      .refine((v) => /[!@#$%^&*]/.test(v), {
        message: "Добавьте спецсимвол",
      }),
    confirmPassword: z.string(),
    policy: z
      .boolean()
      .refine((val) => val === true, {
        message: "Необходимо согласие с политикой",
      }),
  })
  .superRefine(({ password, confirmPassword }, ctx) => {
    if (password !== confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Пароли не совпадают",
      });
    }
  });

type FormValues = z.infer<typeof formSchema>;

/* =========================
   Component
========================= */

export default function Registration() {
  const router = useRouter();
  const { fetchProfileData } = useStore();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: {
      firstName: "",
      lastName: "",
      legalEntity: "",
      phone: "",
      email: "",
      password: "",
      confirmPassword: "",
      policy: false,
    },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      const res = await fetch("/api/auth/registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: values.email,
          firstName: values.firstName,
          lastName: values.lastName,
          companyName: values.legalEntity,
          phoneNumber: transformPhoneNumber(values.phone),
          password: values.password,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        toast.error("Ошибка регистрации", { description: data.message });
        return;
      }

      const loginData = await login(values.email, values.password);
      if (!loginData.success) {
        throw new Error("Ошибка автологина");
      }

      await fetchProfileData();
      form.reset();
      router.push("/settings/profile");
    } catch (e) {
      console.error(e);
      toast.error("Ошибка регистрации");
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 px-4 py-20">
      {/* Background accent */}
      <div className="pointer-events-none absolute inset-0 flex justify-center">
        <div className="mt-[-160px] h-[520px] w-[520px] rounded-full bg-indigo-200/40 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-4xl">
        <div className="rounded-3xl border border-slate-200/70 bg-white/80 px-10 py-12 backdrop-blur shadow-[0_30px_60px_-30px_rgba(0,0,0,0.15)]">
          {/* Header */}
          <div className="mb-12 text-center">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Создание аккаунта
            </h1>
            <p className="mt-3 text-base text-slate-500">
              Бесплатный доступ к Фин Контроль на{" "}
              <span className="font-medium text-slate-700">7 дней</span>
            </p>
          </div>

          <FormProvider {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2"
            >
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <TextInput
                    field={field}
                    labelText="Имя"
                    placeholder="Иван"
                    required
                  />
                )}
              />

              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <TextInput
                    field={field}
                    labelText="Фамилия"
                    placeholder="Иванов"
                    required
                  />
                )}
              />

              <FormField
                control={form.control}
                name="legalEntity"
                render={({ field }) => (
                  <TextInput
                    field={field}
                    labelText="Компания / ИП"
                    placeholder="ООО ФинКонтроль"
                  />
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <PhoneInput
                    field={field}
                    labelText="Телефон"
                    required
                  />
                )}
              />


              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <TextInput
                    field={field}
                    labelText="Email для входа"
                    placeholder="you@company.com"
                    required
                  />
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <PasswordInput
                    field={field}
                    labelText="Пароль"
                  />
                )}
              />

              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <PasswordInput
                    field={field}
                    labelText="Подтвердите пароль"
                  />
                )}
              />

              {/* Policy */}
              <FormField
                control={form.control}
                name="policy"
                render={({ field }) => (
                  <FormItem className="md:col-span-2 mt-6">
                    <div className="flex items-start gap-3">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>

                      <Label className="text-sm leading-relaxed text-slate-600">
                        Я согласен с <PrivacyPolicyPopup /> и обработкой
                        персональных данных
                      </Label>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Submit */}
              <div className="md:col-span-2 mt-10 flex justify-center">
                <Button
                  type="submit"
                  disabled={!form.formState.isValid}
                  className="
                    h-14 rounded-2xl px-14
                    bg-gradient-to-r from-indigo-500 to-cyan-500
                    text-base font-medium text-white
                    shadow-md transition hover:opacity-90
                    focus:ring-2 focus:ring-indigo-400/40
                  "
                >
                  Создать аккаунт
                </Button>
              </div>

              {/* Login link */}
              <p className="md:col-span-2 mt-4 text-center text-xs text-slate-500">
                Уже есть аккаунт?{" "}
                <Link
                  href="/login"
                  className="text-primary transition hover:text-primary/80"
                >
                  Войти
                </Link>
              </p>
            </form>
          </FormProvider>
        </div>
      </div>
    </div>
  );
}

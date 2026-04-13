import { Dispatch, SetStateAction, useState, type Ref } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  EyeIcon,
  EyeOffIcon,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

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
import { toast } from "sonner";

const passwordSchema = z
  .object({
    oldPassword: z.string().trim(),
    newPassword: z
      .string()
      .trim()
      .min(6, "Минимальная длина пароля 6 символов")
      .max(20, "Максимальная длина пароля 20 символов")
      .refine((value) => /[a-z]/.test(value), {
        message: "Пароль должен содержать хотя бы одну строчную букву",
      })
      .refine((value) => /[A-Z]/.test(value), {
        message: "Пароль должен содержать хотя бы одну заглавную букву",
      })
      .refine((value) => /\d/.test(value), {
        message: "Пароль должен содержать хотя бы одну цифру",
      })
      .refine((value) => /[!@#$%^&*()_+[\]{};':",.<>?\\\/]/.test(value), {
        message: "Пароль должен содержать хотя бы один спецсимвол",
      }),
    confirmPassword: z.string(),
  })
  .superRefine(({ newPassword, confirmPassword }, ctx) => {
    if (confirmPassword && confirmPassword !== newPassword) {
      ctx.addIssue({
        code: "custom",
        message: "Пароли не совпадают",
        path: ["confirmPassword"],
      });
    }
  });

function PasswordFieldCard({
  field,
  label,
  hint,
}: {
  field: {
    value: string;
    onChange: (...event: unknown[]) => void;
    onBlur: () => void;
    name: string;
    ref: Ref<HTMLInputElement>;
  };
  label: string;
  hint: string;
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <FormItem className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.22)]">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
          <LockKeyhole className="h-4 w-4" />
        </div>

        <div className="min-w-0">
          <FormLabel className="text-sm font-semibold text-slate-900">
            {label}
          </FormLabel>
          <p className="mt-1 text-xs leading-5 text-slate-500">{hint}</p>
        </div>
      </div>

      <div className="relative mt-4">
        <FormControl>
          <Input
            {...field}
            type={showPassword ? "text" : "password"}
            placeholder="Введите пароль"
            required
            className="h-12 rounded-2xl border-slate-200 bg-slate-50/80 px-4 pr-12 text-sm text-slate-900 shadow-none focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-blue-500/10"
          />
        </FormControl>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute right-2 top-1/2 h-8 w-8 -translate-y-1/2 rounded-xl text-slate-500 hover:bg-white hover:text-slate-700"
          onClick={() => setShowPassword((current) => !current)}
          aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
        >
          {showPassword ? (
            <EyeOffIcon className="h-4 w-4" />
          ) : (
            <EyeIcon className="h-4 w-4" />
          )}
        </Button>
      </div>

      <FormMessage className="mt-2 text-xs" />
    </FormItem>
  );
}

export default function ChangePassword({
  setIsPasswordForm,
}: {
  setIsPasswordForm: Dispatch<SetStateAction<boolean>>;
}) {
  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    mode: "onBlur",
    defaultValues: {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onPasswordSubmit = async (values: z.infer<typeof passwordSchema>) => {
    try {
      const res = await fetch("/api/auth/user/passwordChange", {
        method: "PUT",
        body: JSON.stringify({
          oldPassword: values.oldPassword,
          newPassword: values.newPassword,
        }),
        headers: {
          "Content-Type": "application/json",
        },
      });
      const data = await res.json();

      if (data.success) {
        toast.message("Пароль успешно изменен");
        passwordForm.reset();
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      console.error(
        error instanceof Error ? error.message : "неизвестная ошибка",
      );
      toast.error(
        `Ошибка изменения пароля: ${
          error instanceof Error ? error.message : "неизвестная ошибка"
        }`,
      );
    }
  };

  return (
    <Form {...passwordForm}>
      <form
        className="space-y-5"
        onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}
      >
        <div className="grid gap-4 rounded-[28px] border border-slate-200 bg-[linear-gradient(135deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))] p-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
              Безопасность
            </div>
            <h3 className="mt-3 text-xl font-semibold tracking-tight text-slate-950">
              Обновите пароль для входа
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Используйте сложный пароль с буквами разного регистра, цифрами и
              спецсимволами, чтобы защитить доступ к рабочему кабинету.
            </p>
          </div>

          <div className="rounded-[24px] border border-slate-200 bg-white/90 p-4 shadow-sm">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Рекомендация
            </div>
            <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <KeyRound className="h-4 w-4 text-emerald-600" />
              Не используйте пароль повторно
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-500">
              Новый пароль должен отличаться от старых и использоваться только
              для этого аккаунта.
            </p>
          </div>
        </div>

        <div className="grid gap-4">
          <FormField
            control={passwordForm.control}
            name="oldPassword"
            render={({ field }) => (
              <PasswordFieldCard
                field={field}
                label="Текущий пароль"
                hint="Нужен для подтверждения, что изменения вносит владелец аккаунта."
              />
            )}
          />

          <FormField
            control={passwordForm.control}
            name="newPassword"
            render={({ field }) => (
              <PasswordFieldCard
                field={field}
                label="Новый пароль"
                hint="Минимум 6 символов, включая заглавные, строчные буквы, цифры и спецсимвол."
              />
            )}
          />

          <FormField
            control={passwordForm.control}
            name="confirmPassword"
            render={({ field }) => (
              <PasswordFieldCard
                field={field}
                label="Подтверждение пароля"
                hint="Повторите новый пароль, чтобы избежать ошибок при вводе."
              />
            )}
          />
        </div>

        <div className="flex flex-col gap-4 rounded-[28px] border border-slate-200 bg-white p-4 shadow-[0_18px_40px_-34px_rgba(15,23,42,0.18)] lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="text-sm font-semibold text-slate-900">
              Сохраните новый пароль
            </div>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Кнопка станет активной после заполнения валидных данных во всех
              полях.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsPasswordForm(false)}
              className="h-12 rounded-2xl border-slate-200 px-6 text-sm text-slate-700"
            >
              Назад к профилю
            </Button>

            <Button
              type="submit"
              disabled={
                !passwordForm.formState.isDirty ||
                !passwordForm.formState.isValid
              }
              className="h-12 rounded-2xl px-6 text-sm"
            >
              Сохранить пароль
            </Button>
          </div>
        </div>
      </form>
    </Form>
  );
}

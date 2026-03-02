"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form";

import { login } from "@/lib/login";
import { useStore } from "@/store/store";

import TextInput from "../Inputs/TextInput/TextInput";
import PasswordInput from "../Inputs/PasswordInput/PasswordInput";

const formSchema = z.object({
  email: z.string().trim().email("Адрес электронной почты введён некорректно"),
  password: z.string().trim(),
});

type FormValues = z.infer<typeof formSchema>;

export default function LoginForm() {
  const router = useRouter();
  const { fetchProfileData } = useStore();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      const data = await login(values.email, values.password);

      if (data.success) {
        await fetchProfileData();
        form.reset();
        router.push("/settings/profile");
      } else {
        toast.error("Ошибка входа", {
          description: data.message,
        });
      }
    } catch (error) {
      console.error(error);
      toast.error("Ошибка логина");
    }
  };

  return (
    <FormProvider {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-5"
      >
        {/* Email */}
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <TextInput
              field={field}
              labelText="Почта"
              placeholder="you@company.com"
              required
            />
          )}
        />

        {/* Password */}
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

        {/* Options */}
        <div className="flex items-center justify-between text-sm text-slate-400">
          <label className="flex items-center gap-2">
            <Checkbox className="border-white/20 data-[state=checked]:bg-primary" />
            Запомнить сессию
          </label>

          <Link
            href="/reset-password"
            className="text-primary transition hover:text-primary/80"
            prefetch={false}
          >
            Забыли пароль?
          </Link>
        </div>

        {/* Divider */}
        <div className="relative my-2 flex items-center">
          <div className="h-px w-full bg-white/10" />
        </div>

        {/* Submit */}
        <Button
          type="submit"
          disabled={
            !!(form.formState.errors.email ||
              form.formState.errors.password)
          }
          className="
            mt-2 h-12 rounded-xl
            bg-gradient-to-r from-indigo-500 to-cyan-400
            text-sm font-medium text-white
            shadow-lg shadow-indigo-500/20
            transition hover:opacity-90
            focus:ring-2 focus:ring-indigo-400/40
          "
        >
          Войти в FIN Control
        </Button>

        {/* Register */}
        <p className="pt-2 text-center text-xs text-slate-500">
          Нет аккаунта?{" "}
          <Link
            href="/register"
            className="text-primary transition hover:text-primary/80"
          >
            Создать аккаунт
          </Link>
        </p>
      </form>
    </FormProvider>
  );
}

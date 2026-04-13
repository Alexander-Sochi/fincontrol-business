"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import PasswordInput from "../Inputs/PasswordInput/PasswordInput";
import TextInput from "../Inputs/TextInput/TextInput";
import PhoneInput from "../PhoneInput/PhoneInput";

import PersonalDataConsentPopup from "@/components/PrivacyPolicy/PersonalDataConsentPopup";
import PrivacyPolicyPopup from "@/components/PrivacyPolicy/PrivacyPolicy";
import { login } from "@/lib/login";
import {
  registrationApiToFormFieldMap,
  type RegistrationApiResponse,
  type RegistrationFormValues,
  registrationFormSchema,
} from "@/lib/registrationValidation";
import { transformPhoneNumber } from "@/lib/utils";
import { useStore } from "@/store/store";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Label } from "@/components/ui/label";

export default function Registration() {
  const router = useRouter();
  const { fetchProfileData } = useStore();

  const form = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationFormSchema),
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

  const applyServerErrors = (errors?: RegistrationApiResponse["errors"]) => {
    if (!errors) {
      return false;
    }

    let hasErrors = false;
    let firstField: keyof RegistrationFormValues | null = null;

    Object.entries(errors).forEach(([fieldName, message]) => {
      if (!message) {
        return;
      }

      const mappedField =
        registrationApiToFormFieldMap[
          fieldName as keyof typeof registrationApiToFormFieldMap
        ] ?? (fieldName as keyof RegistrationFormValues);

      form.setError(mappedField, {
        type: "server",
        message,
      });

      if (!firstField) {
        firstField = mappedField;
      }

      hasErrors = true;
    });

    if (firstField) {
      form.setFocus(firstField);
    }

    return hasErrors;
  };

  const onSubmit = async (values: RegistrationFormValues) => {
    try {
      form.clearErrors();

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

      const data = (await res.json().catch(() => null)) as
        | RegistrationApiResponse
        | null;

      if (!res.ok || !data?.success) {
        const hasFieldErrors = applyServerErrors(data?.errors);

        toast.error("Ошибка регистрации", {
          description:
            data?.message ??
            (hasFieldErrors
              ? "Исправьте подсвеченные поля и попробуйте снова"
              : "Не удалось создать аккаунт. Попробуйте ещё раз"),
        });
        return;
      }

      const loginData = await login(values.email, values.password);

      if (!loginData.success) {
        throw new Error("Ошибка автологина");
      }

      await fetchProfileData();
      form.reset();
      router.push("/settings/profile");
    } catch (error) {
      console.error(error);
      toast.error("Ошибка регистрации");
    }
  };

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-5"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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
              <PhoneInput field={field} labelText="Телефон" required />
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <TextInput
              field={field}
              labelText="Почта"
              placeholder="you@company.com"
              inputType="email"
              required
            />
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <PasswordInput field={field} labelText="Пароль" />
          )}
        />

        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <PasswordInput field={field} labelText="Повторите пароль" />
          )}
        />

        <FormField
          control={form.control}
          name="policy"
          render={({ field }) => (
            <FormItem className="pt-1">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4">
                <div className="flex items-start gap-3 text-sm text-slate-400">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      className="mt-0.5 border-white/20 data-[state=checked]:border-primary data-[state=checked]:bg-primary"
                    />
                  </FormControl>

                  <Label className="leading-relaxed text-slate-400">
                    Я принимаю{" "}
                    <PrivacyPolicyPopup className="h-auto px-0 py-0 text-sm text-primary hover:bg-transparent hover:text-primary/80" />{" "}
                    и{" "}
                    <PersonalDataConsentPopup className="h-auto px-0 py-0 text-sm text-primary hover:bg-transparent hover:text-primary/80" />
                  </Label>
                </div>
              </div>
              <FormMessage className="pt-1" />
            </FormItem>
          )}
        />

        <div className="relative my-2 flex items-center">
          <div className="h-px w-full bg-white/10" />
        </div>

        <Button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="h-12 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 text-sm font-medium text-white shadow-lg shadow-indigo-500/20 transition hover:opacity-90 focus:ring-2 focus:ring-indigo-400/40"
        >
          Создать аккаунт
        </Button>

        <p className="pt-2 text-center text-xs text-slate-500">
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
  );
}

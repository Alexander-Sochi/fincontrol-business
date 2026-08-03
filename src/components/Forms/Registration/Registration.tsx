"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  EyeIcon,
  EyeOffIcon,
  Info,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useState,
  type HTMLInputTypeAttribute,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import PhoneInput from "../PhoneInput/PhoneInput";

import PersonalDataConsentPopup from "@/components/PrivacyPolicy/PersonalDataConsentPopup";
import PrivacyPolicyPopup from "@/components/PrivacyPolicy/PrivacyPolicy";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/lib/login";
import {
  registrationApiToFormFieldMap,
  type RegistrationApiResponse,
  type RegistrationFormValues,
  registrationFormSchema,
} from "@/lib/registrationValidation";
import { cn, transformPhoneNumber } from "@/lib/utils";
import { useStore } from "@/store/store";

type TextFieldName = Exclude<keyof RegistrationFormValues, "policy">;
type FieldHintTone = "default" | "warn" | "success";

const russianEmailExamples = ["ivan@company.ru", "n.vishkina@blstcs.ru"];
const fieldErrorLabels: Record<keyof RegistrationFormValues, string> = {
  firstName: "Имя",
  lastName: "Фамилия",
  legalEntity: "Компания или ИП",
  phone: "Телефон",
  email: "Почта",
  password: "Пароль",
  confirmPassword: "Повтор пароля",
  policy: "Согласие",
};

function SectionTitle({
  step,
  title,
  description,
}: {
  step: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-sky-400/30 bg-sky-400/10 text-xs font-bold text-sky-200">
        {step}
      </span>
      <div>
        <h2 className="text-sm font-semibold text-white">{title}</h2>
        <p className="mt-1 text-xs leading-5 text-slate-400">{description}</p>
      </div>
    </div>
  );
}

function FieldHint({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: FieldHintTone;
}) {
  return (
    <div
      className={cn(
        "mt-2 flex items-start gap-2 rounded-xl px-3 py-2 text-xs leading-5",
        tone === "warn" &&
          "border border-amber-300/25 bg-amber-300/10 text-amber-100",
        tone === "success" &&
          "border border-emerald-300/25 bg-emerald-300/10 text-emerald-100",
        tone === "default" &&
          "border border-white/10 bg-white/[0.03] text-slate-400",
      )}
    >
      {tone === "warn" ? (
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      ) : tone === "success" ? (
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      ) : (
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />
      )}
      <span>{children}</span>
    </div>
  );
}

function PasswordChecklist({ password }: { password: string }) {
  const checks = [
    {
      label: "6-20 символов",
      passed: password.length >= 6 && password.length <= 20,
    },
    { label: "есть строчная буква", passed: /[a-z]/.test(password) },
    { label: "есть заглавная буква", passed: /[A-Z]/.test(password) },
    { label: "есть цифра", passed: /\d/.test(password) },
    {
      label: "есть спецсимвол, например ! или @",
      passed: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
    },
  ];

  return (
    <div className="mt-3 grid gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 sm:grid-cols-2">
      {checks.map((check) => (
        <div
          key={check.label}
          className={cn(
            "flex items-center gap-2 text-xs",
            password
              ? check.passed
                ? "text-emerald-200"
                : "text-slate-400"
              : "text-slate-500",
          )}
        >
          {check.passed ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <Circle className="h-4 w-4 shrink-0" />
          )}
          <span>{check.label}</span>
        </div>
      ))}
    </div>
  );
}

const getPhoneInputHint = (
  value: string,
): { tone: FieldHintTone; message: string } => {
  const digits = value.replace(/\D/g, "");

  if (!digits) {
    return {
      tone: "default",
      message:
        "Введите только 10 цифр после кода страны. Сам +7 или 8 набирать не нужно.",
    };
  }

  if (digits.length < 10) {
    return {
      tone: "warn",
      message: `Сейчас ${digits.length} из 10 цифр. Продолжайте вводить номер без +7.`,
    };
  }

  if (digits.length > 10) {
    return {
      tone: "warn",
      message:
        "Лишние цифры. Уберите +7 или 8 в начале, оставьте только 10 цифр номера.",
    };
  }

  return {
    tone: "success",
    message: "Номер заполнен: отправим его с кодом страны +7.",
  };
};

export default function Registration() {
  const router = useRouter();
  const { fetchProfileData } = useStore();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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

  const passwordValue = form.watch("password");
  const emailValue = form.watch("email");
  const phoneValue = form.watch("phone");
  const emailLooksLikeLogin =
    emailValue.trim().length > 0 && !emailValue.includes("@");
  const phoneInputHint = getPhoneInputHint(phoneValue);
  const visibleFormErrors = Object.entries(form.formState.errors)
    .map(([fieldName, error]) => {
      const message =
        typeof error?.message === "string" ? error.message : null;

      if (!message) {
        return null;
      }

      return {
        field:
          fieldErrorLabels[fieldName as keyof RegistrationFormValues] ??
          fieldName,
        message,
      };
    })
    .filter((item): item is { field: string; message: string } =>
      Boolean(item),
    );
  const shouldShowErrorSummary =
    form.formState.submitCount > 0 && visibleFormErrors.length > 0;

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
              : "Не удалось создать аккаунт. Попробуйте еще раз"),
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

  const onInvalidSubmit = () => {
    toast.error("Проверьте поля регистрации", {
      description: "Под каждым полем показано, что нужно исправить.",
    });
  };

  const renderTextField = ({
    name,
    label,
    placeholder,
    helper,
    type = "text",
    required = false,
    autoComplete,
    inputMode,
  }: {
    name: TextFieldName;
    label: string;
    placeholder: string;
    helper?: ReactNode;
    type?: HTMLInputTypeAttribute;
    required?: boolean;
    autoComplete?: string;
    inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
  }) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-sm font-semibold text-slate-100">
            {label}
            {required ? <span className="text-rose-300"> *</span> : null}
          </FormLabel>
          <FormControl>
            <Input
              {...field}
              value={typeof field.value === "string" ? field.value : ""}
              type={type}
              required={required}
              autoComplete={autoComplete}
              inputMode={inputMode}
              placeholder={placeholder}
              className={cn(
                "mt-2 h-12 rounded-2xl border-white/15 bg-white/[0.96] px-4 text-base text-slate-900 placeholder:text-slate-400 focus-visible:ring-sky-400",
                form.formState.errors[name] &&
                  "border-rose-300 bg-rose-50 focus-visible:ring-rose-300",
              )}
            />
          </FormControl>
          <FormMessage className="pt-1 text-xs text-rose-300" />
          {helper ? <FieldHint>{helper}</FieldHint> : null}
        </FormItem>
      )}
    />
  );

  const renderPasswordField = ({
    name,
    label,
    placeholder,
    isVisible,
    onToggle,
    autoComplete,
  }: {
    name: "password" | "confirmPassword";
    label: string;
    placeholder: string;
    isVisible: boolean;
    onToggle: () => void;
    autoComplete: string;
  }) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-sm font-semibold text-slate-100">
            {label} <span className="text-rose-300">*</span>
          </FormLabel>
          <div className="relative mt-2">
            <FormControl>
              <Input
                {...field}
                value={typeof field.value === "string" ? field.value : ""}
                type={isVisible ? "text" : "password"}
                required
                autoComplete={autoComplete}
                placeholder={placeholder}
                className={cn(
                  "h-12 rounded-2xl border-white/15 bg-white/[0.96] px-4 pr-12 text-base text-slate-900 placeholder:text-slate-400 focus-visible:ring-sky-400",
                  form.formState.errors[name] &&
                    "border-rose-300 bg-rose-50 focus-visible:ring-rose-300",
                )}
              />
            </FormControl>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1 h-10 w-10 rounded-xl text-slate-500 hover:bg-slate-100"
              onClick={onToggle}
              aria-label={isVisible ? "Скрыть пароль" : "Показать пароль"}
            >
              {isVisible ? (
                <EyeOffIcon className="h-5 w-5" />
              ) : (
                <EyeIcon className="h-5 w-5" />
              )}
            </Button>
          </div>
          <FormMessage className="pt-1 text-xs text-rose-300" />
        </FormItem>
      )}
    />
  );

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit, onInvalidSubmit)}
        className="flex flex-col gap-6"
      >
        <div className="rounded-2xl border border-sky-300/20 bg-sky-300/10 p-4 text-sm leading-6 text-sky-50">
          <div className="flex items-start gap-3">
            <Info className="mt-1 h-4 w-4 shrink-0 text-sky-200" />
            <div>
              <strong>Здесь создается аккаунт ФинТандем.</strong>
              <p className="mt-1 text-sky-100/80">
                Почта станет вашим логином для входа. Логины от 1С, банка,
                42Clouds или API сюда вводить не нужно.
              </p>
            </div>
          </div>
        </div>

        <section className="space-y-4">
          <SectionTitle
            step="1"
            title="Кто регистрируется"
            description="Укажите имя владельца аккаунта. Эти данные будут видны в профиле."
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {renderTextField({
              name: "firstName",
              label: "Имя",
              placeholder: "Иван",
              required: true,
              autoComplete: "given-name",
            })}

            {renderTextField({
              name: "lastName",
              label: "Фамилия",
              placeholder: "Иванов",
              required: true,
              autoComplete: "family-name",
            })}
          </div>

          {renderTextField({
            name: "legalEntity",
            label: "Компания или ИП",
            placeholder: "ИП Иванов И. И. или ООО ФинКонтроль",
            autoComplete: "organization",
            helper:
              "Можно указать юридическое лицо, ИП или рабочее название проекта. Поле можно оставить пустым, если компании еще нет.",
          })}
        </section>

        <section className="space-y-4">
          <SectionTitle
            step="2"
            title="Контакты для входа"
            description="Почта нужна для входа и восстановления доступа, телефон — для связи по аккаунту."
          />

          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <div>
                <PhoneInput field={field} labelText="Телефон" required />
                <FieldHint tone={phoneInputHint.tone}>
                  {phoneInputHint.message}
                </FieldHint>
              </div>
            )}
          />

          {renderTextField({
            name: "email",
            label: "Почта для входа",
            placeholder: russianEmailExamples[0],
            type: "email",
            required: true,
            autoComplete: "email",
            inputMode: "email",
            helper: (
              <>
                Нужен полный email с символом <span className="font-semibold">@</span>.
                Подойдет любой email в зоне .ru: {russianEmailExamples.join(", ")}.
              </>
            ),
          })}

          {emailLooksLikeLogin ? (
            <FieldHint tone="warn">
              Похоже, введен логин без <span className="font-semibold">@</span>.
              Для регистрации нужна почта, например {russianEmailExamples[0]}.
            </FieldHint>
          ) : null}
        </section>

        <section className="space-y-4">
          <SectionTitle
            step="3"
            title="Безопасность"
            description="Пароль нужен только для входа в ФинТандем. Не используйте пароль от 1С или банка."
          />

          {renderPasswordField({
            name: "password",
            label: "Пароль",
            placeholder: "Придумайте пароль",
            isVisible: showPassword,
            onToggle: () => setShowPassword((value) => !value),
            autoComplete: "new-password",
          })}

          <PasswordChecklist password={passwordValue} />

          {renderPasswordField({
            name: "confirmPassword",
            label: "Повторите пароль",
            placeholder: "Введите пароль еще раз",
            isVisible: showConfirmPassword,
            onToggle: () => setShowConfirmPassword((value) => !value),
            autoComplete: "new-password",
          })}
        </section>

        <FormField
          control={form.control}
          name="policy"
          render={({ field }) => (
            <FormItem className="pt-1">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4">
                <div className="flex items-start gap-3 text-sm text-slate-300">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      className="mt-0.5 border-white/25 data-[state=checked]:border-primary data-[state=checked]:bg-primary"
                    />
                  </FormControl>

                  <Label className="leading-relaxed text-slate-300">
                    Я принимаю{" "}
                    <PrivacyPolicyPopup className="h-auto px-0 py-0 text-sm text-primary hover:bg-transparent hover:text-primary/80" />{" "}
                    и{" "}
                    <PersonalDataConsentPopup className="h-auto px-0 py-0 text-sm text-primary hover:bg-transparent hover:text-primary/80" />
                  </Label>
                </div>
              </div>
              <FormMessage className="pt-1 text-xs text-rose-300" />
            </FormItem>
          )}
        />

        <div className="relative my-1 flex items-center">
          <div className="h-px w-full bg-white/10" />
        </div>

        {shouldShowErrorSummary ? (
          <div className="rounded-2xl border border-rose-300/25 bg-rose-300/10 p-4 text-sm leading-6 text-rose-50">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-1 h-4 w-4 shrink-0 text-rose-200" />
              <div>
                <strong>Проверьте данные перед регистрацией.</strong>
                <ul className="mt-2 space-y-1 text-rose-100/90">
                  {visibleFormErrors.map((error) => (
                    <li key={`${error.field}-${error.message}`}>
                      <span className="font-semibold">{error.field}:</span>{" "}
                      {error.message}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : null}

        <Button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="h-12 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 text-sm font-medium text-white shadow-lg shadow-indigo-500/20 transition hover:opacity-90 focus:ring-2 focus:ring-indigo-400/40 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {form.formState.isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Создаем аккаунт
            </>
          ) : (
            "Создать аккаунт"
          )}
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

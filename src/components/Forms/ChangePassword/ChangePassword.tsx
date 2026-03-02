import { Dispatch, SetStateAction } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";
import { toast } from "sonner";
import PasswordInput from "../Inputs/PasswordInput/PasswordInput";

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
        `Ошибка изменения пароля: ${error instanceof Error ? error.message : "неизвестная ошибка"}`,
      );
    }
  };

  return (
    <Form {...passwordForm}>
      <form
        className="max-w-screen-lg rounded-3xl bg-white sm:px-6 sm:py-8"
        onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}
      >
        <div className="mx-auto grid w-full auto-rows-auto grid-cols-1 gap-4 sm:grid-rows-3 sm:gap-6">
          <FormField
            control={passwordForm.control}
            name="oldPassword"
            render={({ field }) => (
              <PasswordInput field={field} labelText="Пароль*" />
            )}
          />
          <FormField
            control={passwordForm.control}
            name="newPassword"
            render={({ field }) => (
              <PasswordInput field={field} labelText="Новый пароль*" />
            )}
          />

          <FormField
            control={passwordForm.control}
            name="confirmPassword"
            render={({ field }) => (
              <PasswordInput
                field={field}
                labelText="Повторите новый пароль*"
              />
            )}
          />
        </div>

        <div className="mt-6 flex flex-wrap justify-between gap-6">
          <Button
            type="submit"
            variant="secondary"
            disabled={
              !passwordForm.formState.isDirty || !passwordForm.formState.isValid
            }
            className="h-14 rounded-3xl px-8 text-white"
            style={{ backgroundColor: '#287EFF', color: "white" }} 
          >
            Сохранить изменения 
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsPasswordForm(false)}
            className="h-14 cursor-pointer rounded-3xl px-8"
          >
            Отмена
          </Button>
        </div>
      </form>
    </Form>
  );
}

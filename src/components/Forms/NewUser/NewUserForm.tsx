"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStore } from "@/store/store";
import { toast } from "sonner";
import TextInput from "../Inputs/TextInput/TextInput";
import PasswordInput from "../Inputs/PasswordInput/PasswordInput";
import { registrationEmailSchema } from "@/lib/registrationValidation";

const schema = z.object({
  firstName: z.string().min(1, "Введите имя"),
  lastName: z.string().min(1, "Введите фамилию"),
  email: registrationEmailSchema,
  password: z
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
  role: z.string().min(1, "Выберите роль пользователя"),
});

export default function NewUserForm({
  setDialogOpen,
}: {
  setDialogOpen: (value: boolean) => void;
}) {
  const roles = useStore((store) => store.roles);
  const { fetchUsers } = useStore();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      role: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof schema>) => {
    try {
      const res = await fetch("/api/users/registration", {
        method: "POST",
        body: JSON.stringify(values),
      });
      const data: { success: boolean; message?: string } = await res.json();
      if (!data.success) {
        throw new Error(data.message || "неизвестная ошибка");
      }
      form.reset();
      setDialogOpen(false);
      await fetchUsers();
      toast.success("Пользователь успешно зарегистрирован");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "неизвестная ошибка";
      console.error("Ошибка при регистрации", message);
      toast.error(`Ошибка при регистрации: ${message}`);
    }
  };

  return (
    <Form {...form}>
      <form
        className="max-w-full rounded-3xl bg-white"
        onSubmit={form.handleSubmit(onSubmit)}
      >
        <div className="mx-auto flex w-full flex-col gap-6">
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
            name="email"
            render={({ field }) => (
              <TextInput
                field={field}
                labelText="Почта"
                placeholder="ivan@company.ru"
                inputType="email"
                required
              />
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <PasswordInput field={field} labelText="Пароль*" />
            )}
          />

          <FormField
            control={form.control}
            name="role"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between gap-3 rounded-2xl border p-[3px] pl-3.5 max-sm:flex-col max-sm:pr-3.5 sm:h-[60px] sm:items-center">
                  <FormLabel
                    htmlFor="role-select"
                    className="inline-block w-full min-w-24 flex-1 text-wrap text-base sm:w-min"
                  >
                    Роль*
                  </FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <SelectTrigger
                        id="role-select"
                        className="mt-0 h-full min-h-10 rounded-2xl border-none bg-gray-100 px-5 py-0 text-base text-gray-800 sm:max-w-80"
                      >
                        <SelectValue placeholder="Выберите роль" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {roles &&
                            roles.length > 0 &&
                            roles.map((role) => (
                              <SelectItem key={role} value={role}>
                                {role}
                              </SelectItem>
                            ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex gap-6">
          <Button
            type="submit"
            variant="secondary"
            disabled={!form.formState.isDirty || !form.formState.isValid}
            className="mt-6 h-14 rounded-3xl px-8 text-white"
          >
            Добавить пользователя
          </Button>
          {
            (JSON.stringify(form.formState.errors),
            form.formState.isValid,
            form.formState.isDirty)
          }
        </div>
      </form>
    </Form>
  );
}

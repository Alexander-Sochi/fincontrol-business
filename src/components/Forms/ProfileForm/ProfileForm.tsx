"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { InfoIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormField,
} from "@/components/ui/form";
import PhoneInput from "../PhoneInput/PhoneInput";
import { useStore } from "@/store/store";
import { toast } from "sonner";
import { transformNumberToPhone, transformPhoneNumber } from "@/lib/utils";
import ChangePassword from "../ChangePassword/ChangePassword";
import TextInput from "../Inputs/TextInput/TextInput";

const schema = z.object({
  firstName: z.string().min(1, "Введите имя"),
  lastName: z.string().min(1, "Введите фамилию"),
  legalEntity: z.string().optional(),
  phone: z
    .string()
    .refine(
      (value) => !value.includes("_"),
      "Номер телефона введён некорректно. Пожалуйста, заполните все цифры.",
    ),
});

export default function ProfileForm() {
  const [isPasswordForm, setIsPasswordForm] = useState(false);
  const { fetchProfileData } = useStore();
  const profileData = useStore((store) => store.profileData);

  useEffect(() => {
    if (profileData) {
      form.setValue("firstName", profileData.FirstName || "");
      form.setValue("lastName", profileData.LastName || "");
      form.setValue("legalEntity", profileData.CompanyName || "");
      form.setValue(
        "phone",
        profileData.PhoneNumber
          ? transformNumberToPhone(profileData.PhoneNumber)
          : "",
      );
    }
  }, [profileData]);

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
      const res = await fetch("/api/auth/user", {
        method: "PUT",
        body: JSON.stringify(body),
        headers: {
          "Content-Type": "application/json",
        },
      });
      const data = await res.json();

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
        `Ошибка изменения данных: ${error instanceof Error ? error.message : "неизвестная ошибка"}`,
      );
    }
  };

  const showPasswordForm = () => {
    setIsPasswordForm(!isPasswordForm);
  };

  return isPasswordForm ? (
    <ChangePassword setIsPasswordForm={setIsPasswordForm} />
  ) : (
    <Form {...form}>
      <form
        className="max-w-screen-lg rounded-3xl bg-white sm:mt-10 sm:px-6 sm:py-8"
        onSubmit={form.handleSubmit(onSubmit)}
      >
        <div className="grid-row-[auto] mx-auto grid w-full auto-rows-auto grid-cols-1 gap-6 md:grid-cols-2 md:grid-rows-2">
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
                labelText="Юр.лицо"
                placeholder="ИП Иванов И.И."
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
        </div>
        <div className="mt-6 flex flex-wrap justify-between gap-6">
       <Button
          type="submit"
          disabled={!form.formState.isDirty || !form.formState.isValid}
          className="
            h-12 rounded-2xl px-8 text-base font-medium
            transition-colors
            disabled:opacity-50
            disabled:cursor-not-allowed
          "
        >
          Сохранить изменения
        </Button>



          <Button
            type="button"
            variant="outline"
            onClick={showPasswordForm}
            className="h-14 cursor-pointer rounded-3xl px-8"
          >
            Изменить пароль
          </Button>
        </div>
        <div className="mt-4 flex items-center gap-3.5">
          <div className="flex h-[53px] items-center justify-center rounded-3xl bg-gray-100 px-[15px]">
            <InfoIcon fill="#287EFF" className="text-gray-100" />
          </div>
          <div>
            Для смены email для логина обратитесь в тех. поддержку{" "}
            <a
              href="mailto:pf1@werthebest.ru"
              className="font-bold text-primary underline"
            >
              pf1@werthebest.ru
            </a>
          </div>
        </div>
      </form>
    </Form>
  );
}

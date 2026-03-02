"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Form, FormField } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import TextInput from "../Inputs/TextInput/TextInput";

const formSchema = z.object({
  email: z.string().email("Адрес электронной почты введён некорректно"),
});

export default function PasswordReset() {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
    },
  });
const onSubmit = () => {
    form.reset();
};
  return (
    <Form {...form}>
      <form className="max-w-screen-sm" onSubmit={form.handleSubmit(onSubmit)}>
        <p className="mb-6">Новый пароль будет отправлен на указанную почту</p>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <TextInput
              field={field}
              labelText="Почта"
              placeholder="example@mail.ru"
              inputType="email"
            />
          )}
        />
        <Button
          type="submit"
          variant="default"
          disabled={
            form.formState.isValidating ||
            form.formState.isSubmitting ||
            !form.formState.isValid
          }
          className="mt-5 rounded-3xl px-8 py-5 text-white"
        >
          Сбросить пароль
        </Button>
      </form>
    </Form>
  );
}

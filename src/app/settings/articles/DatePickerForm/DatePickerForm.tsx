"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormItem, FormLabel } from "@/components/ui/form";
import DatePicker from "@/components/DatePicker/DatePicker";

const FormSchema = z.object({
  date: z.date({
    required_error: "Введите дату",
  }),
});

export default function DatePickerForm() {
  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
  });

  function onSubmit() {

  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex items-center gap-5"
      >
        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem className="flex items-center gap-2">
              <FormLabel>Дата:</FormLabel>
              <DatePicker field={field} />
            </FormItem>
          )}
        />
        <Button type="submit" className="h-12 rounded-3xl">
          Сформировать
        </Button>
      </form>
    </Form>
  );
}

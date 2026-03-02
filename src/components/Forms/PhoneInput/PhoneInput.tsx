"use client";

import { ControllerRenderProps, FieldPath, FieldValues } from "react-hook-form";
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import MaskedInput from "react-text-mask";

interface PhoneInputProps<TFieldValues extends FieldValues> {
  field: ControllerRenderProps<TFieldValues, FieldPath<TFieldValues>>;
  labelText: string;
  required?: boolean;
}

export default function PhoneInput<TFieldValues extends FieldValues>({
  field,
  labelText,
  required = false,
}: PhoneInputProps<TFieldValues>) {
  return (
    <FormItem>
      <div className="flex items-center rounded-2xl border p-[3px] pl-3.5 sm:h-[60px]">
        <FormLabel className="w-28 shrink-0 text-base">
          {labelText}
          {required && "*"}
        </FormLabel>

        <FormControl className="flex-1">
          <MaskedInput
            {...field}
            mask={[
              "(",
              /[1-9]/,
              /\d/,
              /\d/,
              ")",
              " ",
              /\d/,
              /\d/,
              /\d/,
              "-",
              /\d/,
              /\d/,
              "-",
              /\d/,
              /\d/,
            ]}
            placeholder="(000) 000-00-00"
            className="
              w-full h-full min-h-10
              rounded-2xl border-none
              bg-gray-100 px-5
              text-base text-gray-800
              placeholder:text-gray-400
              focus:outline-none
            "
          />
        </FormControl>
      </div>

      <FormMessage />
    </FormItem>
  );
}

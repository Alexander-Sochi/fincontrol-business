"use client";

import { ControllerRenderProps, FieldPath, FieldValues } from "react-hook-form";
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
  useFormField,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";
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
  const { error } = useFormField();

  return (
    <FormItem>
      <div
        className={cn(
          "flex items-center rounded-2xl border p-[3px] pl-3.5 sm:h-[60px]",
          error
            ? "border-rose-300/70 bg-rose-50/10"
            : "border-white/15 bg-white/[0.02]",
        )}
      >
        <FormLabel className="w-28 shrink-0 text-base leading-5 text-slate-100">
          <span>
            {labelText}
            {required ? <span className="text-rose-300"> *</span> : null}
          </span>
          <span className="mt-1 block text-xs font-normal text-slate-400">
            без +7
          </span>
        </FormLabel>

        <FormControl className="flex-1">
          <div
            className={cn(
              "flex h-full min-h-10 w-full items-center overflow-hidden rounded-2xl bg-white/[0.96]",
              error && "ring-1 ring-rose-300",
            )}
          >
            <span className="flex h-full min-h-10 items-center border-r border-slate-200 px-4 text-base font-semibold text-slate-800">
              +7
            </span>
            <MaskedInput
              {...field}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              aria-label="Номер телефона без +7"
              guide={false}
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
              placeholder="(999) 123-45-67"
              className={cn(
                "h-full min-h-10 w-full border-none bg-transparent px-4 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none",
                error && "text-rose-950 placeholder:text-rose-300",
              )}
            />
          </div>
        </FormControl>
      </div>

      <FormMessage className="text-xs text-rose-300" />
    </FormItem>
  );
}

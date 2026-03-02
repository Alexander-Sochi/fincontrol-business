"use client";

import { useState } from "react";
import { ControllerRenderProps, FieldPath, FieldValues } from "react-hook-form";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

interface PasswordInputProps<TFieldValues extends FieldValues> {
  field: ControllerRenderProps<TFieldValues, FieldPath<TFieldValues>>;
  labelText: string;
}

export default function PasswordInput<TFieldValues extends FieldValues>({
  field,
  labelText,
}: PasswordInputProps<TFieldValues>) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <FormItem>
      <div className="relative flex justify-between gap-3 rounded-2xl border p-[3px] pl-3.5 max-sm:flex-col max-sm:pr-3.5 sm:h-[60px] sm:items-center">
        <FormLabel className="inline-block min-w-24 flex-1 text-wrap text-base sm:w-min">
          {labelText}
        </FormLabel>
        <FormControl>
          <Input
            type={showPassword ? "text" : "password"}
            placeholder="*****"
            required
            className="mt-0 h-full min-h-10 rounded-2xl border-none bg-gray-100 px-5 py-0 text-base text-gray-800 sm:max-w-80"
            style={{ marginTop: "0" }}
            {...field}
          />
        </FormControl>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute bottom-1 right-3.5 px-2 py-1.5 hover:bg-transparent sm:-top-1 sm:right-0 sm:h-full"
          onClick={() => setShowPassword(!showPassword)}
          aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
        >
          {showPassword ? (
            <EyeOffIcon className="h-5 w-5 text-gray-500" />
          ) : (
            <EyeIcon className="h-5 w-5 text-gray-500" />
          )}
        </Button>
      </div>
      <FormMessage />
    </FormItem>
  );
}

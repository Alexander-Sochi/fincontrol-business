import { ControllerRenderProps, FieldPath, FieldValues } from "react-hook-form";
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

interface TextInputProps<TFieldValues extends FieldValues> {
  field: ControllerRenderProps<TFieldValues, FieldPath<TFieldValues>>;
  labelText: string;
  placeholder: string;
  inputType?: "text" | "email";
  required?: boolean;
}

export default function TextInput<TFieldValues extends FieldValues>({
  field,
  labelText,
  placeholder,
  inputType = "text",
  required = false,
}: TextInputProps<TFieldValues>) {
  return (
    <FormItem>
      <div className="flex items-baseline justify-between gap-3 rounded-2xl border p-[3px] pl-3.5 max-sm:flex-col max-sm:pr-3.5 sm:h-[60px] sm:items-center">
        <FormLabel className="inline-block min-w-24 flex-1 text-wrap text-base leading-5 sm:w-min">
          {labelText + (required ? "*" : "")}
        </FormLabel>
        <FormControl>
          <Input
            placeholder={placeholder}
            required={required}
            type={inputType}
            className="mt-0 h-full min-h-10 rounded-2xl border-none bg-gray-100 px-5 py-0 text-base text-gray-800 sm:max-w-80"
            style={{ marginTop: "0" }}
            {...field}
          />
        </FormControl>
      </div>
      <FormMessage />
    </FormItem>
  );
}

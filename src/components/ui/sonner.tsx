"use client";

import type { ComponentProps, ReactNode } from "react";
import { isValidElement } from "react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, toast, type ExternalToast } from "sonner";

import { useNotificationStore } from "@/store/notificationStore";

type ToasterProps = ComponentProps<typeof Sonner>;

type PatchedToast = typeof toast & {
  __fincontrolErrorPatched?: boolean;
};

const getTextFromNode = (value: ReactNode | Error | unknown): string => {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim();
  }

  if (value instanceof Error) {
    return value.message.trim();
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => getTextFromNode(item))
      .filter(Boolean)
      .join(" ")
      .trim();
  }

  if (isValidElement(value)) {
    return getTextFromNode(
      (value.props as {
        children?: ReactNode;
      }).children,
    );
  }

  return "";
};

const patchErrorToasts = () => {
  const patchedToast = toast as PatchedToast;

  if (patchedToast.__fincontrolErrorPatched) {
    return;
  }

  const originalError = toast.error.bind(toast);

  patchedToast.error = ((message: ReactNode, data?: ExternalToast) => {
    const title = getTextFromNode(message) || "Ошибка";
    const description = getTextFromNode(data?.description);

    useNotificationStore.getState().addErrorNotification({
      title,
      description: description || undefined,
    });

    return originalError(message, data);
  }) as typeof toast.error;

  patchedToast.__fincontrolErrorPatched = true;
};

patchErrorToasts();

const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme = "dark" } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme as ToasterProps["theme"]}
      position="bottom-right"
      expand
      closeButton
      visibleToasts={4}
      offset={20}
      gap={12}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast: `
            group toast
            relative overflow-hidden
            rounded-[20px]
            border
            text-white
            backdrop-blur-2xl
            px-4 py-4
            gap-3
            shadow-[0_18px_40px_rgba(3,10,25,0.42)]
            transition-all duration-300

            border-[#22365f]
            bg-[linear-gradient(135deg,rgba(7,18,40,0.98)_0%,rgba(10,25,52,0.97)_45%,rgba(13,31,63,0.96)_100%)]

            before:absolute before:inset-x-0 before:top-0 before:h-px
            before:bg-gradient-to-r before:from-transparent before:via-[#67b7ff]/50 before:to-transparent

            after:absolute after:-right-10 after:-top-10 after:h-28 after:w-28
            after:rounded-full after:bg-[#3b82f6]/10 after:blur-3xl
          `,
          title: `
            text-[14px] font-semibold tracking-[-0.01em]
            text-slate-50
          `,
          description: `
            text-[13px] leading-5
            text-slate-300
          `,
          icon: `
            text-[#7cc7ff]
          `,
          actionButton: `
            !h-9
            !rounded-xl
            !border !border-[#3f6ed8]
            !bg-[linear-gradient(135deg,#2f6fed_0%,#2563eb_100%)]
            !px-4
            !text-[12px]
            !font-semibold
            !text-white
            !shadow-[0_8px_18px_rgba(37,99,235,0.35)]
            transition-all duration-200
            hover:!scale-[1.02]
            hover:!shadow-[0_10px_22px_rgba(37,99,235,0.42)]
            active:!scale-[0.98]
          `,
          cancelButton: `
            !h-9
            !rounded-xl
            !border !border-white/10
            !bg-white/[0.05]
            !px-4
            !text-[12px]
            !font-medium
            !text-slate-200
            transition-all duration-200
            hover:!bg-white/[0.09]
            hover:!text-white
          `,
          closeButton: `
            !h-8
            !w-8
            !rounded-full
            !border !border-white/10
            !bg-white/[0.05]
            !text-slate-400
            transition-all duration-200
            hover:!bg-white/[0.10]
            hover:!text-white
          `,

          success: `
            !border-[#1f5b46]
            !bg-[linear-gradient(135deg,rgba(6,18,36,0.98)_0%,rgba(7,32,38,0.98)_45%,rgba(10,49,39,0.98)_100%)]
            before:!bg-gradient-to-r before:!from-transparent before:!via-emerald-400/60 before:!to-transparent
            after:!bg-emerald-400/12
          `,
          error: `
            !border-[#5c2632]
            !bg-[linear-gradient(135deg,rgba(8,18,38,0.98)_0%,rgba(34,16,30,0.98)_45%,rgba(57,16,25,0.98)_100%)]
            before:!bg-gradient-to-r before:!from-transparent before:!via-rose-400/60 before:!to-transparent
            after:!bg-rose-400/12
          `,
          warning: `
            !border-[#5f4722]
            !bg-[linear-gradient(135deg,rgba(8,18,38,0.98)_0%,rgba(34,24,14,0.98)_45%,rgba(53,36,12,0.98)_100%)]
            before:!bg-gradient-to-r before:!from-transparent before:!via-amber-300/60 before:!to-transparent
            after:!bg-amber-300/12
          `,
          info: `
            !border-[#244a73]
            !bg-[linear-gradient(135deg,rgba(7,18,40,0.98)_0%,rgba(9,28,52,0.98)_45%,rgba(11,40,67,0.98)_100%)]
            before:!bg-gradient-to-r before:!from-transparent before:!via-sky-400/60 before:!to-transparent
            after:!bg-sky-400/12
          `,
        },
      }}
      {...props}
    />
  );
};

export { Toaster };

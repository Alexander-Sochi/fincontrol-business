"use client";

import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { isValidElement } from "react";
import { useTheme } from "next-themes";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  XCircle,
} from "lucide-react";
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

const toasterStyle = {
  "--width": "min(390px, calc(100vw - 32px))",
} as CSSProperties;

const Toaster = ({ style, ...props }: ToasterProps) => {
  const { resolvedTheme = "dark" } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme as ToasterProps["theme"]}
      position="bottom-right"
      expand
      closeButton
      visibleToasts={5}
      offset={24}
      gap={14}
      className="toaster group"
      style={{ ...toasterStyle, ...style }}
      icons={{
        success: (
          <CheckCircle2 className="h-[18px] w-[18px]" strokeWidth={2.4} />
        ),
        error: <XCircle className="h-[18px] w-[18px]" strokeWidth={2.4} />,
        warning: (
          <AlertTriangle className="h-[18px] w-[18px]" strokeWidth={2.4} />
        ),
        info: <Info className="h-[18px] w-[18px]" strokeWidth={2.4} />,
        loading: <Loader2 className="h-[18px] w-[18px] animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          toast: `
            group toast
            relative
            min-h-[72px]
            overflow-visible
            rounded-[18px]
            border border-l-[5px]
            border-slate-200/90 border-l-sky-500
            bg-white/95
            px-4 py-4 pr-5
            text-slate-900
            backdrop-blur-xl
            gap-3.5
            shadow-[0_18px_46px_-28px_rgba(15,23,42,0.38),0_10px_24px_-20px_rgba(37,99,235,0.35)]
            ring-1 ring-slate-950/[0.03]
            transition-all duration-300
          `,
          title: `
            text-[14px] font-bold leading-5
            text-slate-900
          `,
          description: `
            mt-0.5
            text-[13px] leading-5
            text-slate-500
          `,
          icon: `
            !m-0
            !h-9 !w-9
            !items-center !justify-center
            rounded-full border
            border-sky-100
            bg-sky-50
            text-sky-600
          `,
          actionButton: `
            !h-9
            !rounded-[12px]
            !border !border-blue-500
            !bg-blue-600
            !px-4
            !text-[12px]
            !font-semibold
            !text-white
            !shadow-[0_10px_18px_-12px_rgba(37,99,235,0.9)]
            transition-all duration-200
            hover:!border-blue-600
            hover:!bg-blue-700
            active:!scale-[0.98]
          `,
          cancelButton: `
            !h-9
            !rounded-[12px]
            !border !border-slate-200
            !bg-white
            !px-4
            !text-[12px]
            !font-semibold
            !text-slate-600
            !shadow-sm
            transition-all duration-200
            hover:!border-slate-300
            hover:!bg-slate-50
            hover:!text-slate-900
          `,
          closeButton: `
            !h-5
            !w-5
            !-translate-x-1/2
            !-translate-y-1/2
            !rounded-full
            !border !border-slate-200
            !bg-white
            !text-slate-400
            !shadow-sm
            transition-all duration-200
            hover:!border-slate-300
            hover:!bg-slate-50
            hover:!text-slate-700
          `,

          success: `
            !border-emerald-100 !border-l-emerald-500
            !bg-white/95
          `,
          error: `
            !border-rose-100 !border-l-rose-500
            !bg-white/95
          `,
          warning: `
            !border-amber-100 !border-l-amber-500
            !bg-white/95
          `,
          info: `
            !border-sky-100 !border-l-sky-500
            !bg-white/95
          `,
        },
      }}
      {...props}
    />
  );
};

export { Toaster };

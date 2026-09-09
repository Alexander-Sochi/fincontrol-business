import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DDSReportErrorState({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="m-3 rounded-[20px] border border-slate-200 bg-slate-50 px-4 py-10 text-center"
    >
      <AlertCircle className="mx-auto mb-3 h-6 w-6 text-slate-500" />
      <h3 className="text-lg font-semibold text-slate-900">
        Не удалось загрузить отчёт ДДС
      </h3>
      <p className="mt-2 text-sm text-slate-500">
        Данные за выбранный период недоступны. Попробуйте загрузить отчёт ещё
        раз.
      </p>
      <Button
        type="button"
        variant="outline"
        className="mt-4 rounded-xl"
        onClick={onRetry}
      >
        Повторить загрузку
      </Button>
    </div>
  );
}

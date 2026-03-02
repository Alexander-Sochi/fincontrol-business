import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {OperationalCategory 
} from "@/types/types";


export default function OperationalDetailsModal({
  isOpen,
  onClose,
  title,
  data,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
data: OperationalCategory[];

}) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl p-0 overflow-hidden rounded-2xl shadow-2xl">
        {/* ===== HEADER ===== */}
        <DialogHeader className="relative px-8 py-6 bg-gradient-to-br from-slate-50 via-white to-slate-100 border-b">
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.08),_transparent_60%)]" />

          <DialogTitle className="relative z-10 text-2xl font-semibold tracking-tight text-slate-900">
            {title}
          </DialogTitle>

          <p className="relative z-10 mt-2 text-sm text-slate-500">
            Детализация операций по категориям, статьям и датам
          </p>
        </DialogHeader>

        {/* ===== CONTENT ===== */}
        <div className="px-8 py-6 max-h-[72vh] overflow-y-auto space-y-8 bg-slate-50/40">
          {data.map((category, i) => (
            <div
              key={i}
              className="rounded-2xl bg-white border shadow-sm hover:shadow-md transition-shadow"
            >
              {/* CATEGORY HEADER */}
              <div className="px-6 py-5 rounded-t-2xl bg-gradient-to-b from-slate-50 to-white border-b">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-slate-800 tracking-tight">
                    {category.categoryName}
                  </h3>

                  <Badge
                    variant="secondary"
                    className="text-xs px-3 py-1 rounded-full"
                  >
                    {category.articles.length} статей
                  </Badge>
                </div>
              </div>

              {/* ARTICLES */}
              <div className="divide-y">
                {category.articles.map((article) => {
                  const total = article.result.reduce(
                    (sum, r) => sum + r.paymentAmount,
                        0
                    );

                  return (
                    <div
                      key={article.id}
                      className="px-6 py-5 transition-colors hover:bg-slate-50"
                    >
                      {/* ARTICLE HEADER */}
                      <div className="flex items-start justify-between gap-4 mb-4">
                        <div>
                          <div className="text-base font-medium text-slate-800">
                            {article.name}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">
                            Операции по статье
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-xs uppercase tracking-wide text-slate-400">
                            Итого
                          </div>
                          <div className="text-lg font-semibold tabular-nums text-slate-900">
                            {formatCurrency(total)}
                          </div>
                        </div>
                      </div>

                      {/* PAYMENTS */}
                      <div className="space-y-2">
                        {article.result.map((r, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between rounded-xl border bg-white px-4 py-3 text-sm shadow-[0_1px_0_0_rgba(15,23,42,0.04)] hover:bg-slate-50 transition-colors"
                          >
                            <div className="flex flex-col">
                              <span className="text-slate-600">
                                {r.paymentDate}
                              </span>
                              <span className="text-xs text-slate-400">
                                Дата операции
                              </span>
                            </div>

                            <span className="font-medium tabular-nums text-slate-800">
                              {formatCurrency(r.paymentAmount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {data.length === 0 && (
            <div className="flex flex-col items-center justify-center py-24 text-slate-400">
              <div className="text-lg font-medium mb-2">
                Нет данных
              </div>
              <div className="text-sm">
                За выбранный период операции отсутствуют
              </div>
            </div>
          )}
        </div>

        {/* ===== FOOTER ===== */}
        <div className="px-8 py-4 border-t bg-white">
          <div className="flex justify-between text-xs text-slate-400">
            <span>Финансовая аналитика</span>
            <span>Данные обновлены автоматически</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

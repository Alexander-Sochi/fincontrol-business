"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import {
  ReportHero,
  ReportMetricCard,
  ReportMetricsGrid,
  ReportPill,
} from "@/components/Reports/FintechReportChrome";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useStore } from "@/store/store";
import AddNewUserBtn from "./Buttons/AddNewUserBtn";
import ChangeAccessBtn from "./Buttons/ChangeAccessBtn";
import ChangeRoleBtn from "./Buttons/ChangeRoleBtn";
import {
  Building2,
  ClipboardCheck,
  ClipboardCopy,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";

const employeeListColumns = ["Имя", "Email", "Роль", "", ""];

export default function Users() {
  const { users } = useStore((store) => store);
  const { fetchUsers, fetchRoles } = useStore();

  const [companyId, setCompanyId] = useState<string | null>(null);
  const [companyName, setCompanyName] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const getData = async () => {
      await fetchUsers();
      await fetchRoles();

      try {
        const res = await fetch("/api/auth/user");
        const json = await res.json();
        if (json.success && json.data?.CompanyName) {
          setCompanyName(json.data.CompanyName);
        }
        if (json.success && json.data?.CompanyId) {
          setCompanyId(json.data.CompanyId);
        }
      } catch (err) {
        console.error("Ошибка получения данных компании:", err);
      }
    };

    void getData();
  }, [fetchRoles, fetchUsers]);

  const handleCopy = async () => {
    if (!companyId) return;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(companyId);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = companyId;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }

      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error("Ошибка при копировании companyId:", e);
      toast.error(
        "Не удалось скопировать Company ID. Пожалуйста, попробуйте еще раз.",
      );
    }
  };

  const usersCount = users?.length ?? 0;
  const activeUsersCount = users?.filter((user) => user.IsActive).length ?? 0;

  return (
    <div className="space-y-5 pb-10 pt-4 min-[1366px]:space-y-6">
      <div className="flex justify-end">
        <InstructionsButton />
      </div>

      <ReportHero
        eyebrow="Пользователи и доступы"
        title="Команда компании"
        description="Управляйте пользователями, ролями и параметрами доступа в одном разделе администрирования."
        pills={
          <>
            <ReportPill
              icon={<Building2 className="h-4 w-4" />}
              label={companyName ? `Компания: ${companyName}` : "Компания"}
            />
            <ReportPill
              icon={<UsersRound className="h-4 w-4" />}
              label={`Сотрудников: ${usersCount}`}
              accent="blue"
            />
          </>
        }
      />

      <ReportMetricsGrid>
        <ReportMetricCard
          label="Всего сотрудников"
          value={String(usersCount)}
          description="Пользователи, зарегистрированные в аккаунте компании."
          icon={<UsersRound className="h-5 w-5" />}
          tone="blue"
        />
        <ReportMetricCard
          label="Активные доступы"
          value={String(activeUsersCount)}
          description="Сотрудники, у которых сейчас есть доступ к системе."
          icon={<ShieldCheck className="h-5 w-5" />}
          tone="emerald"
        />
        <ReportMetricCard
          label="Company ID"
          value={companyId ? "Скрыт" : "Недоступен"}
          description="Идентификатор компании для подключения сотрудников и интеграций."
          icon={<Building2 className="h-5 w-5" />}
          tone="amber"
        />
      </ReportMetricsGrid>

      <div className="grid gap-6">
        <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
          <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))] px-4 py-5 sm:px-5 sm:py-6 min-[1366px]:px-6">
            <Badge className="rounded-full border-blue-200 bg-blue-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-blue-700">
              Компания
            </Badge>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
              Реквизиты и доступ
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Проверьте данные о компании, сохраните Company ID для подключения
              новых пользователей и интеграций.
            </p>
          </div>

          <div className="p-3.5 sm:p-5 min-[1366px]:p-6">
            <div className="rounded-[26px] border border-slate-200 bg-white shadow-[0_18px_50px_-40px_rgba(15,23,42,0.24)]">
              <Table className="min-w-[780px] min-[1366px]:min-w-[880px] overflow-hidden text-sm">
                <TableHeader className="text-left">
                  <TableRow className="border-b border-slate-200 bg-slate-50/80 text-sm text-slate-500 hover:bg-slate-50/80">
                    <TableHead className="px-4 py-4 font-semibold">
                      Название компании
                    </TableHead>
                    <TableHead className="px-4 py-4 font-semibold">
                      ID компании
                    </TableHead>
                    <TableHead className="px-4 py-4 font-semibold">
                      Действие
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow className="border-t border-slate-100 hover:bg-transparent">
                    <TableCell className="px-4 py-4 text-base font-medium text-slate-900">
                      {companyName ?? "Загрузка..."}
                    </TableCell>
                    <TableCell className="break-all px-4 py-4 font-mono text-sm text-slate-700">
                      {companyId ?? "Загрузка..."}
                    </TableCell>
                    <TableCell className="px-4 py-4">
                      <button
                        onClick={handleCopy}
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                      >
                        {copied ? (
                          <>
                            <ClipboardCheck className="h-4 w-4" />
                            Скопировано
                          </>
                        ) : (
                          <>
                            <ClipboardCopy className="h-4 w-4" />
                            Скопировать
                          </>
                        )}
                      </button>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden rounded-[32px] border border-slate-200 bg-white/95 shadow-[0_30px_80px_-55px_rgba(15,23,42,0.36)] backdrop-blur">
          <div className="border-b border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.12),_transparent_58%),linear-gradient(180deg,rgba(248,250,252,0.9),rgba(255,255,255,0.98))] px-4 py-5 sm:px-5 sm:py-6 min-[1366px]:px-6">
            <div className="flex flex-col gap-4 min-[1366px]:flex-row min-[1366px]:items-start min-[1366px]:justify-between">
              <div>
                <Badge className="rounded-full border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-emerald-700">
                  Сотрудники
                </Badge>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                  Управление командой
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Добавляйте новых сотрудников, назначайте роли и управляйте
                  доступом к разделам.
                </p>
              </div>

              <AddNewUserBtn />
            </div>
          </div>

          <div className="p-3.5 sm:p-5 min-[1366px]:p-6">
            {users ? (
              <div className="rounded-[26px] border border-slate-200 bg-white shadow-[0_18px_50px_-40px_rgba(15,23,42,0.24)]">
                <Table className="min-w-[780px] min-[1366px]:min-w-[880px] overflow-hidden text-sm">
                  <TableHeader className="text-left">
                    <TableRow className="border-b border-slate-200 bg-slate-50/80 text-sm text-slate-500 hover:bg-slate-50/80">
                      {employeeListColumns.map((header, index) => (
                        <TableHead
                          key={index}
                          className="px-4 py-4 font-semibold"
                        >
                          {header}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user, index) => (
                      <TableRow
                        key={index}
                        className="border-t border-slate-100 transition hover:bg-slate-50/80"
                      >
                        <TableCell className="px-4 py-4 text-slate-900">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                              <UserRound className="h-4 w-4" />
                            </div>
                            <div className="font-medium">
                              {user.FirstName + " " + user.LastName}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-4 text-slate-700">
                          {user.Email}
                        </TableCell>
                        <TableCell className="px-4 py-4 text-slate-700">
                          {user.Roles.join(" ")}
                        </TableCell>
                        <TableCell className="px-4 py-4 text-slate-800">
                          <ChangeRoleBtn
                            userEmail={user.Email}
                            role={user.Roles.join(" ")}
                            isActive={user.IsActive}
                          />
                        </TableCell>
                        <TableCell className="px-4 py-4 text-slate-800">
                          <ChangeAccessBtn
                            isActive={user.IsActive}
                            role={user.Roles.join(" ")}
                            userEmail={user.Email}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <>
                <Skeleton className="my-3 h-10 w-full" />
                <Skeleton className="my-3 h-10 w-full" />
                <Skeleton className="my-3 h-10 w-full" />
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

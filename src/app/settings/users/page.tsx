"use client";

import { useEffect, useState } from "react";
import Heading from "@/components/Heading/Heading";
import { Card } from "@/components/ui/card";
import ChangeRoleBtn from "./Buttons/ChangeRoleBtn";
import ChangeAccessBtn from "./Buttons/ChangeAccessBtn";
import AddNewUserBtn from "./Buttons/AddNewUserBtn";
import { useStore } from "@/store/store";
import { Skeleton } from "@/components/ui/skeleton";
import { ClipboardCopy, ClipboardCheck } from "lucide-react";

const EmployeeListColumns = ["Имя", "Почта", "Роль", "", ""];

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
        console.error("Ошибка получения companyId:", err);
      }
    };

    getData();
  }, []);

  const handleCopy = async () => {
  if (!companyId) return;

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(companyId);
    } else {
      const textArea = document.createElement('textarea');
      textArea.value = companyId;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }

    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  } catch (e) {
    console.error("Ошибка при копировании companyId:", e);
    alert("Не удалось скопировать. Попробуйте вручную.");
  }
};
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <Heading text="Информация о компании" headingLvl={2} />
      </div>

      <Card className="mt-5 rounded-3xl bg-white p-4">
        <div className="mt-4">
          <table className="min-w-full rounded overflow-hidden">
            <thead className="text-left">
              <tr>
                <th className="px-4 py-2 font-semibold text-gray-600">Название компании</th>
                <th className="px-4 py-2 font-semibold text-gray-600">Id компании</th>
                <th className="px-4 py-2 font-semibold text-gray-600">Действие</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t">
                 <td className="px-4 py-3 text-gray-800 text-lg font-medium">{companyName}</td>
                <td className="px-4 py-3 font-mono text-black-600 break-all">{companyId}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white text-xs px-3 py-1.5 rounded-md transition"
                  >
                    {copied ? (
                      <>
                        <ClipboardCheck className="w-4 h-4" />
                        Скопировано
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="w-4 h-4" />
                        Скопировать
                      </>
                    )}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <div className="flex flex-wrap items-baseline justify-between gap-4 mt-8">
        <Heading text="Подключенные сотрудники" headingLvl={2} />
        <AddNewUserBtn />
      </div>

      <Card className="mt-5 rounded-3xl bg-white p-4">
        <div className="mt-4">
          {users ? (
            <table className="min-w-full rounded overflow-hidden">
              <thead className="text-left">
                <tr>
                  {EmployeeListColumns.map((header, index) => (
                    <th key={index} className="px-4 py-2 font-semibold text-gray-600">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((user, index) => (
                  <tr key={index} className="border-t">
                    <td className="px-4 py-3 text-gray-800">{user.FirstName + " " + user.LastName}</td>
                    <td className="px-4 py-3 text-gray-800">{user.Email}</td>
                    <td className="px-4 py-3 text-gray-800">{user.Roles.join(" ")}</td>
                    <td className="px-4 py-3 text-gray-800">
                      <ChangeRoleBtn
                        
                        userEmail={user.Email}
                        role={user.Roles.join(" ")}
                        isActive={user.IsActive}
                
                      />
                    </td>
                    <td className="px-4 py-3 text-gray-800">
                      <ChangeAccessBtn
                        isActive={user.IsActive}
                        role={user.Roles.join(" ")}
                        userEmail={user.Email}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
  );
}
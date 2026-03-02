"use client";

import { LockOpenIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";
import { useStore } from "@/store/store";

export default function ChangeAccessBtn({
  isActive,
  role,
  userEmail,
}: {
  isActive: boolean;
  role: string;
  userEmail: string;
}) {
  const [isUserActive, setIsUserActive] = useState(isActive);
  const [isLoading, setIsLoading] = useState(false);
  const { fetchUsers } = useStore();

  const handleClick = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/users", {
        method: "PUT",
        body: JSON.stringify({
          email: userEmail,
          role: role,
          isActive: !isUserActive,
        }),
        headers: {
          "Content-Type": "application/json",
        },
      });
      const data = await res.json();

      if (data.success) {
        setIsUserActive(!isUserActive);
        await fetchUsers();
        toast.message(`Доступ пользователя "${userEmail}" успешно изменен`);
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "неизвестная ошибка";
      console.error("Ошибка изменения доступа: ", message);
      toast.error(`Ошибка изменения доступа: ${message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      variant="outline"
      onClick={handleClick}
      disabled={isLoading}
      className={`h-12 rounded-3xl border-none bg-transparent text-base ${isUserActive ? "text-slate-500" : "text-secondary"} shadow-none`}
    >
      {isUserActive ? (
        <X size={10} strokeWidth={2} className="mr-1" />
      ) : (
        <LockOpenIcon size={10} strokeWidth={2} className="mr-1" />
      )}
      <span>{isUserActive ? "Закрыть доступ" : "Открыть доступ"} </span>
    </Button>
  );
}

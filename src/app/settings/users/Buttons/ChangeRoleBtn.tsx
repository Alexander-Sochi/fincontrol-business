"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useStore } from "@/store/store";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function ChangeRoleBtn({
  userEmail,
  role,
  isActive,
}: {
  userEmail: string;
  role: string;
  isActive: boolean;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const roles = useStore((state) => state.roles);
  const { fetchUsers } = useStore();

  const handleRoleChange = async (value: string) => {
    if (role === value) return;

    try {
      setIsLoading(true);
      const res = await fetch("/api/users", {
        method: "PUT",
        body: JSON.stringify({
          email: userEmail,
          role: value,
          isActive,
        }),
        headers: {
          "Content-Type": "application/json",
        },
      });
      const data = await res.json();

      if (data.success) {
        await fetchUsers();
        toast.message(`Роль пользователя "${userEmail}" успешно изменена`);
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "неизвестная ошибка";
      console.error("Ошибка изменения роли: ", message);
      toast.error(`Ошибка изменения роли: ${message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Select disabled={isLoading} onValueChange={handleRoleChange}>
      <SelectTrigger className="h-12 rounded-3xl border border-primary bg-transparent text-base text-primary">
        <SelectValue placeholder="Поменять роль" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {roles &&
            roles.length > 0 &&
            roles?.map((role) => (
              <SelectItem key={role} value={role}>
                {role}
              </SelectItem>
            ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

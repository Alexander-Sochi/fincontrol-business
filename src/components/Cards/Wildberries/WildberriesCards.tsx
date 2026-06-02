"use client";

import { ApiKeysDataWb } from "@/types/types";
import { ApiKeyCard } from "@/components/Cards/ApiKeyCard";

interface Props {
  data: ApiKeysDataWb[];
  onDeleteKey: (id: string) => void;
  onChange: (id: string, field: keyof ApiKeysDataWb, value: string) => void;
}

export default function WildberriesCards({
  data,
  onDeleteKey,
  onChange,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 2xl:grid-cols-3">
      {data.map((item) => (
        <ApiKeyCard<keyof ApiKeysDataWb>
          key={item.id}
          id={item.id}
          cardTitle={item.name || "Wildberries"}
          onDelete={onDeleteKey}
          onChange={onChange}
          fields={[
            {
              key: "name",
              label: "Именование",
              value: item.name,
              placeholder: "Название ключа",
            },
            {
              key: "token",
              label: "Ключ доступа",
              value: item.token,
              placeholder: "Введите ключ Wildberries",
            },
          ]}
        />
      ))}
    </div>
  );
}

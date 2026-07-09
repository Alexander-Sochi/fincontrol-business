"use client";

import { ApiKeysDataOzon } from "@/types/types";
import { ApiKeyCard } from "@/components/Cards/ApiKeyCard";

interface Props {
  data: ApiKeysDataOzon[];
  onDeleteKey: (id: string) => void;
  onAcceptChange: (
    id: string,
    field: keyof ApiKeysDataOzon,
    value: string,
  ) => void;
}

export default function OzonCards({
  data,
  onDeleteKey,
  onAcceptChange,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 2xl:grid-cols-3">
      {data.map((item) => (
        <ApiKeyCard<keyof ApiKeysDataOzon>
          key={item.id}
          id={item.id}
          cardTitle={item.name || "Ozon"}
          onDelete={onDeleteKey}
          onChange={onAcceptChange}
          fields={[
            {
              key: "name",
              label: "Именование",
              value: item.name ?? "",
            },
            {
              key: "clientId",
              label: "Номер кабинета",
              value: item.clientId,
            },
            {
              key: "key",
              label: "Ключ доступа",
              value: item.key,
            },
          ]}
        />
      ))}
    </div>
  );
}

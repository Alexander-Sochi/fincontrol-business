"use client";

import { useEffect, useState } from "react";
import { ApiKeysDataOzon } from "@/types/types";
import { fetchApiKeysOzonData, sendApiKeysOzonData } from "@/lib/apiKeysOzon";
import { ApiKeyCard } from "@/components/Cards/ApiKeyCard";

/* =======================
   🔧 НОРМАЛИЗАЦИЯ
======================= */
function normalizeOzon(item: ApiKeysDataOzon): ApiKeysDataOzon {
  return {
    id: item.id,
    name: item.name ?? "",
    key:
      "key" in item
        ? (item.key ?? "")
        : "apiKey" in item
          ? ((item as { apiKey?: string }).apiKey ?? "")
          : "",
    clientId:
      "clientId" in item
        ? (item.clientId ?? "")
        : "client_id" in item
          ? ((item as { client_id?: string }).client_id ?? "")
          : "",
    isDeleted: item.isDeleted ?? false,
    companyId: item.companyId ?? "",
    createdDate: item.createdDate ?? null,
  };
}

export default function Ozon() {
  const [data, setData] = useState<ApiKeysDataOzon | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isChanged, setIsChanged] = useState(false);

  /* =======================
     📥 LOAD
  ======================= */
  const load = async () => {
    setIsLoading(true);
    try {
      const res = await fetchApiKeysOzonData();
      const active = res.find((d) => !d.isDeleted);
      setData(active ? normalizeOzon(active) : null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  /* =======================
     ➕ ADD
  ======================= */
  const handleAdd = () => {
    if (data) return;

    setData({
      id: `TEMP_ID_${Date.now()}`,
      name: "",
      key: "",
      clientId: "",
      isDeleted: false,
      companyId: "",
      createdDate: null,
    });
    setIsChanged(true);
  };

  /* =======================
     ✏️ CHANGE
  ======================= */
  const handleChange = (
    _: string,
    field: keyof ApiKeysDataOzon,
    value: string,
  ) => {
    setData((prev) => (prev ? { ...prev, [field]: value } : prev));
    setIsChanged(true);
  };

  /* =======================
     🗑 DELETE
  ======================= */
  const handleDelete = async () => {
    if (!data) return;

    setIsLoading(true);
    try {
      await sendApiKeysOzonData([{ ...data, isDeleted: true }]);
      await load();
      setIsChanged(false);
    } finally {
      setIsLoading(false);
    }
  };

  /* =======================
     💾 SAVE
  ======================= */
  const handleSave = async () => {
    if (!data) return;

    setIsLoading(true);
    try {
      await sendApiKeysOzonData([data]);
      await load();
      setIsChanged(false);
    } finally {
      setIsLoading(false);
    }
  };

  /* =======================
     🎨 UI
  ======================= */
  if (isLoading) {
    return (
      <div className="py-10 text-center text-muted-foreground">Загрузка...</div>
    );
  }

  if (!data) {
    return (
      <ApiKeyCard<keyof ApiKeysDataOzon>
        id="ozon"
        cardTitle="Ozon"
        onAdd={handleAdd}
        onChange={() => {}}
        disableAdd={false}
        fields={[]}
      />
    );
  }

  return (
    <ApiKeyCard<keyof ApiKeysDataOzon>
      key={data.id}
      id={data.id}
      cardTitle="Ozon"
      onAdd={handleAdd}
      onSave={handleSave}
      onDelete={handleDelete}
      onChange={handleChange}
      isChanged={isChanged}
      disableAdd
      fields={[
        {
          key: "name",
          label: "Имя",
          value: data.name ?? "",
        },
        {
          key: "clientId",
          label: "Номер кабинета",
          value: data.clientId,
        },
        {
          key: "key",
          label: "Ключ доступа Ozon",
          value: data.key,
        },
      ]}
    />
  );
}

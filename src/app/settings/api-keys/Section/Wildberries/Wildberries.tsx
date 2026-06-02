"use client";

import { ApiKeysDataWb } from "@/types/types";
import { useEffect, useState } from "react";
import { fetchApiKeysData, sendApiKeysData } from "@/lib/apiKeys";
import { ApiKeyCard } from "@/components/Cards/ApiKeyCard";

export default function Wildberries() {
  const [data, setData] = useState<ApiKeysDataWb | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isChanged, setIsChanged] = useState(false);

  /* =======================
     📥 LOAD
  ======================= */
  const load = async () => {
    setIsLoading(true);
    try {
      const res = await fetchApiKeysData();
      const active = res.find((d) => !d.isDeleted);
      setData(active ?? null);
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
      token: "",
      expiryDate: null,
      isDeleted: false,
    });
    setIsChanged(true);
  };

  /* =======================
     ✏️ CHANGE
  ======================= */
  const handleChange = (
    _: string,
    field: keyof ApiKeysDataWb,
    value: string,
  ) => {
    setData((prev) => (prev ? { ...prev, [field]: value } : prev));
    setIsChanged(true);
  };

  const handleDelete = async () => {
    if (!data) return;

    setIsLoading(true);

    try {
      await sendApiKeysData([
        {
          ...data,
          isDeleted: true,
        },
      ]);

      await load(); // перечитываем с сервера
      setIsChanged(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!data) return;

    setIsLoading(true);
    try {
      await sendApiKeysData([data]);
      await load();
      setIsChanged(false);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-10 text-center text-muted-foreground">Загрузка...</div>
    );
  }

  if (!data) {
    return (
      <ApiKeyCard<keyof ApiKeysDataWb>
        id="wb"
        cardTitle="Wildberries"
        onAdd={handleAdd}
        onChange={() => {}}
        disableAdd={false}
        fields={[]}
      />
    );
  }

  return (
    <ApiKeyCard<keyof ApiKeysDataWb>
      key={data.id}
      id={data.id}
      cardTitle="Wildberries"
      onChange={handleChange}
      onDelete={handleDelete}
      onAdd={handleAdd}
      onSave={handleSave}
      isChanged={isChanged}
      disableAdd
      fields={[
        {
          key: "name",
          label: "Имя",
          value: data.name,
        },
        {
          key: "token",
          label: "Ключ доступа Wildberries",
          value: data.token,
        },
        {
          key: "expiryDate",
          label: "Действует до",
          value: data.expiryDate ?? "—",
          readOnly: true,
        },
      ]}
    />
  );
}

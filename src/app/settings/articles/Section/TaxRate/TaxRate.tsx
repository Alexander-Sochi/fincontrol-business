
"use client";

import { Button } from "@/components/ui/button";
import Loader from "@/components/LoaderForTables/Loader";
import { useState, useEffect } from "react";
import { TaxRateData } from "@/types/types";
import TaxRateTable from "@/components/Tables/TaxRate/TaxRate";
import { fetchTaxRateData, sendTaxRateData } from "@/lib/taxRate";

export default function TaxRate() {
  const [isLoading, setLoading] = useState(true);
  const [data, setData] = useState<TaxRateData[]>([]);
  const [isChanged, setChanged] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [editingItem, setEditingItem] = useState<TaxRateData | null>(null);
  const [isSubmit, setSubmit] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const result = await fetchTaxRateData();
      if (result) {
        setData(result);
        setChanged(false);
      } else {
        setData([]);
      }
      setLoading(false);
    };

    fetchData();
  }, [isSubmit]);

  const handleDeleteRate = (id: number | string) => {
    setChanged(true);
    const deletedElement = data.find((el) => el.id === id);
    if (deletedElement) {
      deletedElement.isDeleted = true;
      setData([...data]);
    }
  };
  const handleCancelAddRate = () => {
  setIsAddingNew(false);
};

const handleAcceptAddRate = (newRate: TaxRateData) => {
  setChanged(true);
  setIsAddingNew(false);
  setData((prev) => [...prev, newRate]);
};


  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isChanged) {
        event.preventDefault();
        // Chromium requires returnValue to be set
        event.returnValue = '';
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isChanged]);

  useEffect(() => {
    const handleBeforeRouteChange = () => {
      if (isChanged) {
        if (!window.confirm("На странице были внесены изменения, вы действительно хотите покинуть страницу?")) {
          window.history.pushState(null, '', window.location.href);
        }
      }
    };

    window.addEventListener("popstate", handleBeforeRouteChange);
    return () => window.removeEventListener("popstate", handleBeforeRouteChange);
  }, [isChanged]);

  const handleAdd = () => {
    setIsAddingNew(true);
  };

  const handleSubmit = async () => {
    setChanged(false);
    const result = await sendTaxRateData(data);
    if (result === "error") {
      setChanged(true);
    } else {
      // обновим состояние для повторного fetch
      setSubmit((prev) => !prev);
    }
  };

 const handleAcceptChangeRate = (
  id: number | string,
  key: string,
  value: string | number
) => {
  setChanged(true);

  const newData = data.map((el) => {
    if (el.id === id) {
      return { ...el, [key]: value } as TaxRateData;
    }
    return el;
  });

  setData(newData);
};


  const handleCancelChangeRate = () => {
    setEditingItem(null);
    setIsAddingNew(false);
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2">
        <Button
          variant="outline"
          className="h-12 rounded-3xl border border-black bg-transparent px-8 text-base"
          style={{ backgroundColor: '#3582ff', borderColor: '#3582ff', color:"white" }}
          onClick={handleAdd}
          disabled={isAddingNew || editingItem !== null}
        >
          Добавить запись
        </Button>
        <Button
          variant="outline"
          className="h-12 rounded-3xl px-8 text-base ml-2"
          style={{ backgroundColor: '#22C55E', color: "white" }}
          disabled={!isChanged}
          onClick={handleSubmit}
        >
          Сохранить
        </Button>
      </div>
      {isLoading ? (
        <Loader />
      ) : (
       <TaxRateTable
        data={data.filter((el) => !el.isDeleted)}
        isLoading={isLoading}
        onDeleteRate={handleDeleteRate}
        onAcceptChangeRate={handleAcceptChangeRate}
        onCancelChangeRate={handleCancelChangeRate}
        isAddedNew={isAddingNew}
        setAddedNew={setIsAddingNew}
        onCancelAddRate={handleCancelAddRate}
        onAcceptAddRate={handleAcceptAddRate}
      />
      )}
    </>
  );
}

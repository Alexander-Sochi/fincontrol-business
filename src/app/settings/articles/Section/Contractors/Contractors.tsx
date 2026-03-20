import { useCallback, useEffect, useState } from "react";
import { Building2, Search, X } from "lucide-react";
import TableContractors from "../../../../../components/Tables/Contractors/ContractorsTable";
import { Button } from "@/components/ui/button";
import {
  fetchContractorsData,
  sendContractorsData,
  createContractorByInn,
} from "@/lib/contractors";
import { ContractorDataModifyState } from "@/types/types";

export default function Contractors() {
  const [data, setData] = useState<ContractorDataModifyState[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [isChanged, setChanged] = useState(false);
  const [isAddedNew, setIsAddingNew] = useState(false);
  const [isSubmit, setSubmit] = useState(false);

  // Модалка по ИНН
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inn, setInn] = useState("");
  const [isInnSubmitting, setIsInnSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const result = await fetchContractorsData();
      if (result) {
        setData(result);
      } else {
        setData([]);
      }
      setLoading(false);
    };

    fetchData();
  }, [isSubmit]);

  const handleDeleteContractor = (id: string) => {
    setChanged(true);
    setData((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isDeleted: true } : item,
      ),
    );
  };

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isChanged) {
        event.preventDefault();
        return "На странице были внесены изменения, вы действительно хотите покинуть страницу?";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isChanged]);

  useEffect(() => {
    const handleBeforeRouteChange = () => {
      if (isChanged) {
        if (
          !window.confirm(
            "На странице были внесены изменения, вы действительно хотите покинуть страницу?",
          )
        ) {
          window.history.pushState(null, "", window.location.href);
        }
      }
    };

    window.addEventListener("popstate", handleBeforeRouteChange);
    return () =>
      window.removeEventListener("popstate", handleBeforeRouteChange);
  }, [isChanged]);

  const handleCloseModal = useCallback(() => {
    if (isInnSubmitting) return;
    setIsModalOpen(false);
    setInn("");
  }, [isInnSubmitting]);

  useEffect(() => {
    if (!isModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleCloseModal();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleCloseModal, isModalOpen]);

  const handleAdd = () => {
    setIsAddingNew(true);
  };

  const handleCancelAddContractor = () => {
    setIsAddingNew(false);
  };

  const handleAcceptAddContractor = (contractorData: {
    name: string;
    fullName: string;
    contactPerson: string;
    email: string;
    comment: string;
    inn: string;
    kpp: string;
    ogrn: string;
    juridicalAddress: string;
    withNds: boolean;
    okved: string;
  }) => {
    const tempID = `TEMP_ID-${new Date().getTime()}`;
    const addedItem = {
      id: tempID,
      name: contractorData.name,
      fullName: contractorData.fullName,
      contactPerson: contractorData.contactPerson,
      email: contractorData.email,
      comment: contractorData.comment,
      inn: contractorData.inn,
      kpp: contractorData.kpp,
      ogrn: contractorData.ogrn,
      isDeleted: false,
      juridicalAddress: contractorData.juridicalAddress,
      withNds: contractorData.withNds,
      okved: contractorData.okved,
    };
    setData([...data, addedItem]);
    setChanged(true);
  };

  const handleSubmit = async () => {
    const success = await sendContractorsData(data);
    if (success) {
      setChanged(false);
      setSubmit((prev) => !prev);
    }
  };

  const handleAcceptChangeContractor = (
    id: string,
    key: string,
    value: string | boolean,
  ) => {
    setChanged(true);
    const updatedData = data.map((item) =>
      item.id === id ? { ...item, [key]: value } : item,
    );
    setData(updatedData);
  };

  const handleCancelChangeContractor = () => {
    return null;
  };

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleAddByInn = async () => {
    const normalizedInn = inn.replace(/\D/g, "");

    if (normalizedInn.length < 10) return;

    setIsInnSubmitting(true);
    const success = await createContractorByInn(normalizedInn);

    if (success) {
      setIsModalOpen(false);
      setInn("");
      setSubmit((prev) => !prev);
    }

    setIsInnSubmitting(false);
  };

  return (
    <div className="space-y-4">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            className="h-12 rounded-3xl border-0 px-8 text-base shadow-sm"
            style={{
              backgroundColor: "rgba(31, 117, 255, 0.98)",
              color: "white",
            }}
            onClick={handleAdd}
            disabled={isAddedNew}
          >
            Добавить контрагента
          </Button>

          <Button
            variant="outline"
            className="h-12 rounded-3xl border-0 px-8 text-base shadow-sm"
            style={{
              backgroundColor: "#FDBA8C",
              color: "#7C2D12",
            }}
            onClick={handleOpenModal}
          >
            Добавить по ИНН
          </Button>
        </div>

        <Button
          variant="outline"
          className="h-12 rounded-3xl border-0 px-8 text-base shadow-sm"
          style={{ backgroundColor: "#86EFAC", color: "#14532D" }}
          disabled={!isChanged}
          onClick={handleSubmit}
        >
          Сохранить
        </Button>
      </div>

      {isModalOpen && (
        <>
          {/* Затемнение только рабочей области, не перекрывая сайдбар */}
          <div
            className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-[2px] md:left-64"
            onClick={handleCloseModal}
          />

          {/* Модалка смещена в центр рабочей области с учётом сайдбара */}
          <div className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[520px] -translate-x-1/2 -translate-y-1/2 md:left-[calc(50%+8rem)]">
            <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_20px_80px_rgba(15,23,42,0.18)]">
              <div className="relative border-b border-slate-100 bg-gradient-to-r from-blue-50 via-white to-emerald-50 px-6 py-5">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-slate-500 transition hover:bg-white hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-600">
                  <Building2 className="h-6 w-6" />
                </div>

                <h2 className="text-2xl font-semibold text-slate-900">
                  Добавить контрагента по ИНН
                </h2>

                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Введите ИНН, и данные контрагента подтянутся автоматически.
                </p>
              </div>

              <div className="px-6 py-6">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  ИНН
                </label>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Введите ИНН"
                    value={inn}
                    onChange={(e) =>
                      setInn(e.target.value.replace(/\D/g, "").slice(0, 12))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleAddByInn();
                      }
                    }}
                    className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-12 pr-4 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <p className="mt-3 text-xs text-slate-400">
                  Для организаций обычно 10 цифр, для ИП — 12.
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/80 px-6 py-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 rounded-2xl px-6"
                  onClick={handleCloseModal}
                  disabled={isInnSubmitting}
                >
                  Отменить
                </Button>

                <Button
                  type="button"
                  className="h-11 rounded-2xl px-6"
                  style={{ backgroundColor: "#22C55E", color: "white" }}
                  onClick={handleAddByInn}
                  disabled={
                    inn.replace(/\D/g, "").length < 10 || isInnSubmitting
                  }
                >
                  {isInnSubmitting ? "Добавление..." : "Добавить"}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}

      <TableContractors
        data={data.filter((el) => !el.isDeleted)}
        isLoading={isLoading}
        onDeleteContractor={handleDeleteContractor}
        onAcceptChangeContractor={handleAcceptChangeContractor}
        onCancelChangeContractor={handleCancelChangeContractor}
        isAddedNew={isAddedNew}
        onCancelAddContractor={handleCancelAddContractor}
        onAcceptAddContractor={handleAcceptAddContractor}
        setAddedNew={setIsAddingNew}
      />
    </div>
  );
}

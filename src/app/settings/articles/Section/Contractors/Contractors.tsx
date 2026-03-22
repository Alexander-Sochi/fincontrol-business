"use client";

import { useCallback, useEffect, useState } from "react";
import { Building2, Search } from "lucide-react";

import TableContractors from "../../../../../components/Tables/Contractors/ContractorsTable";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createContractorByInn,
  fetchContractorsData,
  sendContractorsData,
} from "@/lib/contractors";
import { ContractorDataModifyState } from "@/types/types";

const TEXT = {
  unsavedChanges:
    "\u041d\u0430 \u0441\u0442\u0440\u0430\u043d\u0438\u0446\u0435 \u0431\u044b\u043b\u0438 \u0432\u043d\u0435\u0441\u0435\u043d\u044b \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u044f, \u0432\u044b \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0442\u0435\u043b\u044c\u043d\u043e \u0445\u043e\u0442\u0438\u0442\u0435 \u043f\u043e\u043a\u0438\u043d\u0443\u0442\u044c \u0441\u0442\u0440\u0430\u043d\u0438\u0446\u0443?",
  addContractor:
    "\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u043a\u043e\u043d\u0442\u0440\u0430\u0433\u0435\u043d\u0442\u0430",
  addByInn: "\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u043f\u043e \u0418\u041d\u041d",
  save: "\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c",
  dialogTitle:
    "\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u043a\u043e\u043d\u0442\u0440\u0430\u0433\u0435\u043d\u0442\u0430 \u043f\u043e \u0418\u041d\u041d",
  dialogDescription:
    "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0418\u041d\u041d, \u0438 \u0434\u0430\u043d\u043d\u044b\u0435 \u043a\u043e\u043d\u0442\u0440\u0430\u0433\u0435\u043d\u0442\u0430 \u043f\u043e\u0434\u0442\u044f\u043d\u0443\u0442\u0441\u044f \u0430\u0432\u0442\u043e\u043c\u0430\u0442\u0438\u0447\u0435\u0441\u043a\u0438.",
  inn: "\u0418\u041d\u041d",
  innPlaceholder:
    "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0418\u041d\u041d",
  innHint:
    "\u0414\u043b\u044f \u043e\u0440\u0433\u0430\u043d\u0438\u0437\u0430\u0446\u0438\u0439 \u043e\u0431\u044b\u0447\u043d\u043e 10 \u0446\u0438\u0444\u0440, \u0434\u043b\u044f \u0418\u041f - 12.",
  cancel: "\u041e\u0442\u043c\u0435\u043d\u0438\u0442\u044c",
  adding: "\u0414\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u0438\u0435...",
  add: "\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c",
} as const;

export default function Contractors() {
  const [data, setData] = useState<ContractorDataModifyState[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [isChanged, setChanged] = useState(false);
  const [isAddedNew, setIsAddingNew] = useState(false);
  const [isSubmit, setSubmit] = useState(false);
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

    void fetchData();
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
        return TEXT.unsavedChanges;
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () =>
      window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isChanged]);

  useEffect(() => {
    const handleBeforeRouteChange = () => {
      if (isChanged && !window.confirm(TEXT.unsavedChanges)) {
        window.history.pushState(null, "", window.location.href);
      }
    };

    window.addEventListener("popstate", handleBeforeRouteChange);

    return () =>
      window.removeEventListener("popstate", handleBeforeRouteChange);
  }, [isChanged]);

  const handleCloseModal = useCallback(() => {
    if (isInnSubmitting) {
      return;
    }

    setIsModalOpen(false);
    setInn("");
  }, [isInnSubmitting]);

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

    setData((prev) => [...prev, addedItem]);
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
    setData((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [key]: value } : item)),
    );
  };

  const handleCancelChangeContractor = () => null;

  const handleDialogChange = useCallback(
    (open: boolean) => {
      if (open) {
        setIsModalOpen(true);
      } else {
        handleCloseModal();
      }
    },
    [handleCloseModal],
  );

  const handleAddByInn = async () => {
    const normalizedInn = inn.replace(/\D/g, "");

    if (normalizedInn.length < 10 || isInnSubmitting) {
      return;
    }

    setIsInnSubmitting(true);

    try {
      const success = await createContractorByInn(normalizedInn);

      if (success) {
        setIsModalOpen(false);
        setInn("");
        setSubmit((prev) => !prev);
      }
    } finally {
      setIsInnSubmitting(false);
    }
  };

  const isInnValid = inn.replace(/\D/g, "").length >= 10;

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
            {TEXT.addContractor}
          </Button>

          <Button
            variant="outline"
            className="h-12 rounded-3xl border-0 px-8 text-base shadow-sm"
            style={{
              backgroundColor: "#FDBA8C",
              color: "#7C2D12",
            }}
            onClick={() => setIsModalOpen(true)}
          >
            {TEXT.addByInn}
          </Button>
        </div>

        <Button
          variant="outline"
          className="h-12 rounded-3xl border-0 px-8 text-base shadow-sm"
          style={{ backgroundColor: "#86EFAC", color: "#14532D" }}
          disabled={!isChanged}
          onClick={handleSubmit}
        >
          {TEXT.save}
        </Button>
      </div>

      <Dialog open={isModalOpen} onOpenChange={handleDialogChange}>
        <DialogContent className="max-w-[520px] overflow-hidden rounded-[28px] border border-slate-200 bg-white p-0 shadow-[0_20px_80px_rgba(15,23,42,0.18)] sm:rounded-[28px]">
          <DialogHeader className="border-b border-slate-100 bg-gradient-to-r from-blue-50 via-white to-emerald-50 px-6 py-5 text-left">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-600">
              <Building2 className="h-6 w-6" />
            </div>
            <DialogTitle className="text-2xl font-semibold text-slate-900">
              {TEXT.dialogTitle}
            </DialogTitle>
            <DialogDescription className="mt-2 max-w-md text-sm leading-6 text-slate-500">
              {TEXT.dialogDescription}
            </DialogDescription>
          </DialogHeader>

          <div className="px-6 py-6">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              {TEXT.inn}
            </label>

            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                inputMode="numeric"
                placeholder={TEXT.innPlaceholder}
                value={inn}
                onChange={(event) =>
                  setInn(event.target.value.replace(/\D/g, "").slice(0, 12))
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    void handleAddByInn();
                  }
                }}
                className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-12 pr-4 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                autoFocus
              />
            </div>

            <p className="mt-3 text-xs text-slate-400">
              {TEXT.innHint}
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
              {TEXT.cancel}
            </Button>

            <Button
              type="button"
              className="h-11 rounded-2xl px-6"
              style={{ backgroundColor: "#22C55E", color: "white" }}
              onClick={() => void handleAddByInn()}
              disabled={!isInnValid || isInnSubmitting}
            >
              {isInnSubmitting ? TEXT.adding : TEXT.add}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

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

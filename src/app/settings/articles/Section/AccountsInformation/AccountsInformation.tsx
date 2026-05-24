import { useEffect, useState } from "react";
import { formatCurrency } from "@/lib/utils";
import TableBalances from "@/components/Tables/AccountsInformation/AccountsInformationTable";
import { Button } from "@/components/ui/button";
import { fetchAccountsInformationData, sendAccountsInformationData } from "@/lib/balances";
import { AccountInformationsData, AccountInformationsDataModifySate } from "@/types/types";

export default function AccountBalances() {
  const [data, setData] = useState<AccountInformationsData[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [isChanged, setChanged] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAddedNew, setIsAddingNew] = useState(false);
  const [isSubmit, setSubmit] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const result = await fetchAccountsInformationData();

      if (result) {
        setData(result);
      } else {
        setData([]);
      }

      setLoading(false);
    };

    fetchData();
  }, [isSubmit]);

  const handleDeleteAccount = (id: string) => {
    setChanged(true);

    const deletedElement = data.find((el) => el.id === id);

    if (deletedElement) {
      deletedElement.isDeleted = true;
      setData([...data, deletedElement]);
    }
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
            "На странице были внесены изменения, вы действительно хотите покинуть страницу?"
          )
        ) {
          window.history.pushState(null, "", window.location.href);
        }
      }
    };

    window.addEventListener("popstate", handleBeforeRouteChange);

    return () => window.removeEventListener("popstate", handleBeforeRouteChange);
  }, [isChanged]);

  const handleEdit = (id: string) => {
    setEditingId(id);
  };

  const handleAdd = () => {
    setIsAddingNew(true);
  };

  const handleCancelAddAccount = () => {
    setIsAddingNew(false);
  };

  const handleAcceptAddAccount = ({
    name,
    bankName,
    bic,
    correspondentAccount,
    accountNumber,
    balanceDate,
    remainder,
    balanceFromDdsReportChangedAt,
    lastBalanceChangedAt,
  }: AccountInformationsData) => {
    const tempID = `TEMP_ID-${new Date().getTime()}`;

    const addedItem = {
      id: tempID,
      name: String(name ?? "").trim(),
      bankName: String(bankName ?? "").trim(),
      bic: String(bic ?? "").replace(/\D/g, ""),
      correspondentAccount: String(correspondentAccount ?? "").replace(
        /\D/g,
        "",
      ),
      accountNumber: String(accountNumber ?? "").replace(/\D/g, ""),
      balanceDate: balanceDate || new Date().toISOString(),
      remainder: Number.isFinite(Number(remainder)) ? Number(remainder) : 0,
      isDeleted: false,
      balanceFromDdsReportChangedAt: balanceFromDdsReportChangedAt ?? 0,
      lastBalanceChangedAt: String(lastBalanceChangedAt ?? ""),
    };

    setData([...data, addedItem]);
    setChanged(true);
  };

  const handleSubmit = async () => {
    setChanged(false);

    const result = await sendAccountsInformationData(data);

    if (result === "error") {
      setChanged(true);
    } else {
      setSubmit((prev) => !prev);
    }
  };

  const handleAcceptChangeAccount = (
    id: string,
    key: string,
    value: string | number
  ) => {
    setChanged(true);

    let newValue = value;

    if (key === "accountNumber" || key === "correspondentAccount") {
      newValue = String(value).replace(/\D/g, "");
    }

    const newData = data.map((el) => {
      return el.id === id ? { ...el, [key]: newValue } : el;
    });

    setData(newData);
  };

  const handleCancelChangeAccount = () => {
    setEditingId(null);
    setIsAddingNew(false);
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2">
        <Button
          variant="outline"
          className="h-12 rounded-3xl border border-black bg-transparent px-8 text-base"
          onClick={handleAdd}
          disabled={isAddedNew || editingId !== null}
        >
          Добавить счет
        </Button>

        <Button
          variant="outline"
          className="h-12 rounded-3xl px-8 text-base ml-2"
          style={{ backgroundColor: "#22C55E", color: "white" }}
          disabled={!isChanged}
          onClick={handleSubmit}
        >
          Сохранить
        </Button>
      </div>

      <TableBalances
        data={data
          .map(
            (el): AccountInformationsDataModifySate => ({
              ...el,
              isEditing: el.id === editingId,
              onEdit: () => handleEdit(el.id),
            })
          )
          .filter((el) => !el.isDeleted)}
        isLoading={isLoading}
        totalBalance={formatCurrency(
          data.reduce((acc, el) => {
            if (el.isDeleted) {
              return acc;
            }

            return acc + el.remainder;
          }, 0)
        )}
        onDeleteAccount={handleDeleteAccount}
        onCancelChangeAccount={handleCancelChangeAccount}
        onAcceptChangeAccount={handleAcceptChangeAccount}
        isAddedNew={isAddedNew}
        setAddedNew={setChanged}
        onCancelAddAccount={handleCancelAddAccount}
        onAcceptAddAccount={handleAcceptAddAccount}
      />
    </>
  );
}

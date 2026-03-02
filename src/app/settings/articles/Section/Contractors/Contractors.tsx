import { useEffect, useState } from "react";
import TableContractors from "../../../../../components/Tables/Contractors/ContractorsTable";
import { Button } from "@/components/ui/button";
import { fetchContractorsData, sendContractorsData } from "@/lib/contractors";
import { ContractorDataModifyState } from "@/types/types";

export default function Contractors() {
  const [data, setData] = useState<ContractorDataModifyState[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [isChanged, setChanged] = useState(false);
  const [isAddedNew, setIsAddingNew] = useState(false);
  const [isSubmit, setSubmit] = useState(false);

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

  const handleAdd = () => {
    setIsAddingNew(true);
  };

  const handleCancelAddContractor = () => {
    setIsAddingNew(false);
  };

  const handleAcceptAddContractor = ({
    name,
    fullName,
    contactPerson,
    email,
    comment,
    inn,
    kpp,
    ogrn,
    juridicalAddress,
    withNds,
    okved,
  }: {
    id: string;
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
      name,
      fullName,
      contactPerson,
      email,
      comment,
      inn,
      kpp,
      ogrn,
      isDeleted: false,
      juridicalAddress,
      withNds,
      okved,
     }
    setData([...data, addedItem])
    setChanged(true)
  }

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
    value: string | boolean
  ) => {
    setChanged(true);
    const updatedData = data.map((item) =>
      item.id === id ? { ...item, [key]: value } : item
    );
    setData(updatedData);
  };

  const handleCancelChangeContractor = () => {
    return null;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-6">
        <Button
              variant="outline"
              className="h-12 rounded-3xl px-8 text-base"
              style={{ backgroundColor: 'rgba(31, 117, 255, 0.98)', color: "white" }}
              onClick={handleAdd}
              disabled={isAddedNew}
            >
              Добавить контрагента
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

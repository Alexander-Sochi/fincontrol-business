import { toast } from "sonner";

const formatDateOnly = (value: string | Date) => {
  const date = value instanceof Date ? value : new Date(value);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const fetchDDSData = async () => {
  try {
    const res = await fetch("/api/dds", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error("Не удалось получить данные DDS.");
    }

    const data = await res.json();
    return data;
  } catch (error) {
    toast.error("Не удалось получить данные DDS.");
    console.error("fetchDDSData error: ", error);
    throw error;
  }
};

export const fetchDDSDataWithDate = async (dateFrom: string, dateTo: string) => {
  try {
    const formattedDateFrom = formatDateOnly(dateFrom);
    const formattedDateTo = formatDateOnly(dateTo);

    const res = await fetch(`/api/dds/GetDate/${formattedDateFrom}/${formattedDateTo}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error("Не удалось получить данные DDS.");
    }

    const data = await res.json();
    return data;
  } catch (error) {
    toast.error("Не удалось получить данные DDS.");
    console.error("fetchDDSDataWithDate error: ", error);
    throw error;
  }
};

export const fetchDDSDataByMonth = async (month: string) => {
  try {
    const res = await fetch(`/api/dds/GetMonth/${month}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error("Не удалось получить данные DDS по месяцу.");
    }

    const data = await res.json();
    return data;
  } catch (error) {
    toast.error("Не удалось получить данные DDS по месяцу.");
    console.error("fetchDDSDataByMonth error: ", error);
    throw error;
  }
};

export const fetchDDSDataByYear = async (year: number) => {
  try {
    const res = await fetch(`/api/dds/GetYear/${year}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error("Не удалось получить данные DDS по году.");
    }

    const data = await res.json();
    return data;
  } catch (error) {
    toast.error("Не удалось получить данные DDS по году.");
    console.error("fetchDDSDataByYear error: ", error);
    throw error;
  }
};

export const fetchDDSDataByAccount = async (accountId: string) => {
  try {
    const res = await fetch(`/api/dds/GetAccount/${accountId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error("Не удалось получить данные DDS по счету.");
    }

    const data = await res.json();
    return data;
  } catch (error) {
    toast.error("Не удалось получить данные DDS по счету.");
    console.error("fetchDDSDataByAccount error: ", error);
    throw error;
  }
};

export const fetchAccountsData = async () => {
  try {
    const res = await fetch("/api/accountsInformation", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error("Не удалось получить данные о счетах");
    }

    const data = await res.json();
    return data;
  } catch (error) {
    toast.error("Не удалось получить данные о счетах");
    console.error("fetchAccountsData error: ", error);
    throw error;
  }
};

export const fetchAccountsBalance = async () => {
  try {
    const res = await fetch("/api/dds/AccountBalance", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error("Не удалось получить данные о остатках на счетах");
    }

    const data = await res.json();
    return data;
  } catch (error) {
    toast.error("Не удалось получить данные о остатках на счетах");
    console.error("fetchAccountsBalance error: ", error);
    throw error;
  }
};

export const fetchDDSQuarterly = async () => {
  try {
    const res = await fetch("/api/dds/Quarterly", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error("Не удалось получить данные по кварталам DDS");
    }

    const data = await res.json();
    return data;
  } catch (error) {
    toast.error("Не удалось получить данные по кварталам DDS");
    console.error("fetchDDSQuarterly error: ", error);
    throw error;
  }
};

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

export const fetchDDSDataWithDate = async (
  dateFrom: string | Date,
  dateTo: string | Date,
  filters: { accountId?: string | null; month?: number | null } = {},
) => {
  try {
    const formattedDateFrom = formatDateOnly(dateFrom);
    const formattedDateTo = formatDateOnly(dateTo);
    const query = new URLSearchParams();
    if (filters.accountId) query.set("accountId", filters.accountId);
    if (filters.month) query.set("month", String(filters.month));
    const suffix = query.size ? `?${query.toString()}` : "";

    const res = await fetch(`/api/dds/GetDate/${formattedDateFrom}/${formattedDateTo}${suffix}`, {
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

export const fetchAccountsBalanceWithDate = async (
  dateFrom: string | Date,
  dateTo: string | Date,
  accountId?: string | null,
) => {
  try {
    const query = new URLSearchParams({
      dateFrom: formatDateOnly(dateFrom),
      dateTo: formatDateOnly(dateTo),
    });
    if (accountId) query.set("accountId", accountId);
    const res = await fetch(`/api/dds/AccountBalance/GetByDateRange?${query}`, {
      method: "GET",
    });
    if (!res.ok) {
      throw new Error("Не удалось получить остатки по выбранному периоду.");
    }
    return await res.json();
  } catch (error) {
    toast.error("Не удалось получить остатки по выбранному периоду.");
    console.error("fetchAccountsBalanceWithDate error: ", error);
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

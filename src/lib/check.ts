import { Check } from "@/types/types";

export const fetchCheck = async (startDate: string, endDate: string): Promise<Check[]> => {
  try {

    const url = `/api/check/GetDate?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`;
    const res = await fetch(url);
    
    const data = await res.json();
    return Array.isArray(data) ? data : [];

  } catch (error) {
    console.error("fetchCheck error: ", error);
    throw error;
  }
};

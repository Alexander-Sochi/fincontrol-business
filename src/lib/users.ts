import { FetchedRole, FetchedUser } from "@/types/types";
import { cookies } from "next/headers";
import { COOKIE_NAMES } from '@/lib/cookieNames';

export const getUsers = async () => {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAMES.ACCESS)?.value;
    const res = await fetch(`${process.env.URL_BACK}/CreateAccount/GetUsers`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      throw new Error("Не удалось получить список сотрудников" as string);
    }

    const users: FetchedUser[] = await res.json();
    return users;
  } catch (error) {
    console.error("getUsers error: ", error);
  }
};

export const getRoles = async () => {
  try {
        const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAMES.ACCESS)?.value;
    const res = await fetch(`${process.env.URL_BACK}/CreateRole/GetRoles`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      throw new Error("Не удалось получить роли" as string);
    }

    const roles: FetchedRole[] = await res.json();
    return roles;
  } catch (error) {
    console.error("getUsers error: ", error);
  }
};

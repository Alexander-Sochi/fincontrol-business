import { create } from "zustand";
import { FetchedRole, FetchedUser, UserWithLicense } from "@/types/types";

export interface Store {
  profileData: UserWithLicense | null;
  fetchProfileData: () => Promise<void>;
  setProfileData: (profileData: UserWithLicense) => void;
  removeProfileData: () => void;
  roles: string[] | null;
  fetchRoles: () => Promise<void>;
  users: FetchedUser[] | null;
  fetchUsers: () => Promise<void>;
}

export const useStore = create<Store>((set) => ({
  profileData: null,
  fetchProfileData: async () => {
    try {
      const res = await fetch("/api/auth/user");
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data: { data: UserWithLicense; success: boolean } = await res.json();
      if (data.success) {
        set({ profileData: data.data });
      } else {
        set({ profileData: null });
      }
    } catch (error) {
      console.error("Failed to fetch profile data:", error);
      set({ profileData: null });
    }
  },
  setProfileData: (profileData: UserWithLicense) => set({ profileData }),
  removeProfileData: () => set({ profileData: null }),

  roles: null,
  fetchRoles: async () => {
    try {
      const res = await fetch("/api/roles");
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const dataRoles: { success: boolean; data?: FetchedRole[] } = await res.json();
      if (dataRoles.success && dataRoles.data) {
        const roleNames = dataRoles.data.map((role) => role.Name);
        set({ roles: roleNames });
      } else {
        set({ roles: null });
      }
    } catch (error) {
      console.error("Failed to fetch roles:", error);
      set({ roles: null });
    }
  },

  users: null,
  fetchUsers: async () => {
    try {
      const res = await fetch("/api/users");
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const dataUsers: { success: boolean; data?: FetchedUser[] } = await res.json();
      if (dataUsers.success && dataUsers.data) {
        set({ users: dataUsers.data });
      } else {
        set({ users: [] });
      }
    } catch (error) {
      console.error("Failed to fetch users:", error);
      set({ users: [] });
    }
  },
}));

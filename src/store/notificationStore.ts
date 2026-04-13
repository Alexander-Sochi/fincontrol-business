"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type NotificationItem = {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  read: boolean;
  type: "error";
};

type AddErrorNotificationPayload = {
  title: string;
  description?: string;
};

type NotificationStore = {
  items: NotificationItem[];
  addErrorNotification: (payload: AddErrorNotificationPayload) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
};

const MAX_NOTIFICATIONS = 50;

const createNotificationId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const useNotificationStore = create<NotificationStore>()(
  persist(
    (set) => ({
      items: [],
      addErrorNotification: ({ title, description }) =>
        set((state) => ({
          items: [
            {
              id: createNotificationId(),
              title,
              description,
              createdAt: new Date().toISOString(),
              read: false,
              type: "error" as const,
            },
            ...state.items,
          ].slice(0, MAX_NOTIFICATIONS),
        })),
      markAllAsRead: () =>
        set((state) => ({
          items: state.items.map((item) =>
            item.read ? item : { ...item, read: true },
          ),
        })),
      removeNotification: (id) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        })),
      clearAll: () => set({ items: [] }),
    }),
    {
      name: "fincontrol-notifications",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
    },
  ),
);

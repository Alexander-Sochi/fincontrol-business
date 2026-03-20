import { Payment } from "@/types/types"

const BASE = "/api/paymentCalendar"

export async function getPayments(): Promise<Payment[]> {
  const res = await fetch(`${BASE}/GetPayments`)

  if (!res.ok) {
    throw new Error("Ошибка загрузки платежей")
  }

  return res.json()
}

export async function createPayment(payments: Payment[]) {

  const res = await fetch("/api/paymentCalendar/CreatePayment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payments)
  })

  if (!res.ok) {
    throw new Error("Ошибка создания платежа")
  }

  return res.json()
}

export async function updatePayment(payment: Payment) {
  const res = await fetch(`${BASE}/UpdatePayment`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json" 
    },
    body: JSON.stringify(payment)
  })

  if (!res.ok) {
    throw new Error("Ошибка обновления платежа")
  }

  return res.json()
}

export async function deletePayments(ids: string[]) {
  const res = await fetch(`${BASE}/DeletePayments`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(ids)
  })

  if (!res.ok) {
    throw new Error("Ошибка удаления платежей")
  }
}
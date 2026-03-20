import { Payment } from "@/types/types"

export function getPaymentsByDate(
  payments: Payment[],
  date: Date
): Payment[] {

  return payments.filter(p => {
    const paymentDate = new Date(p.paymentDate)
    return paymentDate.getFullYear() === date.getFullYear() &&
           paymentDate.getMonth() === date.getMonth() &&
           paymentDate.getDate() === date.getDate()
  })
}

export function calculateIncome(
  payments: Payment[]
): number {

  return payments
    .filter(p => p.type === "Income")
    .reduce((sum,p) => sum + p.amount,0)
}

export function calculateExpense(
  payments: Payment[]
): number {

  return payments
    .filter(p => p.type === "Expense")
    .reduce((sum,p) => sum + p.amount,0)
}
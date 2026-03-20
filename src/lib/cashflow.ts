import { Payment } from "@/types/types"
import { CalendarDay } from "./calendar"

export function calculateCashflow(
  startBalance:number,
  payments:Payment[],
  calendar:CalendarDay[]
): number[] {

  let balance = startBalance

  return calendar.map(day => {

    const daily = payments.filter(p => {
      const paymentDate = new Date(p.paymentDate)
      return paymentDate.getFullYear() === day.date.getFullYear() &&
             paymentDate.getMonth() === day.date.getMonth() &&
             paymentDate.getDate() === day.date.getDate()
    })

    daily.forEach(p => {
      if(p.type === "Income") {
        balance += p.amount
      } else {
        balance -= p.amount
      }
    })

    return balance
  })
}
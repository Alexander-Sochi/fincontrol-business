export type CalendarDay = {
  date: Date
  currentMonth: boolean
}

export function generateCalendar(
  year: number,
  month: number
): CalendarDay[] {

  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)

  const startDay = (firstDay.getDay() + 6) % 7
  const totalDays = lastDay.getDate()

  const days: CalendarDay[] = []

  for (let i = startDay; i > 0; i--) {
    const d = new Date(year, month, 1 - i)

    days.push({
      date: d,
      currentMonth: false
    })
  }

  for (let i = 1; i <= totalDays; i++) {

    days.push({
      date: new Date(year, month, i),
      currentMonth: true
    })

  }

  while (days.length % 7 !== 0) {

    const last = days[days.length - 1].date

    const d = new Date(last)

    d.setDate(last.getDate() + 1)

    days.push({
      date: d,
      currentMonth: false
    })

  }

  return days
}
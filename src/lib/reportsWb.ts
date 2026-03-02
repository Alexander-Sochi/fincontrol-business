type ReportData = Record<string, unknown>;
type FetchFn = (startDate: string, endDate: string) => Promise<ReportData[]>;
export const reportFetchers: Record<string, FetchFn> = {
  salesReport: async (start, end) => {
    const url = `/api/reportsWb/SalesReport/GetDate?dateFrom=${encodeURIComponent(start)}&dateTo=${encodeURIComponent(end)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Ошибка при загрузке отчёта о продажах");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },

  paidAcceptances: async (start, end) => {
    const url = `/api/reportsWb/PaidAcceptances/GetDate?dateFrom=${encodeURIComponent(start)}&dateTo=${encodeURIComponent(end)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Ошибка при загрузке платной приёмки");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },

  paidStorage: async (start, end) => {
    const url = `/api/reportsWb/PaidStorage/GetDate?dateFrom=${encodeURIComponent(start)}&dateTo=${encodeURIComponent(end)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Ошибка при загрузке платного хранения");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },

  realizedSalesReport: async (start, end) => {
    const url = `/api/reportsWb/RealizedSalesReport/GetDate?dateFrom=${encodeURIComponent(start)}&dateTo=${encodeURIComponent(end)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Ошибка при загрузке отчета о реализации");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },

  warehouseReport: async (start, end) => {
    const url = `/api/reportsWb/WarehouseReport/GetDate?dateFrom=${encodeURIComponent(start)}&dateTo=${encodeURIComponent(end)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Ошибка при загрузке отчета по складу");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },
  paidAcceptancesAvailablePeriod: async () => {
    const url = `/api/reportsWb/PaidAcceptances/AvailablePeriod`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Ошибка при получении доступных периодов платной приёмки");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },

  paidStorageAvailablePeriod: async () => {
    const url = `/api/reportsWb/PaidStorage/AvailablePeriod`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Ошибка при получении доступных периодов платного хранения");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },
  realizedSalesReportAvailablePeriod: async () => {
    const url = `/api/reportsWb/RealizedSalesReport/AvailablePeriod`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Ошибка при получении доступных периодов отчета по реализации");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },
    salesReportAvailablePeriod: async () => {
    const url = `/api/reportsWb/SalesReport/AvailablePeriod`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Ошибка при получении доступных периодов отчета о платном хранении");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },
    warehouseReportAvailablePeriod: async () => {
    const url = `/api/reportsWb/WarehouseReport/AvailablePeriod`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Ошибка при получении доступных периодов складских остатков");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },
  realizedSalesReportDaily: async (start, end) => {
    const url = `/api/reportsWb/RealizedSalesReportDaily/GetDate?dateFrom=${encodeURIComponent(start)}&dateTo=${encodeURIComponent(end)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Ошибка при загрузке отчета о реализации по дням");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },

  realizedSalesReportDailyAvailablePeriod: async () => {
    const url = `/api/reportsWb/RealizedSalesReportDaily/AvailablePeriod`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Ошибка при получении доступных периодов отчета о реализации по дням");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },
  advertisementPeriod: async (start, end) => {
    const url = `/api/reportsWb/Advertisement/GetDate?dateFrom=${encodeURIComponent(start)}&dateTo=${encodeURIComponent(end)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Ошибка при загрузке отчета о истории затрат");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },

  advertisementAvailablePeriod: async () => {
    const url = `/api/reportsWb/Advertisement/AvailablePeriod`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Ошибка при получении доступных периодов отчета о истории затрат");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  }
  
};

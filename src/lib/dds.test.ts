import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchAccountsBalanceWithDate,
  fetchDDSDataWithDate,
} from "./dds";

afterEach(() => vi.unstubAllGlobals());

describe("DDS filtered requests", () => {
  it("sends one date range with account and month to the report and balances", async () => {
    const fetchMock = vi.fn().mockImplementation(async () =>
      new Response(JSON.stringify({ accounts: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const dateFrom = new Date(2026, 0, 1);
    const dateTo = new Date(2026, 11, 31);
    await fetchDDSDataWithDate(dateFrom, dateTo, {
      accountId: "account-1",
      month: 9,
    });
    await fetchAccountsBalanceWithDate(dateFrom, dateTo, "account-1");

    expect(fetchMock.mock.calls[0][0]).toBe(
      "/api/dds/GetDate/2026-01-01/2026-12-31?accountId=account-1&month=9",
    );
    expect(fetchMock.mock.calls[1][0]).toBe(
      "/api/dds/AccountBalance/GetByDateRange?dateFrom=2026-01-01&dateTo=2026-12-31&accountId=account-1",
    );
  });
});

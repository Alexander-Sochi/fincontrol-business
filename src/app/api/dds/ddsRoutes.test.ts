import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as getReport } from "./GetDate/[...date]/route";
import { GET as getBalances } from "./AccountBalance/GetByDateRange/route";

const mocks = vi.hoisted(() => ({ cookies: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: mocks.cookies }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("DDS API proxies", () => {
  it("forwards the same dates and account to report and balances", async () => {
    vi.stubEnv("URL_BACK", "https://backend.example");
    mocks.cookies.mockResolvedValue({ get: () => ({ value: "test-token" }) });
    const fetchMock = vi.fn().mockImplementation(async () =>
      new Response(JSON.stringify({ accounts: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await getReport(
      new NextRequest(
        "http://localhost/api/dds/GetDate/2026-01-01/2026-12-31?accountId=account-1&month=9",
      ),
      { params: Promise.resolve({ date: ["2026-01-01", "2026-12-31"] }) },
    );
    await getBalances(
      new NextRequest(
        "http://localhost/api/dds/AccountBalance/GetByDateRange?dateFrom=2026-01-01&dateTo=2026-12-31&accountId=account-1",
      ),
    );

    const reportUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(reportUrl.pathname).toBe("/finapi/DDS/GetDate");
    expect(Object.fromEntries(reportUrl.searchParams)).toEqual({
      dateTo: "2026-01-01",
      dateEnd: "2026-12-31",
      accountId: "account-1",
      month: "9",
    });
    const balanceUrl = new URL(fetchMock.mock.calls[1][0] as string);
    expect(balanceUrl.pathname).toBe("/finapi/AccountBalance/GetByDateRange");
    expect(Object.fromEntries(balanceUrl.searchParams)).toEqual({
      dateFrom: "2026-01-01",
      dateTo: "2026-12-31",
      accountId: "account-1",
    });
  });
});

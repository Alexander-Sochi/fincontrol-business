import { beforeEach, expect, it, vi } from "vitest";

import { getReconciliationBanks } from "./bankReconciliation";

const mocks = vi.hoisted(() => ({ getBankOAuthStatus: vi.fn() }));
vi.mock("@/lib/bankIntegrationApi", () => ({
  getBankOAuthStatus: mocks.getBankOAuthStatus,
}));

beforeEach(() => mocks.getBankOAuthStatus.mockReset());

it("shows the connected Tochka bank using its integration status", async () => {
  mocks.getBankOAuthStatus.mockResolvedValue({ connected: true, hasAccessToken: true });

  expect(await getReconciliationBanks()).toEqual([{
    code: "tochka",
    name: "Точка Банк",
    connected: true,
    supported: true,
  }]);
  expect(mocks.getBankOAuthStatus).toHaveBeenCalledWith("tochka");
});

it("does not offer reconciliation when Tochka has no access token", async () => {
  mocks.getBankOAuthStatus.mockResolvedValue({ connected: false, hasAccessToken: false });

  expect((await getReconciliationBanks())[0]?.connected).toBe(false);
});

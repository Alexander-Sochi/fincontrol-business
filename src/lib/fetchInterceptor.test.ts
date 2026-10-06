import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const nativeFetch = window.fetch;

describe("fetch interceptor", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    window.fetch = nativeFetch;
    vi.resetModules();
  });

  it("refreshes the session and retries once after a 403 response", async () => {
    const fetchMock = vi
      .fn<typeof window.fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), { status: 200 }),
      );

    window.fetch = fetchMock;

    await import("./fetchInterceptor");

    const response = await window.fetch("/api/transaction");

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/transaction",
      expect.objectContaining({ credentials: "same-origin" }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/auth/refreshToken",
      expect.objectContaining({
        credentials: "same-origin",
        method: "GET",
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/api/transaction",
      expect.objectContaining({
        credentials: "same-origin",
        skipAuthRefresh: true,
      }),
    );
  });
});

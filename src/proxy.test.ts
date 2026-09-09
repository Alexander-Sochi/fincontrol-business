import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "./proxy";
import { COOKIE_NAMES } from "./lib/cookieNames";

describe("protected platform pages", () => {
  for (const path of ["/desktop", "/planning/payment-calendar"]) {
    it(`redirects anonymous users from ${path} to login`, async () => {
      const response = await proxy(
        new NextRequest(`https://example.test${path}`),
      );
      const location = new URL(response.headers.get("location")!);
      expect(location.pathname).toBe("/login");
      expect(location.searchParams.get("from")).toBe(path);
    });
    it(`redirects expired subscriptions from ${path} to renewal`, async () => {
      const request = new NextRequest(`https://example.test${path}`);
      request.cookies.set(COOKIE_NAMES.ACCESS, "test");
      request.cookies.set(COOKIE_NAMES.REFRESH, "test");
      request.cookies.set(COOKIE_NAMES.EXPIRES, "2000-01-01");
      const response = await proxy(request);
      expect(new URL(response.headers.get("location")!).pathname).toBe(
        "/subscription",
      );
    });
    it(`allows an active session on ${path}`, async () => {
      const request = new NextRequest(`https://example.test${path}`);
      request.cookies.set(COOKIE_NAMES.ACCESS, "test");
      request.cookies.set(COOKIE_NAMES.REFRESH, "test");
      request.cookies.set(COOKIE_NAMES.EXPIRES, "2099-01-01");
      const response = await proxy(request);
      expect(response.headers.get("location")).toBeNull();
    });
  }
});

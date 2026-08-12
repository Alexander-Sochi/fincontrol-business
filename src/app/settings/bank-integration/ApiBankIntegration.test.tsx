import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ApiBankIntegration from "./ApiBankIntegration";

const mocks = vi.hoisted(() => ({
  routerReplace: vi.fn(),
  routerRefresh: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  toastInfo: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mocks.routerReplace,
    refresh: mocks.routerRefresh,
  }),
}));

vi.mock("sonner", () => ({
  toast: {
    success: mocks.toastSuccess,
    error: mocks.toastError,
    info: mocks.toastInfo,
  },
}));

type FetchMockOptions = {
  wbStatus?: ReturnType<typeof createStatus>;
  raiffeisenStatus?: ReturnType<typeof createStatus>;
  raiffeisenStatusResponse?: Promise<Response> | Response;
  statementSyncStatus?: unknown;
  statementSyncStatusResponse?: Promise<Response> | Response;
  enqueueResponse?: Promise<Response> | Response;
  connectResponse?: Promise<Response> | Response;
  raiffeisenConnectResponse?: Promise<Response> | Response;
  raiffeisenDisconnectResponse?: Promise<Response> | Response;
  syncResponse?: Promise<Response> | Response;
};

function createStatus(connected: boolean, accessTokenExpired = false) {
  return {
    connected,
    useSandbox: false,
    hasAccessToken: connected,
    hasRefreshToken: connected,
    accessTokenExpired,
    connectionSource: connected ? "oauth" : null,
    maskedAccessToken: connected ? "abcd...wxyz" : null,
    connectedAt: connected ? "2026-06-29T10:00:00Z" : null,
    expiresAt: connected ? "2026-07-29T10:00:00Z" : null,
    updatedAt: "2026-06-29T10:00:00Z",
  };
}

function createStatementSyncJob(status: "running" | "succeeded" | "failed") {
  return {
    id: "job-123",
    bankCode: "wb-bank",
    syncType: "initial",
    status,
    from: "2026-07-01T00:00:00Z",
    to: "2026-07-12T00:00:00Z",
    processedUntil: status === "succeeded" ? "2026-07-12T00:00:00Z" : null,
    progressPercent:
      status === "succeeded" ? 100 : status === "failed" ? 30 : 45,
    estimatedSeconds: 240,
    estimatedRemainingSeconds: status === "running" ? 180 : 0,
    accountsProcessed: status === "running" ? 1 : 2,
    operationsLoaded: status === "running" ? 7 : 15,
    attempts: status === "failed" ? 3 : 1,
    maxAttempts: 3,
    errorMessage: status === "failed" ? "Банк временно не отдал выписку" : null,
    requestedAt: "2026-07-12T10:00:00Z",
    startedAt: "2026-07-12T10:01:00Z",
    completedAt: status === "running" ? null : "2026-07-12T10:05:00Z",
  };
}

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function installFetchMock(options: FetchMockOptions = {}) {
  let wbStatus = options.wbStatus ?? createStatus(false);
  let raiffeisenStatus = options.raiffeisenStatus ?? createStatus(false);

  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;
      const pathname = url.split("?")[0];

      if (url.startsWith("/api/bank-statements/sync/status")) {
        return (
          options.statementSyncStatusResponse ??
          jsonResponse(options.statementSyncStatus ?? { jobs: [] })
        );
      }

      if (
        pathname === "/api/bank-statements/wb-bank/sync/enqueue" &&
        init?.method === "POST"
      ) {
        return options.enqueueResponse ?? jsonResponse({ success: true });
      }

      if (pathname.endsWith("/status")) {
        if (url.includes("/raiffeisen/")) {
          return (
            options.raiffeisenStatusResponse ?? jsonResponse(raiffeisenStatus)
          );
        }

        return jsonResponse(
          url.includes("/wb-bank/") ? wbStatus : createStatus(false),
        );
      }

      if (pathname === "/api/bank-oauth/raiffeisen/connect") {
        return (
          options.raiffeisenConnectResponse ??
          jsonResponse({
            authUrl:
              "https://oauth.raiffeisen.ru/authorize?state=raiffeisen-test",
            stateExpiresAt: "2026-06-30T10:10:00Z",
          })
        );
      }

      if (pathname === "/api/bank-oauth/wb-bank/connect") {
        return (
          options.connectResponse ??
          jsonResponse({
            authUrl: "https://api.wildberries.ru/oauth/authorize?state=test",
            stateExpiresAt: "2026-06-29T10:10:00Z",
          })
        );
      }

      if (
        pathname === "/api/bank-oauth/wb-bank/disconnect" &&
        init?.method === "DELETE"
      ) {
        wbStatus = createStatus(false);
        return jsonResponse({ success: true });
      }

      if (
        pathname === "/api/bank-oauth/raiffeisen/disconnect" &&
        init?.method === "DELETE"
      ) {
        const response =
          options.raiffeisenDisconnectResponse ??
          jsonResponse({ success: true });
        raiffeisenStatus = createStatus(false);
        return response;
      }

      if (
        pathname === "/api/bank-oauth/wb-bank/sync" &&
        init?.method === "POST"
      ) {
        return (
          options.syncResponse ??
          jsonResponse({
            accountsProcessed: 2,
            operationsLoaded: 15,
            from: "2026-05-30T10:00:00Z",
            to: "2026-06-29T10:00:00Z",
          })
        );
      }

      throw new Error(`Неожиданный запрос в тесте: ${url}`);
    },
  );

  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function getWbCard() {
  const heading = screen.getByRole("heading", { name: "WB Банк" });
  const card = heading.closest<HTMLElement>("[data-bank-provider='wb-bank']");

  if (!card) {
    throw new Error("Карточка WB Банка не найдена");
  }

  return card;
}

function getRaiffeisenCard() {
  const heading = screen.getByRole("heading", { name: "Райффайзенбанк" });
  const card = heading.closest<HTMLElement>(
    "[data-bank-provider='raiffeisen']",
  );

  if (!card) {
    throw new Error("Карточка Райффайзенбанка не найдена");
  }

  return card;
}

function getInitialImportDateInput(card: HTMLElement) {
  const input = card.querySelector<HTMLInputElement>("input[type='date']");

  if (!input) {
    throw new Error(
      "РџРѕР»Рµ РґР°С‚С‹ РЅР°С‡Р°Р»Р° Р·Р°РіСЂСѓР·РєРё РЅРµ РЅР°Р№РґРµРЅРѕ",
    );
  }

  return input;
}

beforeEach(() => {
  window.history.replaceState({}, "", "/settings/integrations/tbank");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("интеграция WB Банка", () => {
  it("показывает отключённое состояние", async () => {
    installFetchMock({ wbStatus: createStatus(false) });
    render(<ApiBankIntegration />);

    const card = getWbCard();
    await waitFor(() => {
      expect(within(card).getAllByText("Не подключено").length).toBeGreaterThan(
        0,
      );
    });
    expect(
      within(card).getByRole("button", { name: "Подключить" }),
    ).toBeEnabled();
  });

  it("показывает подключённое состояние", async () => {
    installFetchMock({ wbStatus: createStatus(true) });
    render(<ApiBankIntegration />);

    const card = getWbCard();
    await waitFor(() => {
      expect(within(card).getAllByText("Подключено").length).toBeGreaterThan(0);
    });
    expect(
      within(card).getByRole("button", { name: "Загрузить операции" }),
    ).toBeEnabled();
    expect(
      within(card).getByRole("button", { name: "Отключить" }),
    ).toBeEnabled();
  });

  it("показывает истёкшее подключение и кнопку обновления", async () => {
    const status = createStatus(true, true);
    installFetchMock({
      wbStatus: { ...status, hasAccessToken: true },
    });
    render(<ApiBankIntegration />);

    const card = getWbCard();
    await waitFor(() => {
      expect(
        within(card).getAllByText("Срок подключения истёк").length,
      ).toBeGreaterThan(0);
    });
    expect(
      within(card).getByRole("button", { name: "Обновить подключение" }),
    ).toBeEnabled();
    expect(
      within(card).getByRole("button", { name: "Загрузить операции" }),
    ).toBeDisabled();
  });

  it("скрывает загрузку выписок и не запускает polling при истёкшем токене", async () => {
    const fetchMock = installFetchMock({
      wbStatus: createStatus(true, true),
      statementSyncStatus: { jobs: [createStatementSyncJob("running")] },
    });
    render(<ApiBankIntegration />);

    const card = getWbCard();
    await waitFor(() => {
      expect(
        within(card).getAllByText("Срок подключения истёк").length,
      ).toBeGreaterThan(0);
    });

    expect(
      within(card).queryByText("Загрузка выписок"),
    ).not.toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Обновить подключение" }),
    ).toBeEnabled();
    expect(
      fetchMock.mock.calls.some(([input]) =>
        String(input).startsWith("/api/bank-statements/sync/status"),
      ),
    ).toBe(false);
  });

  it("выполняет полноценный redirect на authUrl", async () => {
    const fetchMock = installFetchMock();
    const redirect = vi.fn();
    render(<ApiBankIntegration onOAuthRedirect={redirect} />);

    const card = getWbCard();
    const connectButton = within(card).getByRole("button", {
      name: "Подключить",
    });
    await waitFor(() => expect(connectButton).toBeEnabled());
    fireEvent.change(getInitialImportDateInput(card), {
      target: { value: "2026-05-01" },
    });
    fireEvent.click(connectButton);

    await waitFor(() => {
      expect(redirect).toHaveBeenCalledWith(
        "https://api.wildberries.ru/oauth/authorize?state=test",
      );
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/bank-oauth/wb-bank/connect?initialImportFrom=2026-05-01",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("does not start OAuth when initial import date is in the future", async () => {
    const fetchMock = installFetchMock();
    render(<ApiBankIntegration />);

    const card = getWbCard();
    const [connectButton] = within(card).getAllByRole("button");
    await waitFor(() => expect(connectButton).toBeEnabled());
    fireEvent.change(getInitialImportDateInput(card), {
      target: { value: "2999-01-01" },
    });
    fireEvent.click(connectButton);

    expect(mocks.toastError).toHaveBeenCalledTimes(1);
    expect(
      fetchMock.mock.calls.some(([input]) =>
        String(input).startsWith("/api/bank-oauth/wb-bank/connect"),
      ),
    ).toBe(false);
  });
  it("обрабатывает успешный callback, очищает query и обновляет статус", async () => {
    window.history.replaceState(
      {},
      "",
      "/settings/integrations/tbank?bank=wb-bank&status=connected&section=banks",
    );
    const fetchMock = installFetchMock({ wbStatus: createStatus(true) });
    render(<ApiBankIntegration />);

    await waitFor(() => {
      expect(mocks.toastSuccess).toHaveBeenCalledWith(
        "WB Банк успешно подключён",
      );
    });
    expect(mocks.routerReplace).toHaveBeenCalledWith(
      "/settings/integrations/tbank?section=banks",
      { scroll: false },
    );
    await waitFor(() => {
      const statusCalls = fetchMock.mock.calls.filter(([input]) =>
        String(input).includes("/wb-bank/status"),
      );
      expect(statusCalls.length).toBeGreaterThanOrEqual(2);
    });
  });

  it("показывает статус загрузки выписок после OAuth callback", async () => {
    window.history.replaceState(
      {},
      "",
      "/settings/integrations/tbank?bank=wb-bank&status=connected&bankStatementSyncJobId=job-123&bankStatementSyncStatus=running&bankStatementSyncEstimatedSeconds=180&section=banks",
    );
    const fetchMock = installFetchMock({
      wbStatus: createStatus(true),
      statementSyncStatus: { jobs: [createStatementSyncJob("running")] },
    });
    render(<ApiBankIntegration />);

    const card = getWbCard();
    await waitFor(() => {
      expect(
        within(card).getAllByText("Загрузка выписок").length,
      ).toBeGreaterThan(0);
    });
    expect(within(card).getByText("Операций: 7")).toBeInTheDocument();
    expect(within(card).getByText("Осталось: 3 мин.")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/bank-statements/sync/status?bankCode=wb-bank",
      expect.objectContaining({ method: "GET" }),
    );
    expect(mocks.routerReplace).toHaveBeenCalledWith(
      "/settings/integrations/tbank?section=banks",
      { scroll: false },
    );
  });

  it("повторяет загрузку выписок через enqueue endpoint после failed job", async () => {
    window.history.replaceState(
      {},
      "",
      "/settings/integrations/tbank?bank=wb-bank&status=connected&bankStatementSyncJobId=job-123&bankStatementSyncStatus=failed",
    );
    const fetchMock = installFetchMock({
      wbStatus: createStatus(true),
    });
    render(<ApiBankIntegration />);

    const card = getWbCard();
    const retryButton = await waitFor(() =>
      within(card).getByRole("button", { name: "Повторить загрузку" }),
    );
    fireEvent.click(retryButton);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bank-statements/wb-bank/sync/enqueue",
        expect.objectContaining({ method: "POST" }),
      );
    });
  });

  it("показывает сообщение backend при ошибке callback", async () => {
    const message = "Банк отклонил запрос на подключение";
    window.history.replaceState(
      {},
      "",
      `/settings/integrations/tbank?bank=wb-bank&status=error&message=${encodeURIComponent(message)}`,
    );
    installFetchMock();
    render(<ApiBankIntegration />);

    await waitFor(() => {
      expect(mocks.toastError).toHaveBeenCalledWith(message);
    });
    expect(mocks.routerReplace).toHaveBeenCalledWith(
      "/settings/integrations/tbank",
      { scroll: false },
    );
  });

  it("подтверждает и выполняет отключение", async () => {
    const fetchMock = installFetchMock({ wbStatus: createStatus(true) });
    render(<ApiBankIntegration />);

    const card = getWbCard();
    const disconnectButton = await waitFor(() =>
      within(card).getByRole("button", { name: "Отключить" }),
    );
    fireEvent.click(disconnectButton);

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Отключить WB Банк?")).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "Автоматическая загрузка новых операций будет остановлена.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Отключить" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bank-oauth/wb-bank/disconnect",
        expect.objectContaining({ method: "DELETE" }),
      );
    });
    await waitFor(() => {
      expect(within(card).getAllByText("Не подключено").length).toBeGreaterThan(
        0,
      );
    });
  });

  it("блокирует повторный Connect при двойном нажатии", async () => {
    let resolveConnect: ((response: Response) => void) | undefined;
    const connectResponse = new Promise<Response>((resolve) => {
      resolveConnect = resolve;
    });
    const fetchMock = installFetchMock({ connectResponse });
    const redirect = vi.fn();
    render(<ApiBankIntegration onOAuthRedirect={redirect} />);

    const card = getWbCard();
    const connectButton = within(card).getByRole("button", {
      name: "Подключить",
    });
    await waitFor(() => expect(connectButton).toBeEnabled());
    fireEvent.change(getInitialImportDateInput(card), {
      target: { value: "2026-05-01" },
    });
    fireEvent.click(connectButton);
    fireEvent.click(connectButton);

    const connectCalls = fetchMock.mock.calls.filter(
      ([input]) =>
        String(input) ===
        "/api/bank-oauth/wb-bank/connect?initialImportFrom=2026-05-01",
    );
    expect(connectCalls).toHaveLength(1);

    await act(async () => {
      resolveConnect?.(
        jsonResponse({
          authUrl: "https://api.wildberries.ru/oauth/authorize?state=double",
          stateExpiresAt: "2026-06-29T10:10:00Z",
        }),
      );
    });
    await waitFor(() => expect(redirect).toHaveBeenCalledTimes(1));
  });

  it("выполняет ручную синхронизацию без useSandbox", async () => {
    let resolveSync: ((response: Response) => void) | undefined;
    const syncResponse = new Promise<Response>((resolve) => {
      resolveSync = resolve;
    });
    const fetchMock = installFetchMock({
      wbStatus: createStatus(true),
      syncResponse,
    });
    render(<ApiBankIntegration />);

    const card = getWbCard();
    const syncButton = await waitFor(() =>
      within(card).getByRole("button", { name: "Загрузить операции" }),
    );
    fireEvent.click(syncButton);

    await waitFor(() => {
      expect(
        within(card).getByRole("button", { name: "Загрузка операций…" }),
      ).toBeDisabled();
    });
    const syncCall = fetchMock.mock.calls.find(
      ([input]) => String(input) === "/api/bank-oauth/wb-bank/sync",
    );
    const requestBody = JSON.parse(String(syncCall?.[1]?.body)) as Record<
      string,
      unknown
    >;
    expect(syncCall?.[1]?.method).toBe("POST");
    expect(requestBody.from).toEqual(expect.any(String));
    expect(requestBody.to).toEqual(expect.any(String));
    expect(requestBody).not.toHaveProperty("useSandbox");

    await act(async () => {
      resolveSync?.(
        jsonResponse({
          accountsProcessed: 2,
          operationsLoaded: 15,
          from: requestBody.from,
          to: requestBody.to,
        }),
      );
    });
    await waitFor(() => {
      expect(mocks.toastSuccess).toHaveBeenCalledWith(
        "Загружено операций: 15. Обработано счетов: 2.",
      );
    });
  });
});

describe("интеграция Райффайзенбанка", () => {
  it("показывает загрузку, затем статус и даты подключения", async () => {
    let resolveStatus: ((response: Response) => void) | undefined;
    const statusResponse = new Promise<Response>((resolve) => {
      resolveStatus = resolve;
    });
    const fetchMock = installFetchMock({
      raiffeisenStatusResponse: statusResponse,
    });
    render(<ApiBankIntegration />);

    const card = getRaiffeisenCard();
    expect(
      within(card).getByRole("img", { name: "Логотип Райффайзенбанка" }),
    ).toHaveAttribute("src", "/bank-logos/raiffeisen.svg");
    expect(
      within(card).getByRole("button", { name: "Подключить" }),
    ).toBeDisabled();
    expect(
      within(card).getAllByText("Загрузка статуса").length,
    ).toBeGreaterThan(0);

    await act(async () => {
      resolveStatus?.(jsonResponse(createStatus(true)));
    });

    await waitFor(() => {
      expect(within(card).getAllByText("Подключено").length).toBeGreaterThan(0);
    });
    expect(within(card).getByText("Подключён")).toBeInTheDocument();
    expect(within(card).getByText("Действует до")).toBeInTheDocument();
    expect(within(card).getByText(/29 июня 2026/)).toBeInTheDocument();
    expect(within(card).getByText(/29 июля 2026/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/bank-oauth/raiffeisen/status",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("начинает подключение через backend и перенаправляет на authUrl", async () => {
    const fetchMock = installFetchMock();
    const redirect = vi.fn();
    render(<ApiBankIntegration onOAuthRedirect={redirect} />);

    const card = getRaiffeisenCard();
    const connectButton = within(card).getByRole("button", {
      name: "Подключить",
    });
    await waitFor(() => expect(connectButton).toBeEnabled());
    fireEvent.change(getInitialImportDateInput(card), {
      target: { value: "2026-05-01" },
    });
    fireEvent.click(connectButton);

    await waitFor(() => {
      expect(redirect).toHaveBeenCalledWith(
        "https://oauth.raiffeisen.ru/authorize?state=raiffeisen-test",
      );
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/bank-oauth/raiffeisen/connect?initialImportFrom=2026-05-01",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("показывает ошибку загрузки статуса", async () => {
    const message = "Райффайзенбанк временно недоступен";
    installFetchMock({
      raiffeisenStatusResponse: jsonResponse({ message }, 503),
    });
    render(<ApiBankIntegration />);

    const card = getRaiffeisenCard();
    await waitFor(() => {
      expect(within(card).getByText(message)).toBeInTheDocument();
    });
    expect(
      within(card).getAllByText("Ошибка подключения").length,
    ).toBeGreaterThan(0);
  });

  it("предупреждает об истёкшем токене", async () => {
    installFetchMock({
      raiffeisenStatus: createStatus(true, true),
    });
    render(<ApiBankIntegration />);

    const card = getRaiffeisenCard();
    await waitFor(() => {
      expect(
        within(card).getByText(
          "Токен доступа истёк. Переподключите банк, чтобы восстановить доступ.",
        ),
      ).toBeInTheDocument();
    });
    expect(
      within(card).getByRole("button", { name: "Переподключить" }),
    ).toBeEnabled();
  });

  it("подтверждает отключение и повторно загружает статус", async () => {
    const fetchMock = installFetchMock({
      raiffeisenStatus: createStatus(true),
    });
    render(<ApiBankIntegration />);

    const card = getRaiffeisenCard();
    const disconnectButton = await waitFor(() =>
      within(card).getByRole("button", { name: "Отключить" }),
    );
    fireEvent.click(disconnectButton);

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText("Отключить Райффайзенбанк?"),
    ).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Отключить" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bank-oauth/raiffeisen/disconnect",
        expect.objectContaining({ method: "DELETE" }),
      );
    });
    await waitFor(() => {
      expect(within(card).getAllByText("Не подключено").length).toBeGreaterThan(
        0,
      );
    });
    const statusCalls = fetchMock.mock.calls.filter(
      ([input]) => String(input) === "/api/bank-oauth/raiffeisen/status",
    );
    expect(statusCalls.length).toBeGreaterThanOrEqual(2);
  });

  it("обрабатывает успешный OAuth-возврат", async () => {
    window.history.replaceState(
      {},
      "",
      "/settings/integrations/tbank?bank=raiffeisen&status=connected&section=banks",
    );
    const fetchMock = installFetchMock({
      raiffeisenStatus: createStatus(true),
    });
    render(<ApiBankIntegration />);

    await waitFor(() => {
      expect(mocks.toastSuccess).toHaveBeenCalledWith(
        "Райффайзенбанк успешно подключён",
      );
    });
    expect(mocks.routerReplace).toHaveBeenCalledWith(
      "/settings/integrations/tbank?section=banks",
      { scroll: false },
    );
    await waitFor(() => {
      const statusCalls = fetchMock.mock.calls.filter(
        ([input]) => String(input) === "/api/bank-oauth/raiffeisen/status",
      );
      expect(statusCalls.length).toBeGreaterThanOrEqual(2);
    });
  });

  it("обрабатывает ошибочный OAuth-возврат", async () => {
    const message = "Райффайзенбанк отклонил подключение";
    window.history.replaceState(
      {},
      "",
      `/settings/integrations/tbank?bank=raiffeisen&status=error&message=${encodeURIComponent(message)}`,
    );
    installFetchMock();
    render(<ApiBankIntegration />);

    await waitFor(() => {
      expect(mocks.toastError).toHaveBeenCalledWith(message);
    });
    expect(mocks.routerReplace).toHaveBeenCalledWith(
      "/settings/integrations/tbank",
      { scroll: false },
    );
  });
});

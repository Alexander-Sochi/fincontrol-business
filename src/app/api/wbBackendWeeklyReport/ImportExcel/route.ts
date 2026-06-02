import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAMES } from "@/lib/cookieNames";
import { getReportBackendBaseUrl } from "@/lib/reportBackend";
export async function POST(req: NextRequest) {
  const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;

  if (!token) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("file") as Blob;

  if (!file) {
    return NextResponse.json({ error: "Файл не передан" }, { status: 400 });
  }

  const backendResponse = await fetch(
    `${getReportBackendBaseUrl()}/finapi/MountFinancialReportWB/ImportExcel`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    },
  );

  if (!backendResponse.ok) {
    const errText = await backendResponse.text();
    return NextResponse.json(
      { error: errText || "Не удалось импортировать отчет Wildberries." },
      { status: backendResponse.status },
    );
  }

  return NextResponse.json({ success: true });
}

import { proxyWbAvailablePeriod } from "@/lib/reportsWbProxy";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ report: string }> },
) {
  const { report } = await params;
  return proxyWbAvailablePeriod(report);
}

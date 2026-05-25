import { proxyABCReport } from "../shared";

export async function GET(req: Request) {
  return proxyABCReport(req, "ProductType");
}

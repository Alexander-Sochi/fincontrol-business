// import { NextResponse } from "next/server";
// import { cookies } from "next/headers";

// export async function GET(req: Request) {
//   try {
//     const { searchParams } = new URL(req.url);

//     const tax = searchParams.get("tax") ?? "0";
//     const kpiManager = searchParams.get("kpiManager") ?? "0";

//     // Заголовки приходят в lowercase
//     const headers = Object.fromEntries(req.headers);

//     const dateFrom = headers["datefrom"];
//     const dateTo = headers["dateto"];

//     if (!dateFrom || !dateTo) {
//       return NextResponse.json(
//         { error: "Не переданы обязательные заголовки dateFrom/dateTo" },
//         { status: 400 }
//       );
//     }

//     const token = cookies().get("access_token")?.value;
//     if (!token) {
//       return NextResponse.json({ error: "Not authorized" }, { status: 401 });
//     }

//     const backendUrl = `${process.env.URL_BACK}/finapi/ABC/Barcode?tax=${tax}&kpiManager=${kpiManager}`;

//     const res = await fetch(backendUrl, {
//       method: "GET",
//       headers: {
//         "dateFrom": dateFrom,
//         "dateTo": dateTo,
//         "Authorization": `Bearer ${token}`,
//         "accept": "*/*"
//       }
//     });

//     if (!res.ok) {
//       return NextResponse.json(
//         { error: "Не удалось получить данные ABC" },
//         { status: res.status }
//       );
//     }

//     const data = await res.json();
//     return NextResponse.json(data);

//   } catch (error) {
//     console.error("Ошибка API ABC:", error);
//     return NextResponse.json({ error: "Серверная ошибка" }, { status: 500 });
//   }
// }
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const tax = searchParams.get("tax") ?? "0";
    const kpiManager = searchParams.get("kpiManager") ?? "0";
    const view = searchParams.get("view") ?? "Default"; // Default если нет

    const headers = Object.fromEntries(req.headers);
    const dateFrom = headers["datefrom"];
    const dateTo = headers["dateto"];

    if (!dateFrom || !dateTo) {
      return NextResponse.json(
        { error: "Не переданы обязательные заголовки dateFrom/dateTo" },
        { status: 400 }
      );
    }

    const token = (await cookies()).get("access_token")?.value;
    if (!token) {
      return NextResponse.json({ error: "Not authorized" }, { status: 401 });
    }

    if (!process.env.URL_BACK) {
      return NextResponse.json({ error: "Backend URL not defined" }, { status: 500 });
    }

    // Всегда используем Barcode
    const backendUrl = `${process.env.URL_BACK}/finapi/ABC/Barcode?tax=${tax}&kpiManager=${kpiManager}&view=${view}`;
    console.log("[API ABC] Backend URL:", backendUrl);

    const res = await fetch(backendUrl, {
      method: "GET",
      headers: {
        datefrom: dateFrom,
        dateto: dateTo,
        Authorization: `Bearer ${token}`,
        accept: "*/*",
      },
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[API ABC] Backend error:", text);
      return NextResponse.json(
        { error: "Не удалось получить данные ABC", details: text },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);

  } catch (error) {
    console.error("[API ABC] Server error:", error);
    return NextResponse.json({ error: "Серверная ошибка" }, { status: 500 });
  }
}

import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const WIDTH = 1600;
const HEIGHT = 1100;
const OUT_DIR = path.resolve("public", "landing-screenshots");

const palette = {
  ink: "#0f172a",
  slate: "#475569",
  muted: "#64748b",
  line: "#e2e8f0",
  softLine: "#edf2f7",
  panel: "#ffffff",
  surface: "#f8fafc",
  blue: "#2563eb",
  sky: "#38bdf8",
  cyan: "#06b6d4",
  emerald: "#10b981",
  amber: "#f59e0b",
  rose: "#f43f5e",
  violet: "#7c3aed",
  navy: "#0b1220",
};

const navItems = [
  ["Рабочий стол", "01"],
  ["Отчеты", "02"],
  ["ДДС", "03"],
  ["ОПиУ", "04"],
  ["ABC", "05"],
  ["Журнал", "06"],
  ["Банки", "07"],
  ["Настройки", "08"],
];

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function attrs(options = {}) {
  return Object.entries(options)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${key}="${esc(value)}"`)
    .join(" ");
}

function rect(x, y, w, h, options = {}) {
  return `<rect ${attrs({
    x,
    y,
    width: w,
    height: h,
    rx: options.rx ?? 0,
    ry: options.ry ?? options.rx ?? 0,
    fill: options.fill ?? "none",
    stroke: options.stroke,
    "stroke-width": options.strokeWidth,
    opacity: options.opacity,
    filter: options.filter,
  })}/>`;
}

function circle(cx, cy, r, options = {}) {
  return `<circle ${attrs({
    cx,
    cy,
    r,
    fill: options.fill ?? "none",
    stroke: options.stroke,
    "stroke-width": options.strokeWidth,
    opacity: options.opacity,
    filter: options.filter,
  })}/>`;
}

function line(x1, y1, x2, y2, options = {}) {
  return `<line ${attrs({
    x1,
    y1,
    x2,
    y2,
    stroke: options.stroke ?? palette.line,
    "stroke-width": options.strokeWidth ?? 1,
    "stroke-linecap": options.linecap ?? "round",
    opacity: options.opacity,
  })}/>`;
}

function pathEl(d, options = {}) {
  return `<path ${attrs({
    d,
    fill: options.fill ?? "none",
    stroke: options.stroke,
    "stroke-width": options.strokeWidth,
    "stroke-linecap": options.linecap ?? "round",
    "stroke-linejoin": options.linejoin ?? "round",
    opacity: options.opacity,
    filter: options.filter,
  })}/>`;
}

function text(x, y, value, options = {}) {
  return `<text ${attrs({
    x,
    y,
    fill: options.fill ?? palette.ink,
    "font-family": "Segoe UI, Arial, sans-serif",
    "font-size": options.size ?? 20,
    "font-weight": options.weight ?? 400,
    "letter-spacing": options.letterSpacing,
    "text-anchor": options.anchor,
    opacity: options.opacity,
  })}>${esc(value)}</text>`;
}

function pill(x, y, label, options = {}) {
  const size = options.size ?? 17;
  const width = options.width ?? 22 + label.length * (size * 0.56);
  const height = options.height ?? 34;
  const fill = options.fill ?? "#eff6ff";
  const stroke = options.stroke ?? "#bfdbfe";
  const color = options.color ?? palette.blue;
  return [
    rect(x, y, width, height, { rx: height / 2, fill, stroke }),
    text(x + width / 2, y + height / 2 + size * 0.34, label, {
      size,
      weight: options.weight ?? 700,
      fill: color,
      anchor: "middle",
      letterSpacing: options.letterSpacing,
    }),
  ].join("");
}

function miniIcon(x, y, label, fill, color = "#ffffff") {
  return [
    rect(x, y, 42, 42, { rx: 13, fill }),
    text(x + 21, y + 27, label, {
      size: label.length > 1 ? 12 : 17,
      weight: 800,
      fill: color,
      anchor: "middle",
    }),
  ].join("");
}

function posterHeader(title, subtitle, accent, tag = "fincontrol-business") {
  return [
    rect(64, 48, 1472, 1004, {
      rx: 46,
      fill: "#f8fafc",
      stroke: "#e2e8f0",
      filter: "url(#softShadow)",
    }),
    rect(64, 48, 1472, 178, { rx: 46, fill: "url(#topBand)" }),
    pathEl("M64 188 C420 236 765 142 1124 184 C1308 205 1438 244 1536 226 L1536 48 L64 48 Z", {
      fill: "#ffffff",
      opacity: 0.12,
    }),
    pill(104, 86, tag, {
      fill: "rgba(255,255,255,0.18)",
      stroke: "rgba(255,255,255,0.26)",
      color: "#eaf2ff",
      width: 226,
      size: 15,
      letterSpacing: "0.04em",
    }),
    text(104, 153, title, { size: 42, weight: 800, fill: "#ffffff" }),
    text(106, 190, subtitle, { size: 19, weight: 500, fill: "#dbeafe" }),
    rect(1346, 86, 132, 66, { rx: 22, fill: "rgba(255,255,255,0.16)", stroke: "rgba(255,255,255,0.24)" }),
    text(1412, 116, "2026", { size: 18, weight: 800, fill: "#ffffff", anchor: "middle" }),
    text(1412, 141, "лендинг", { size: 14, weight: 600, fill: "#dbeafe", anchor: "middle" }),
    rect(1474, 82, 6, 74, { rx: 3, fill: accent, opacity: 0.95 }),
  ].join("");
}

function browserFrame(x, y, w, h, active, pageTitle, options = {}) {
  const chromeH = 58;
  const sideW = options.sideW ?? 168;
  const contentX = x + sideW;
  const contentY = y + chromeH;
  const contentW = w - sideW;
  const contentH = h - chromeH;
  const activeIndex = navItems.findIndex(([label]) => label === active);
  const activeY = y + chromeH + 98 + Math.max(0, activeIndex) * 58;

  const nav = navItems
    .map(([label, id], index) => {
      const yy = y + chromeH + 98 + index * 58;
      const isActive = label === active;
      return [
        isActive
          ? rect(x + 14, yy - 29, sideW - 28, 44, {
              rx: 16,
              fill: "rgba(37,99,235,0.22)",
              stroke: "rgba(147,197,253,0.26)",
            })
          : "",
        rect(x + 28, yy - 20, 28, 28, {
          rx: 9,
          fill: isActive ? "#2563eb" : "rgba(148,163,184,0.16)",
        }),
        text(x + 42, yy - 1, id, {
          size: 10,
          weight: 800,
          fill: isActive ? "#ffffff" : "#94a3b8",
          anchor: "middle",
        }),
        text(x + 68, yy, label, {
          size: 15,
          weight: isActive ? 700 : 500,
          fill: isActive ? "#eaf2ff" : "#cbd5e1",
        }),
      ].join("");
    })
    .join("");

  return {
    contentX,
    contentY,
    contentW,
    contentH,
    markup: [
      rect(x, y, w, h, {
        rx: 30,
        fill: "#ffffff",
        stroke: "#d9e2ee",
        filter: "url(#windowShadow)",
      }),
      rect(x, y, w, chromeH, { rx: 30, fill: "#f8fafc" }),
      rect(x, y + chromeH - 10, w, 10, { fill: "#f8fafc" }),
      circle(x + 32, y + 29, 7, { fill: "#fb7185" }),
      circle(x + 55, y + 29, 7, { fill: "#fbbf24" }),
      circle(x + 78, y + 29, 7, { fill: "#34d399" }),
      rect(x + 214, y + 16, 552, 26, { rx: 13, fill: "#eef2f7", stroke: "#e2e8f0" }),
      text(x + 490, y + 34, "app.fincontrol.business", {
        size: 13,
        weight: 700,
        fill: "#334155",
        anchor: "middle",
      }),
      text(x + w - 58, y + 35, "↻", { size: 20, weight: 700, fill: "#64748b" }),
      rect(x, y + chromeH, sideW, h - chromeH, { fill: palette.navy }),
      rect(x, y + chromeH, sideW, h - chromeH, { fill: "url(#sideShade)", opacity: 0.9 }),
      rect(contentX, contentY, contentW, contentH, { fill: "#f8fafc" }),
      rect(x + 22, y + chromeH + 24, 46, 46, { rx: 14, fill: "#172554", stroke: "rgba(147,197,253,0.2)" }),
      text(x + 45, y + chromeH + 54, "Ф", { size: 23, weight: 800, fill: "#93c5fd", anchor: "middle" }),
      text(x + 78, y + chromeH + 44, "ФинТандем", { size: 15, weight: 800, fill: "#dbeafe" }),
      text(x + 78, y + chromeH + 64, "AI", { size: 12, weight: 800, fill: "#67e8f9", letterSpacing: "0.18em" }),
      line(x + sideW, y + chromeH, x + sideW, y + h, { stroke: "rgba(148,163,184,0.22)" }),
      rect(x + 14, activeY - 29, 4, 44, { rx: 2, fill: options.accent ?? palette.blue }),
      nav,
      rect(contentX + 26, contentY + 20, contentW - 52, 70, {
        rx: 22,
        fill: "rgba(255,255,255,0.84)",
        stroke: "#e2e8f0",
      }),
      text(contentX + 54, contentY + 62, pageTitle, {
        size: 24,
        weight: 800,
        fill: palette.ink,
      }),
      pill(contentX + contentW - 370, contentY + 34, "ООО «Маркет Финанс»", {
        width: 198,
        height: 34,
        size: 13,
        fill: "#eef2ff",
        stroke: "#c7d2fe",
        color: "#4338ca",
      }),
      pill(contentX + contentW - 158, contentY + 34, "Баланс 18,4 млн ₽", {
        width: 128,
        height: 34,
        size: 12,
        fill: "#ecfdf5",
        stroke: "#bbf7d0",
        color: "#047857",
      }),
    ].join(""),
  };
}

function metricCard(x, y, w, h, label, value, hint, tone = palette.blue) {
  return [
    rect(x, y, w, h, {
      rx: 22,
      fill: "#ffffff",
      stroke: "#e2e8f0",
      filter: "url(#cardShadow)",
    }),
    rect(x + 18, y + 20, 42, 42, { rx: 13, fill: `${tone}1c`, stroke: `${tone}44` }),
    circle(x + 39, y + 41, 8, { fill: tone }),
    text(x + 72, y + 39, label, { size: 15, weight: 700, fill: palette.muted }),
    text(x + 72, y + 75, value, { size: 29, weight: 800, fill: palette.ink }),
    text(x + 72, y + 103, hint, { size: 14, weight: 600, fill: tone }),
  ].join("");
}

function tableRows(x, y, columns, rows, options = {}) {
  const rowH = options.rowH ?? 44;
  const headH = options.headH ?? 44;
  const widths = options.widths ?? columns.map(() => 130);
  const totalW = widths.reduce((sum, width) => sum + width, 0);
  let output = [
    rect(x, y, totalW, headH + rows.length * rowH, {
      rx: options.rx ?? 20,
      fill: "#ffffff",
      stroke: "#e2e8f0",
      filter: options.filter,
    }),
    rect(x, y, totalW, headH, { rx: options.rx ?? 20, fill: "#f1f5f9" }),
    rect(x, y + headH - 18, totalW, 18, { fill: "#f1f5f9" }),
  ];
  let xx = x;
  columns.forEach((col, index) => {
    output.push(
      text(xx + 18, y + 29, col, {
        size: 12,
        weight: 800,
        fill: "#64748b",
        letterSpacing: "0.08em",
      }),
    );
    if (index > 0) {
      output.push(line(xx, y + 10, xx, y + headH + rows.length * rowH - 10, { stroke: "#eef2f7" }));
    }
    xx += widths[index];
  });

  rows.forEach((row, rowIndex) => {
    const yy = y + headH + rowIndex * rowH;
    const tone = row.tone;
    output.push(rect(x + 8, yy + 5, totalW - 16, rowH - 10, {
      rx: 12,
      fill: row.highlight ?? (rowIndex % 2 ? "#ffffff" : "#fbfdff"),
      stroke: row.highlight ? tone ?? "#bfdbfe" : undefined,
      opacity: row.dim ? 0.62 : 1,
    }));
    xx = x;
    row.cells.forEach((cell, cellIndex) => {
      const cellText = typeof cell === "object" ? cell.text : cell;
      const fill = typeof cell === "object" ? cell.fill : cellIndex === 0 ? palette.ink : "#334155";
      const weight = typeof cell === "object" ? cell.weight : cellIndex === 0 ? 750 : 600;
      output.push(
        text(xx + 18, yy + 31, cellText, {
          size: typeof cell === "object" ? cell.size ?? 14 : 14,
          weight,
          fill,
        }),
      );
      xx += widths[cellIndex];
    });
  });

  return output.join("");
}

function lineChart(x, y, w, h, values, color, fillColor = `${palette.blue}18`) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const pts = values.map((value, index) => {
    const px = x + (index / (values.length - 1)) * w;
    const py = y + h - ((value - min) / range) * h;
    return [px, py];
  });
  const path = pts.map(([px, py], index) => `${index === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
  const area = `${path} L ${x + w} ${y + h} L ${x} ${y + h} Z`;
  return [
    rect(x - 12, y - 16, w + 24, h + 32, { rx: 20, fill: "#ffffff", stroke: "#e2e8f0" }),
    ...[0, 1, 2, 3].map((i) => line(x, y + (i * h) / 3, x + w, y + (i * h) / 3, { stroke: "#e2e8f0", opacity: 0.75 })),
    pathEl(area, { fill: fillColor }),
    pathEl(path, { stroke: color, strokeWidth: 5, linecap: "round" }),
    ...pts.map(([px, py]) => circle(px, py, 5, { fill: "#ffffff", stroke: color, strokeWidth: 3 })),
  ].join("");
}

function barChart(x, y, w, h, bars, colors) {
  const max = Math.max(...bars.map((bar) => Math.abs(bar.value)));
  const gap = 18;
  const barW = (w - gap * (bars.length - 1)) / bars.length;
  return [
    rect(x - 18, y - 26, w + 36, h + 70, { rx: 22, fill: "#ffffff", stroke: "#e2e8f0" }),
    ...[0, 1, 2, 3].map((i) => line(x, y + (i * h) / 3, x + w, y + (i * h) / 3, { stroke: "#edf2f7" })),
    ...bars.map((bar, index) => {
      const bh = Math.max(8, (Math.abs(bar.value) / max) * h);
      const bx = x + index * (barW + gap);
      const by = y + h - bh;
      const color = colors[index % colors.length];
      return [
        rect(bx, by, barW, bh, { rx: 9, fill: color }),
        text(bx + barW / 2, y + h + 28, bar.label, { size: 12, weight: 700, fill: "#64748b", anchor: "middle" }),
      ].join("");
    }),
  ].join("");
}

function donut(x, y, radius, values) {
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const circles = values
    .map((item) => {
      const dash = (item.value / 100) * circumference;
      const c = `<circle cx="${x}" cy="${y}" r="${radius}" fill="none" stroke="${item.color}" stroke-width="20" stroke-dasharray="${dash} ${circumference - dash}" stroke-dashoffset="${-offset}" stroke-linecap="round" transform="rotate(-90 ${x} ${y})"/>`;
      offset += dash;
      return c;
    })
    .join("");
  return [
    circle(x, y, radius, { stroke: "#e2e8f0", strokeWidth: 20 }),
    circles,
    text(x, y - 4, "76%", { size: 31, weight: 800, fill: palette.ink, anchor: "middle" }),
    text(x, y + 26, "A-сегмент", { size: 14, weight: 700, fill: palette.muted, anchor: "middle" }),
  ].join("");
}

function opiuScene() {
  const frame = browserFrame(104, 234, 1392, 740, "ОПиУ", "Отчет ОПиУ", {
    accent: palette.emerald,
  });
  const cx = frame.contentX;
  const cy = frame.contentY;
  const cw = frame.contentW;

  return svg([
    posterHeader(
      "ОПиУ без ручной сводки",
      "Выручка, маржа, операционная и чистая прибыль в одном управленческом отчете",
      palette.emerald,
    ),
    frame.markup,
    rect(cx + 34, cy + 112, cw - 68, 114, { rx: 26, fill: "url(#heroBlue)" }),
    text(cx + 64, cy + 154, "Прибыли и убытки", { size: 28, weight: 800, fill: "#ffffff" }),
    text(cx + 64, cy + 190, "Факт, план и детализация статей за январь-май 2026", {
      size: 16,
      weight: 600,
      fill: "#dbeafe",
    }),
    pill(cx + cw - 278, cy + 146, "Экспорт в Excel", {
      width: 152,
      fill: "rgba(255,255,255,0.18)",
      stroke: "rgba(255,255,255,0.24)",
      color: "#ffffff",
      size: 13,
    }),
    pill(cx + cw - 112, cy + 146, "План", {
      width: 72,
      fill: "rgba(255,255,255,0.18)",
      stroke: "rgba(255,255,255,0.24)",
      color: "#ffffff",
      size: 13,
    }),
    metricCard(cx + 34, cy + 254, 258, 130, "Выручка", "42 820 000 ₽", "+18% к плану", palette.blue),
    metricCard(cx + 314, cy + 254, 258, 130, "Валовая прибыль", "17 640 000 ₽", "Маржа 41,2%", palette.emerald),
    metricCard(cx + 594, cy + 254, 258, 130, "Опер. прибыль", "8 960 000 ₽", "+2,1 млн ₽", palette.amber),
    metricCard(cx + 874, cy + 254, 258, 130, "Чистая прибыль", "6 740 000 ₽", "15,7% от выручки", palette.violet),
    lineChart(cx + 764, cy + 444, 330, 148, [9, 12, 13, 17, 22, 28, 31], palette.emerald, "#10b98118"),
    text(cx + 784, cy + 432, "Динамика чистой прибыли", { size: 18, weight: 800, fill: palette.ink }),
    tableRows(
      cx + 34,
      cy + 424,
      ["Статья", "Январь", "Февраль", "Март", "Апрель", "Май", "Итого"],
      [
        { cells: ["Выручка", "7,2 млн", "7,9 млн", "8,6 млн", "9,1 млн", "10,0 млн", "42,8 млн"], highlight: "#eff6ff", tone: "#bfdbfe" },
        { cells: ["Себестоимость", "-4,0 млн", "-4,4 млн", "-4,9 млн", "-5,2 млн", "-5,7 млн", "-25,1 млн"] },
        { cells: ["Валовая прибыль", "3,1 млн", "3,5 млн", "3,7 млн", "3,9 млн", "4,4 млн", "17,6 млн"], highlight: "#ecfdf5", tone: "#bbf7d0" },
        { cells: ["Маркетинг", "-0,7 млн", "-0,8 млн", "-0,9 млн", "-1,0 млн", "-1,0 млн", "-4,4 млн"] },
        { cells: ["ФОТ и операционные", "-0,9 млн", "-1,0 млн", "-1,1 млн", "-1,1 млн", "-1,2 млн", "-5,3 млн"] },
        { cells: ["Чистая прибыль", "1,5 млн", "1,7 млн", "1,7 млн", "1,8 млн", "2,1 млн", "6,7 млн"], highlight: "#f5f3ff", tone: "#ddd6fe" },
      ],
      { widths: [178, 104, 104, 104, 104, 104, 116], filter: "url(#cardShadow)" },
    ),
    rect(cx + 1128, cy + 254, 118, 386, { rx: 28, fill: "#ffffff", stroke: "#e2e8f0", filter: "url(#cardShadow)" }),
    text(cx + 1187, cy + 302, "104%", { size: 34, weight: 900, fill: palette.emerald, anchor: "middle" }),
    text(cx + 1187, cy + 331, "план", { size: 14, weight: 800, fill: palette.muted, anchor: "middle" }),
    rect(cx + 1167, cy + 363, 40, 214, { rx: 20, fill: "#e2e8f0" }),
    rect(cx + 1167, cy + 434, 40, 143, { rx: 20, fill: palette.emerald }),
    text(cx + 1187, cy + 619, "маржа", { size: 13, weight: 700, fill: palette.muted, anchor: "middle" }),
  ].join(""));
}

function abcScene() {
  const frame = browserFrame(86, 230, 1428, 754, "ABC", "ABC-анализ", {
    accent: palette.violet,
  });
  const cx = frame.contentX;
  const cy = frame.contentY;
  const cw = frame.contentW;

  return svg([
    posterHeader(
      "ABC-анализ ассортимента",
      "Рейтинг товаров по выручке, марже и итоговой прибыльности",
      palette.violet,
    ),
    frame.markup,
    rect(cx + 34, cy + 112, cw - 68, 104, { rx: 26, fill: "url(#heroPurple)" }),
    text(cx + 64, cy + 153, "Товарная матрица под контролем", { size: 29, weight: 800, fill: "#ffffff" }),
    text(cx + 64, cy + 188, "Сортировка SKU по категориям A/B/C и проблемным зонам маржи", {
      size: 16,
      weight: 600,
      fill: "#ede9fe",
    }),
    metricCard(cx + 34, cy + 244, 246, 122, "A-сегмент", "76% выручки", "18 ключевых SKU", palette.emerald),
    metricCard(cx + 300, cy + 244, 246, 122, "B-сегмент", "17% выручки", "31 позиция", palette.amber),
    metricCard(cx + 566, cy + 244, 246, 122, "C-сегмент", "7% выручки", "проверить маржу", palette.rose),
    rect(cx + 844, cy + 244, 386, 334, { rx: 26, fill: "#ffffff", stroke: "#e2e8f0", filter: "url(#cardShadow)" }),
    text(cx + 872, cy + 286, "Структура продаж", { size: 20, weight: 800, fill: palette.ink }),
    donut(cx + 1010, cy + 421, 82, [
      { value: 76, color: palette.emerald },
      { value: 17, color: palette.amber },
      { value: 7, color: palette.rose },
    ]),
    text(cx + 1132, cy + 372, "AAA", { size: 18, weight: 900, fill: palette.emerald }),
    rect(cx + 1132, cy + 386, 62, 9, { rx: 4, fill: palette.emerald }),
    text(cx + 1132, cy + 426, "BBB", { size: 18, weight: 900, fill: palette.amber }),
    rect(cx + 1132, cy + 440, 46, 9, { rx: 4, fill: palette.amber }),
    text(cx + 1132, cy + 480, "CCC", { size: 18, weight: 900, fill: palette.rose }),
    rect(cx + 1132, cy + 494, 28, 9, { rx: 4, fill: palette.rose }),
    tableRows(
      cx + 34,
      cy + 396,
      ["Рейтинг", "Артикул", "Товар", "Выручка", "Маржа", "Итог"],
      [
        { cells: [{ text: "AAA", fill: palette.emerald, weight: 900 }, "WB-10428", "Куртка SoftShell", "8,2 млн", "34%", "2,8 млн"], highlight: "#ecfdf5", tone: "#bbf7d0" },
        { cells: [{ text: "AAB", fill: palette.emerald, weight: 900 }, "OZ-8821", "Рюкзак City", "6,4 млн", "29%", "1,9 млн"] },
        { cells: [{ text: "BBC", fill: palette.amber, weight: 900 }, "WB-7210", "Худи базовое", "2,1 млн", "16%", "342 тыс."] },
        { cells: [{ text: "CAC", fill: palette.rose, weight: 900 }, "OZ-1904", "Футболка oversize", "860 тыс.", "-3%", "-26 тыс."], highlight: "#fff1f2", tone: "#fecdd3" },
        { cells: [{ text: "CCC", fill: palette.rose, weight: 900 }, "WB-4560", "Набор аксессуаров", "410 тыс.", "4%", "16 тыс."] },
      ],
      { widths: [110, 124, 214, 126, 104, 118], filter: "url(#cardShadow)" },
    ),
    barChart(
      cx + 860,
      cy + 646,
      330,
      118,
      [
        { label: "WB", value: 82 },
        { label: "Ozon", value: 64 },
        { label: "Розница", value: 38 },
        { label: "B2B", value: 47 },
      ],
      [palette.blue, palette.sky, palette.amber, palette.emerald],
    ),
    text(cx + 880, cy + 622, "Выручка по каналам", { size: 19, weight: 800, fill: palette.ink }),
  ].join(""));
}

function ddsScene() {
  const frame = browserFrame(92, 224, 1414, 766, "ДДС", "Отчет ДДС", {
    accent: palette.cyan,
  });
  const cx = frame.contentX;
  const cy = frame.contentY;
  const cw = frame.contentW;

  return svg([
    posterHeader(
      "ДДС показывает движение денег",
      "Поступления, списания, чистый поток и остатки на счетах по месяцам",
      palette.cyan,
    ),
    frame.markup,
    rect(cx + 34, cy + 110, cw - 68, 110, { rx: 26, fill: "url(#heroCyan)" }),
    text(cx + 64, cy + 152, "Движение денежных средств", { size: 29, weight: 800, fill: "#ffffff" }),
    text(cx + 64, cy + 188, "Отчет по статьям, активностям и банковским счетам", {
      size: 16,
      weight: 600,
      fill: "#cffafe",
    }),
    metricCard(cx + 34, cy + 248, 252, 122, "Деньги на счетах", "18 430 920 ₽", "+1,2 млн за месяц", palette.cyan),
    metricCard(cx + 306, cy + 248, 252, 122, "Поступления", "12 780 400 ₽", "операционная", palette.emerald),
    metricCard(cx + 578, cy + 248, 252, 122, "Списания", "9 210 800 ₽", "под контролем", palette.rose),
    metricCard(cx + 850, cy + 248, 252, 122, "Чистый поток", "3 569 600 ₽", "положительный", palette.blue),
    tableRows(
      cx + 34,
      cy + 404,
      ["Статьи", "Январь", "Февраль", "Март", "Апрель", "Май", "Итого"],
      [
        { cells: ["Деньги на начало", "14,2 млн", "15,1 млн", "14,8 млн", "16,0 млн", "17,1 млн", "14,2 млн"], highlight: "#f8fafc", tone: "#e2e8f0" },
        { cells: ["Операционная деятельность", "1,9 млн", "2,3 млн", "2,1 млн", "2,7 млн", "3,1 млн", "12,1 млн"], highlight: "#ecfdf5", tone: "#bbf7d0" },
        { cells: ["Поступления", "5,4 млн", "6,0 млн", "6,2 млн", "6,7 млн", "7,0 млн", "31,3 млн"] },
        { cells: ["Расходы", "-3,5 млн", "-3,7 млн", "-4,1 млн", "-4,0 млн", "-3,9 млн", "-19,2 млн"] },
        { cells: ["Инвестиционная", "-0,4 млн", "-0,2 млн", "0", "-0,6 млн", "-0,3 млн", "-1,5 млн"], highlight: "#fff7ed", tone: "#fed7aa" },
        { cells: ["Чистый денежный поток", "1,5 млн", "2,1 млн", "2,1 млн", "2,1 млн", "2,8 млн", "10,6 млн"], highlight: "#eff6ff", tone: "#bfdbfe" },
        { cells: ["Деньги на конец", "15,1 млн", "14,8 млн", "16,0 млн", "17,1 млн", "18,4 млн", "18,4 млн"], highlight: "#f0fdfa", tone: "#99f6e4" },
      ],
      { widths: [206, 108, 108, 108, 108, 108, 118], rowH: 40, filter: "url(#cardShadow)" },
    ),
    rect(cx + 1124, cy + 248, 122, 394, { rx: 28, fill: "#ffffff", stroke: "#e2e8f0", filter: "url(#cardShadow)" }),
    text(cx + 1185, cy + 292, "Счета", { size: 18, weight: 800, fill: palette.ink, anchor: "middle" }),
    miniIcon(cx + 1164, cy + 324, "Т", "#ffdd2d", "#0f172a"),
    text(cx + 1185, cy + 388, "8,4 млн", { size: 18, weight: 800, fill: palette.ink, anchor: "middle" }),
    miniIcon(cx + 1164, cy + 428, "С", "#16a34a"),
    text(cx + 1185, cy + 492, "6,8 млн", { size: 18, weight: 800, fill: palette.ink, anchor: "middle" }),
    miniIcon(cx + 1164, cy + 532, "А", "#e11d48"),
    text(cx + 1185, cy + 596, "3,2 млн", { size: 18, weight: 800, fill: palette.ink, anchor: "middle" }),
  ].join(""));
}

function journalScene() {
  const frame = browserFrame(80, 218, 1440, 778, "Журнал", "Журнал операций", {
    accent: palette.amber,
  });
  const cx = frame.contentX;
  const cy = frame.contentY;
  const cw = frame.contentW;

  return svg([
    posterHeader(
      "Журнал операций для ежедневного контроля",
      "Все платежи, статьи ДДС, периоды ОПиУ и контрагенты в одной таблице",
      palette.amber,
    ),
    frame.markup,
    rect(cx + 34, cy + 108, cw - 68, 96, { rx: 26, fill: "url(#heroAmber)" }),
    text(cx + 64, cy + 148, "Операции готовы к разнесению", { size: 29, weight: 800, fill: "#ffffff" }),
    text(cx + 64, cy + 181, "Импорт из банков, фильтры, массовое редактирование и контроль статей", {
      size: 16,
      weight: 600,
      fill: "#fff7ed",
    }),
    rect(cx + 34, cy + 226, cw - 68, 82, { rx: 22, fill: "#ffffff", stroke: "#e2e8f0", filter: "url(#cardShadow)" }),
    pill(cx + 60, cy + 250, "Май 2026", { width: 102, size: 13, fill: "#f8fafc", stroke: "#e2e8f0", color: palette.slate }),
    pill(cx + 176, cy + 250, "Все счета", { width: 104, size: 13, fill: "#f8fafc", stroke: "#e2e8f0", color: palette.slate }),
    pill(cx + 294, cy + 250, "Требует разнесения", { width: 172, size: 13, fill: "#fffbeb", stroke: "#fde68a", color: "#b45309" }),
    pill(cx + cw - 218, cy + 246, "+ Добавить запись", { width: 164, size: 14, fill: "#2563eb", stroke: "#2563eb", color: "#ffffff" }),
    tableRows(
      cx + 34,
      cy + 334,
      ["Дата", "Счет", "Статья", "Направление", "Период ОПиУ", "Сумма", "Контрагент", "Комментарий"],
      [
        { cells: ["02.05", "Т-Банк", "Реклама", "WB", "май 2026", "-320 000 ₽", "Яндекс", "кампания"], highlight: "#ffffff" },
        { cells: ["03.05", "Сбер", "Поступление", "Ozon", "май 2026", "+1 840 000 ₽", "Озон", "выручка"], highlight: "#ecfdf5", tone: "#bbf7d0" },
        { cells: ["06.05", "Альфа", "Требует разнесения", "Маркетплейсы", "май 2026", "-74 500 ₽", "Банк", "комиссия"], highlight: "#fffbeb", tone: "#fde68a" },
        { cells: ["10.05", "Т-Банк", "Логистика", "WB", "май 2026", "-186 200 ₽", "СДЭК", "доставка"] },
        { cells: ["14.05", "Сбер", "Зарплата", "Офис", "май 2026", "-910 000 ₽", "Команда", "ФОТ"] },
        { cells: ["17.05", "Т-Банк", "Поступление", "B2B", "май 2026", "+2 240 000 ₽", "ООО Вектор", "оплата"], highlight: "#eff6ff", tone: "#bfdbfe" },
      ],
      { widths: [78, 98, 166, 132, 120, 132, 142, 150], rowH: 48, filter: "url(#cardShadow)" },
    ),
    rect(cx + 1058, cy + 334, 188, 336, { rx: 28, fill: "#ffffff", stroke: "#e2e8f0", filter: "url(#cardShadow)" }),
    text(cx + 1086, cy + 380, "Авторазнесение", { size: 18, weight: 800, fill: palette.ink }),
    text(cx + 1086, cy + 412, "42 новые операции", { size: 16, weight: 800, fill: palette.blue }),
    rect(cx + 1086, cy + 444, 132, 14, { rx: 7, fill: "#e2e8f0" }),
    rect(cx + 1086, cy + 444, 94, 14, { rx: 7, fill: palette.blue }),
    text(cx + 1086, cy + 496, "Статьи найдены", { size: 14, weight: 700, fill: palette.slate }),
    text(cx + 1218, cy + 496, "86%", { size: 14, weight: 800, fill: palette.emerald, anchor: "end" }),
    text(cx + 1086, cy + 538, "Период ОПиУ", { size: 14, weight: 700, fill: palette.slate }),
    text(cx + 1218, cy + 538, "май", { size: 14, weight: 800, fill: palette.amber, anchor: "end" }),
    text(cx + 1086, cy + 580, "Контрагенты", { size: 14, weight: 700, fill: palette.slate }),
    text(cx + 1218, cy + 580, "31", { size: 14, weight: 800, fill: palette.violet, anchor: "end" }),
    pill(cx + 1086, cy + 618, "Проверить", { width: 130, fill: "#f8fafc", stroke: "#e2e8f0", color: palette.ink, size: 14 }),
  ].join(""));
}

function banksScene() {
  const frame = browserFrame(92, 214, 1416, 784, "Банки", "Банковские интеграции", {
    accent: palette.emerald,
  });
  const cx = frame.contentX;
  const cy = frame.contentY;
  const cw = frame.contentW;

  function bankCard(x, y, name, logo, logoFill, status, token, tone) {
    return [
      rect(x, y, 360, 142, { rx: 28, fill: "#ffffff", stroke: "#e2e8f0", filter: "url(#cardShadow)" }),
      miniIcon(x + 24, y + 26, logo, logoFill, logoFill === "#ffdd2d" ? "#0f172a" : "#ffffff"),
      text(x + 84, y + 53, name, { size: 22, weight: 800, fill: palette.ink }),
      pill(x + 84, y + 68, status, { width: 128, height: 30, size: 12, fill: `${tone}18`, stroke: `${tone}55`, color: tone }),
      text(x + 24, y + 120, "токен", { size: 12, weight: 800, fill: "#94a3b8", letterSpacing: "0.12em" }),
      text(x + 82, y + 120, token, { size: 15, weight: 800, fill: palette.slate }),
      circle(x + 326, y + 43, 7, { fill: tone }),
    ].join("");
  }

  return svg([
    posterHeader(
      "Интеграции с банками",
      "Прямое подключение Т-Банка, СберБизнеса, Альфа-Банка и загрузка выписок по email",
      palette.emerald,
    ),
    frame.markup,
    rect(cx + 34, cy + 108, cw - 68, 102, { rx: 26, fill: "url(#heroGreen)" }),
    text(cx + 64, cy + 148, "Банковские операции загружаются автоматически", {
      size: 28,
      weight: 800,
      fill: "#ffffff",
    }),
    text(cx + 64, cy + 182, "Подключения для выписок и импорт в журнал операций", {
      size: 16,
      weight: 600,
      fill: "#dcfce7",
    }),
    metricCard(cx + 34, cy + 236, 248, 118, "Способы загрузки", "2", "API и email", palette.blue),
    metricCard(cx + 300, cy + 236, 248, 118, "Прямые банки", "3", "Т, Сбер, Альфа", palette.emerald),
    metricCard(cx + 566, cy + 236, 248, 118, "Автоимпорт", "Активен", "операции в журнале", palette.amber),
    bankCard(cx + 34, cy + 390, "Т-Банк", "Т", "#ffdd2d", "Подключено", "tk_live_•••482", palette.emerald),
    bankCard(cx + 426, cy + 390, "СберБизнес", "С", "#16a34a", "Подключено", "sb_live_•••913", palette.emerald),
    bankCard(cx + 818, cy + 390, "Альфа-Банк", "А", "#e11d48", "Проверяем", "af_live_•••205", palette.blue),
    rect(cx + 34, cy + 568, 580, 142, { rx: 28, fill: "#ffffff", stroke: "#e2e8f0", filter: "url(#cardShadow)" }),
    miniIcon(cx + 62, cy + 598, "@", palette.blue),
    text(cx + 122, cy + 622, "Автоматическая загрузка выписок", { size: 22, weight: 800, fill: palette.ink }),
    text(cx + 122, cy + 654, "Выписки по email попадают в журнал операций без ручного импорта", {
      size: 15,
      weight: 600,
      fill: palette.slate,
    }),
    rect(cx + 122, cy + 674, 254, 36, { rx: 14, fill: "#f8fafc", stroke: "#e2e8f0" }),
    text(cx + 249, cy + 698, "statements@fintandem.ai", { size: 14, weight: 800, fill: palette.slate, anchor: "middle" }),
    rect(cx + 654, cy + 568, 556, 142, { rx: 28, fill: "#ffffff", stroke: "#e2e8f0", filter: "url(#cardShadow)" }),
    text(cx + 684, cy + 606, "Последние операции из банков", { size: 21, weight: 800, fill: palette.ink }),
    ...[
      ["09:12", "Т-Банк", "+840 000 ₽", palette.emerald],
      ["09:18", "СберБизнес", "-126 400 ₽", palette.rose],
      ["09:27", "Альфа-Банк", "+1 220 000 ₽", palette.emerald],
    ].map((row, index) => {
      const yy = cy + 632 + index * 28;
      return [
        text(cx + 684, yy, row[0], { size: 13, weight: 700, fill: "#94a3b8" }),
        text(cx + 748, yy, row[1], { size: 14, weight: 800, fill: palette.slate }),
        text(cx + 1166, yy, row[2], { size: 14, weight: 900, fill: row[3], anchor: "end" }),
      ].join("");
    }).join(""),
    pathEl(`M614 ${cy + 639} C640 ${cy + 639} 628 ${cy + 639} 654 ${cy + 639}`, {
      stroke: palette.blue,
      strokeWidth: 4,
      opacity: 0.4,
    }),
  ].join(""));
}

function svg(content) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="topBand" x1="64" y1="48" x2="1536" y2="226" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#1d4ed8"/>
      <stop offset="0.48" stop-color="#2563eb"/>
      <stop offset="1" stop-color="#0f766e"/>
    </linearGradient>
    <linearGradient id="sideShade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0f172a"/>
      <stop offset="1" stop-color="#111827"/>
    </linearGradient>
    <linearGradient id="heroBlue" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2563eb"/>
      <stop offset="0.58" stop-color="#3b82f6"/>
      <stop offset="1" stop-color="#06b6d4"/>
    </linearGradient>
    <linearGradient id="heroPurple" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#4338ca"/>
      <stop offset="0.56" stop-color="#7c3aed"/>
      <stop offset="1" stop-color="#0891b2"/>
    </linearGradient>
    <linearGradient id="heroCyan" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0f766e"/>
      <stop offset="0.58" stop-color="#0891b2"/>
      <stop offset="1" stop-color="#2563eb"/>
    </linearGradient>
    <linearGradient id="heroAmber" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#d97706"/>
      <stop offset="0.56" stop-color="#f59e0b"/>
      <stop offset="1" stop-color="#2563eb"/>
    </linearGradient>
    <linearGradient id="heroGreen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#047857"/>
      <stop offset="0.52" stop-color="#10b981"/>
      <stop offset="1" stop-color="#2563eb"/>
    </linearGradient>
    <filter id="softShadow" x="-8%" y="-8%" width="116%" height="116%">
      <feDropShadow dx="0" dy="30" stdDeviation="34" flood-color="#0f172a" flood-opacity="0.14"/>
    </filter>
    <filter id="windowShadow" x="-8%" y="-8%" width="116%" height="116%">
      <feDropShadow dx="0" dy="32" stdDeviation="28" flood-color="#0f172a" flood-opacity="0.22"/>
    </filter>
    <filter id="cardShadow" x="-18%" y="-18%" width="136%" height="136%">
      <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#0f172a" flood-opacity="0.10"/>
    </filter>
    <pattern id="grid" width="38" height="38" patternUnits="userSpaceOnUse">
      <path d="M 38 0 L 0 0 0 38" fill="none" stroke="#dbe3ee" stroke-width="1" opacity="0.42"/>
    </pattern>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#eef3f8"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#grid)"/>
  <path d="M0 860 C260 784 505 906 742 850 C1024 783 1216 704 1600 786 L1600 1100 L0 1100 Z" fill="#dfe8f4" opacity="0.72"/>
  ${content}
</svg>`;
}

async function render(name, markup) {
  const pngPath = path.join(OUT_DIR, `${name}.png`);
  const svgPath = path.join(OUT_DIR, `${name}.svg`);
  await fs.writeFile(svgPath, markup, "utf8");
  await sharp(Buffer.from(markup))
    .resize(WIDTH, HEIGHT, { fit: "fill" })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toFile(pngPath);

  return pngPath;
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const files = [];
  files.push(await render("fincontrol-opiu", opiuScene()));
  files.push(await render("fincontrol-abc", abcScene()));
  files.push(await render("fincontrol-dds", ddsScene()));
  files.push(await render("fincontrol-journal", journalScene()));
  files.push(await render("fincontrol-banks", banksScene()));
  console.log(files.join("\n"));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

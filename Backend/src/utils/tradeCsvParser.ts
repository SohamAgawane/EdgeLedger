/**
 * Flexible trade-CSV parser.
 *
 * Goals
 *  - Only a symbol, a quantity and a buy price are truly needed. A sell price makes the trade
 *    "closed"; without one the trade is "open". Everything else is optional.
 *  - Columns may be in ANY order, with any reasonable header wording ("Stock Name", "Qty.",
 *    "Avg Buy Price", "Scrip"...). Unknown columns are ignored (and reported).
 *  - Handles BOM / UTF-16 files, `,` `;` TAB `|` delimiters, quoted fields, junk lines before the
 *    header, blank lines, "Total" rows, currency symbols, Indian digit grouping, many date formats.
 *  - Handles header-less files (guesses: symbol, quantity, buy price, sell price).
 *  - Handles broker "tradebook" exports where every row is ONE execution (BUY or SELL) by pairing
 *    sells to earlier buys (FIFO) per symbol; unmatched buys become open trades.
 *
 * This module is pure (no DB / express) so it can be unit tested on its own.
 */

/* -------------------------------------------------------------------------- */
/*                                   TYPES                                    */
/* -------------------------------------------------------------------------- */

export const SECTORS = [
    "IT", "Banking", "Energy", "Auto", "Pharma", "Finance",
    "Infrastructure", "FMCG", "Metals", "Real Estate", "Other",
];

export const EMOTIONS = ["confident", "fearful", "greedy", "fomo", "calm", "anxious", "neutral", "revenge"];

export const MISTAKES = [
    "overtrading", "revenge_trade", "no_stop_loss", "fomo_entry", "ignored_plan",
    "oversized_position", "early_exit", "late_exit", "chasing_news", "none",
];

type Field =
    | "symbol" | "quantity" | "buyPrice" | "sellPrice" | "price" | "side"
    | "entryDate" | "exitDate" | "tradeDate" | "isOpen" | "sector"
    | "emotionBefore" | "emotionAfter" | "mistakeCategory" | "convictionScore" | "notes";

export interface ParsedTrade {
    symbol: string;
    buyPrice: number;
    sellPrice: number | null;
    quantity: number;
    entryDate: Date;
    exitDate: Date | null;
    isOpen: boolean;
    sector: string;
    emotionBefore?: string;
    emotionAfter?: string;
    mistakeCategory?: string;
    convictionScore?: number;
    notes: string;
    pnl: number | null;
}

export interface RowIssue {
    row: number | null; // 1-based line/record number in the file (header included), as seen in Excel
    reason: string;
}

export interface ParseResult {
    trades: ParsedTrade[];
    errors: RowIssue[];
    warnings: string[];
    totalRows: number; // non-blank data rows read
    delimiter: string;
    hadHeader: boolean;
    mode: "one-row-per-trade" | "one-row-per-execution";
    columnMapping: Record<string, string>; // file header -> field
    ignoredColumns: string[];
}

export interface ParseOptions {
    /** Used when a row has no entry date. Defaults to "now". */
    importDate?: Date;
}

/* -------------------------------------------------------------------------- */
/*                               TEXT / TOKENIZER                             */
/* -------------------------------------------------------------------------- */

export const decodeBuffer = (buf: Buffer): string => {
    if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) return buf.slice(2).toString("utf16le");
    if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
        const swapped = Buffer.from(buf.slice(2));
        swapped.swap16();
        return swapped.toString("utf16le");
    }
    let text = buf.toString("utf8");
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    return text;
};

interface RawRow {
    line: number; // 1-based record index in the file
    cells: string[];
}

const tokenize = (text: string, delimiter: string): RawRow[] => {
    const rows: RawRow[] = [];
    let cells: string[] = [];
    let cell = "";
    let inQuotes = false;
    let record = 1;
    let touched = false; // anything seen in the current record

    const endCell = () => { cells.push(cell); cell = ""; };
    const endRow = () => {
        endCell();
        rows.push({ line: record, cells });
        cells = [];
        record++;
        touched = false;
    };

    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (inQuotes) {
            if (ch === '"') {
                if (text[i + 1] === '"') { cell += '"'; i++; }
                else inQuotes = false;
            } else cell += ch;
            continue;
        }
        if (ch === '"' && cell.trim() === "") { inQuotes = true; cell = ""; touched = true; }
        else if (ch === delimiter) { endCell(); touched = true; }
        else if (ch === "\r") { if (text[i + 1] === "\n") i++; endRow(); }
        else if (ch === "\n") { endRow(); }
        else { cell += ch; touched = true; }
    }
    if (touched || cell !== "" || cells.length) endRow();

    return rows.map((r) => ({ line: r.line, cells: r.cells.map((c) => c.trim()) }));
};

const isBlankRow = (r: RawRow) => r.cells.every((c) => c === "");

const detectDelimiter = (text: string): string => {
    const sample = text.slice(0, 20000);
    let best = ",";
    let bestScore = -1;
    for (const d of [",", ";", "\t", "|"]) {
        const rows = tokenize(sample, d).filter((r) => !isBlankRow(r)).slice(0, 30);
        if (!rows.length) continue;
        const counts = new Map<number, number>();
        rows.forEach((r) => counts.set(r.cells.length, (counts.get(r.cells.length) ?? 0) + 1));
        let modal = 0, modalN = 0;
        counts.forEach((n, c) => { if (n > modalN || (n === modalN && c > modal)) { modal = c; modalN = n; } });
        const score = modal > 1 ? modalN * 1000 + modal : 0;
        if (score > bestScore) { bestScore = score; best = d; }
    }
    return best;
};

/* -------------------------------------------------------------------------- */
/*                              HEADER RECOGNITION                            */
/* -------------------------------------------------------------------------- */

const norm = (h: string) => String(h ?? "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, "");

const EXACT: Record<string, Field> = {
    // symbol
    symbol: "symbol", ticker: "symbol", scrip: "symbol", scripname: "symbol", stock: "symbol",
    stockname: "symbol", stocksymbol: "symbol", instrument: "symbol", instrumentname: "symbol",
    security: "symbol", securityname: "symbol", company: "symbol", companyname: "symbol",
    name: "symbol", tradingsymbol: "symbol", asset: "symbol", assetname: "symbol", share: "symbol",
    sharename: "symbol", script: "symbol", equity: "symbol", scriptname: "symbol", stocks: "symbol",
    // quantity
    quantity: "quantity", qty: "quantity", shares: "quantity", noofshares: "quantity", units: "quantity",
    volume: "quantity", buyqty: "quantity", buyquantity: "quantity", tradedqty: "quantity",
    tradedquantity: "quantity", numberofshares: "quantity", noofunits: "quantity", size: "quantity",
    lots: "quantity", position: "quantity", holdingqty: "quantity", netqty: "quantity",
    // buy price
    buyprice: "buyPrice", buy: "buyPrice", entryprice: "buyPrice", avgbuyprice: "buyPrice",
    buyavg: "buyPrice", buyaverage: "buyPrice", buyrate: "buyPrice", purchaseprice: "buyPrice",
    purchaserate: "buyPrice", costprice: "buyPrice", avgcost: "buyPrice", averagecost: "buyPrice",
    avgcostprice: "buyPrice", boughtprice: "buyPrice", buyingprice: "buyPrice", bp: "buyPrice",
    buyvalueperunit: "buyPrice", averagebuyprice: "buyPrice", averagepurchaseprice: "buyPrice",
    entry: "buyPrice", cost: "buyPrice", purchase: "buyPrice", bought: "buyPrice", avgbuy: "buyPrice",
    // sell price
    sellprice: "sellPrice", sell: "sellPrice", exitprice: "sellPrice", avgsellprice: "sellPrice",
    sellavg: "sellPrice", sellaverage: "sellPrice", sellrate: "sellPrice", saleprice: "sellPrice",
    soldprice: "sellPrice", sellingprice: "sellPrice", sp: "sellPrice", closeprice: "sellPrice",
    closingprice: "sellPrice", exit: "sellPrice", sale: "sellPrice", sold: "sellPrice",
    averagesellprice: "sellPrice", avgsell: "sellPrice",
    // generic price (one-row-per-execution files)
    price: "price", rate: "price", avgprice: "price", averageprice: "price", tradeprice: "price",
    executionprice: "price", executedprice: "price", avg: "price", averagerate: "price",
    // side
    side: "side", tradetype: "side", type: "side", action: "side", buysell: "side", buyorsell: "side",
    transactiontype: "side", transaction: "side", ordertype: "side", direction: "side", bs: "side",
    // dates
    entrydate: "entryDate", buydate: "entryDate", purchasedate: "entryDate", opendate: "entryDate",
    dateofpurchase: "entryDate", boughtdate: "entryDate", entrytime: "entryDate", buytime: "entryDate",
    exitdate: "exitDate", selldate: "exitDate", saledate: "exitDate", closedate: "exitDate",
    solddate: "exitDate", dateofsale: "exitDate", exittime: "exitDate", selltime: "exitDate",
    closingdate: "exitDate",
    date: "tradeDate", tradedate: "tradeDate", datetime: "tradeDate", timestamp: "tradeDate",
    time: "tradeDate", executiondate: "tradeDate", orderexecutiontime: "tradeDate",
    transactiondate: "tradeDate", orderdate: "tradeDate", day: "tradeDate",
    // misc
    isopen: "isOpen", open: "isOpen", status: "isOpen", openclosed: "isOpen", positionstatus: "isOpen",
    tradestatus: "isOpen",
    sector: "sector", industry: "sector", category: "sector",
    emotionbefore: "emotionBefore", emotionafter: "emotionAfter",
    mistakecategory: "mistakeCategory", mistake: "mistakeCategory", mistakes: "mistakeCategory",
    convictionscore: "convictionScore", conviction: "convictionScore",
    notes: "notes", note: "notes", remarks: "notes", remark: "notes", comment: "notes", comments: "notes",
};

// Columns we recognise but deliberately ignore (derived values we compute ourselves, etc.)
const IGNORED = /^(pnl|profit|profitloss|profitandloss|pl|netpnl|grosspnl|realizedpnl|realisedpnl|returns?|roi|change|ltp|cmp|currentprice|curval|curvalue|netchg|daychg|netchange|daychange|charges|brokerage|tax|taxes|stt|fees|value|amount|totalvalue|buyvalue|sellvalue|buyamount|sellamount|turnover|invested|investedvalue|sno|srno|slno|no|id|index|orderid|tradeid|exchange|segment|isin|series|expiry|strike)$/;

/** Order matters: first matching rule wins. Used only when there's no exact alias. */
const classifyHeader = (raw: string): Field | "ignore" | null => {
    const n = norm(raw);
    if (!n) return null;
    if (EXACT[n]) return EXACT[n];
    if (IGNORED.test(n)) return "ignore";

    // Short / common words only count as whole words ("rate" must not match "gene-rate-d")
    const tokens = String(raw).replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    const WHOLE_WORD = new Set(["rate", "sale", "sold", "exit", "close", "open", "cost", "units", "time", "entry", "loss", "pct", "total", "amt", "date", "price", "note", "buy", "sell"]);
    const has = (...w: string[]) => w.some((x) => (WHOLE_WORD.has(x) ? tokens.includes(x) : n.includes(x)));
    const isDate = has("date", "time");
    const isValueLike = has("value", "amount", "amt", "pnl", "profit", "loss", "total", "charge", "brokerage", "turnover", "percent", "pct");

    if (isValueLike) return "ignore";

    if (isDate) {
        if (has("sell", "sale", "sold", "exit", "close", "closing")) return "exitDate";
        if (has("buy", "purchase", "bought", "entry", "open")) return "entryDate";
        return "tradeDate";
    }
    if (has("emotionbefore", "emotionpre", "emotionentry")) return "emotionBefore";
    if (has("emotionafter", "emotionpost", "emotionexit")) return "emotionAfter";
    if (has("mistake")) return "mistakeCategory";
    if (has("conviction", "confidence")) return "convictionScore";
    if (has("symbol", "ticker", "scrip", "script", "instrument", "stockname", "companyname", "securityname")) return "symbol";
    if (has("qty", "quantity", "shares", "units")) {
        return has("sell", "sale", "sold", "exit") && !has("buy", "purchase") ? "ignore" : "quantity";
    }
    if (has("sell", "sale", "sold", "exit", "closing", "close")) return "sellPrice";
    if (has("buy", "purchase", "bought", "entry", "cost")) return "buyPrice";
    if (has("price", "rate")) return "price";
    if (has("remark", "note", "comment")) return "notes";
    if (has("sector", "industry")) return "sector";
    return null;
};

/* -------------------------------------------------------------------------- */
/*                               VALUE PARSERS                                */
/* -------------------------------------------------------------------------- */

const PLACEHOLDERS = new Set(["", "-", "--", "---", "na", "n/a", "nan", "null", "nil", "none", "undefined", "#n/a", "#value!", ".", "?"]);
const isEmptyValue = (v: any) => v == null || PLACEHOLDERS.has(String(v).trim().toLowerCase());

/** null = empty, NaN = invalid. Handles "₹1,25,000.50", "Rs. 99", "(500)", "1.234,56" (when decimalComma). */
export const parseNumber = (v: any, decimalComma = false): number | null => {
    if (isEmptyValue(v)) return null;
    let s = String(v).trim();
    let negative = false;
    if (/^\(.*\)$/.test(s)) { negative = true; s = s.slice(1, -1); }
    s = s.replace(/[−–]/g, "-");
    s = s.replace(/(rs\.?|inr|usd|eur|₹|\$|€|£)/gi, "").replace(/\s+/g, "");
    if (decimalComma && /^-?\d+(\.\d{3})*,\d+$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
    else s = s.replace(/,/g, "");
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return NaN;
    const n = Number(s);
    if (!Number.isFinite(n)) return NaN;
    return negative ? -n : n;
};

const MONTHS: Record<string, number> = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
    january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

const makeDate = (y: number, mo: number, d: number, h = 0, mi = 0, s = 0): Date | null => {
    if (y < 1970 || y > 2100) return null;
    const dt = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    if (h > 23 || mi > 59 || s > 59) return null;
    return dt;
};

const fullYear = (y: number) => (y < 100 ? (y >= 70 ? 1900 + y : 2000 + y) : y);

const TIME = String.raw`(?:[T\s,]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*([AaPp][Mm])?\s*(Z|[+-]\d{2}:?\d{2})?)?`;

/** null = empty, "invalid" = unparseable. Day-first for ambiguous dd/mm/yyyy (Indian convention). */
export const parseDate = (v: any): Date | null | "invalid" => {
    if (isEmptyValue(v)) return null;
    const s = String(v).trim();

    const hms = (h?: string, mi?: string, sec?: string, ap?: string) => {
        let hh = h ? Number(h) : 0;
        if (ap) {
            const pm = ap.toLowerCase() === "pm";
            if (hh < 1 || hh > 12) return null;
            hh = (hh % 12) + (pm ? 12 : 0);
        }
        return [hh, mi ? Number(mi) : 0, sec ? Number(sec) : 0] as const;
    };

    // 1) ISO-like: 2026-01-31, 2026/1/31, 2026-01-31T09:15:00Z
    let m = s.match(new RegExp(String.raw`^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})${TIME}$`));
    if (m) {
        if (m[8]) { const d = new Date(s); if (!Number.isNaN(d.getTime())) return d; }
        const t = hms(m[4], m[5], m[6], m[7]);
        if (!t) return "invalid";
        return makeDate(+m[1], +m[2], +m[3], ...t) ?? "invalid";
    }

    // 2) dd/mm/yyyy, dd-mm-yy, dd.mm.yyyy (+ optional time). Month-first only if unambiguous.
    m = s.match(new RegExp(String.raw`^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})${TIME}$`));
    if (m) {
        let a = +m[1], b = +m[2];
        const y = fullYear(+m[3]);
        let day = a, mon = b;
        if (b > 12 && a <= 12) { day = b; mon = a; }
        const t = hms(m[4], m[5], m[6], m[7]);
        if (!t) return "invalid";
        return makeDate(y, mon, day, ...t) ?? "invalid";
    }

    // 3) 31-Jan-2026, 31 January 2026, 31/Jan/26
    m = s.match(new RegExp(String.raw`^(\d{1,2})(?:st|nd|rd|th)?[\s\-/.,]*([A-Za-z]{3,9})\.?[\s\-/.,]*(\d{2}|\d{4})${TIME}$`));
    if (m && MONTHS[m[2].toLowerCase()]) {
        const t = hms(m[4], m[5], m[6], m[7]);
        if (!t) return "invalid";
        return makeDate(fullYear(+m[3]), MONTHS[m[2].toLowerCase()], +m[1], ...t) ?? "invalid";
    }

    // 4) Jan 31, 2026 / January 31 2026
    m = s.match(new RegExp(String.raw`^([A-Za-z]{3,9})\.?[\s\-/.]*(\d{1,2})(?:st|nd|rd|th)?[\s,\-/.]+(\d{2}|\d{4})${TIME}$`));
    if (m && MONTHS[m[1].toLowerCase()]) {
        const t = hms(m[4], m[5], m[6], m[7]);
        if (!t) return "invalid";
        return makeDate(fullYear(+m[3]), MONTHS[m[1].toLowerCase()], +m[2], ...t) ?? "invalid";
    }

    // 5) yyyymmdd
    m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (m) return makeDate(+m[1], +m[2], +m[3]) ?? "invalid";

    // 6) Excel serial date (e.g. 46023)
    if (/^\d{5}(\.\d+)?$/.test(s)) {
        const n = Number(s);
        if (n > 20000 && n < 80000) return new Date(Math.round((n - 25569) * 86400 * 1000));
    }

    // 7) last resort
    const d = new Date(s);
    if (!Number.isNaN(d.getTime()) && d.getUTCFullYear() >= 1970 && d.getUTCFullYear() <= 2100) return d;
    return "invalid";
};

export const normalizeSector = (v: any): string => {
    if (isEmptyValue(v)) return "Other";
    const s = String(v).trim().toLowerCase();
    const hit = SECTORS.find((x) => x.toLowerCase() === s);
    if (hit) return hit;
    const alias: Record<string, string> = {
        technology: "IT", tech: "IT", software: "IT", banks: "Banking", bank: "Banking", banking: "Banking",
        oil: "Energy", power: "Energy", oilandgas: "Energy", automobile: "Auto", automobiles: "Auto",
        automotive: "Auto", pharmaceutical: "Pharma", pharmaceuticals: "Pharma", healthcare: "Pharma",
        nbfc: "Finance", financial: "Finance", financials: "Finance", financialservices: "Finance",
        infra: "Infrastructure", consumer: "FMCG", fmcg: "FMCG", metal: "Metals", mining: "Metals",
        realty: "Real Estate", realestate: "Real Estate", property: "Real Estate",
    };
    return alias[norm(s)] ?? "Other";
};

const normalizeEnumValue = (v: any, allowed: string[]): string | undefined | "invalid" => {
    if (isEmptyValue(v)) return undefined;
    const s = String(v).trim().toLowerCase().replace(/[\s-]+/g, "_");
    return allowed.includes(s) ? s : "invalid";
};

const cleanSymbol = (v: any): string => {
    let s = String(v ?? "").trim().replace(/^["']+|["']+$/g, "");
    s = s.replace(/^(NSE|BSE|NFO|BFO|MCX)\s*[:\-]\s*/i, "");
    s = s.replace(/[-_](EQ|BE|BZ|SM|N1|NA)$/i, "").replace(/\.(NS|BO|NSE|BSE)$/i, "");
    return s.replace(/\s+/g, " ").trim().toUpperCase();
};

type Side = "buy" | "sell";
const parseSide = (v: any): Side | null => {
    if (isEmptyValue(v)) return null;
    const s = String(v).trim().toLowerCase();
    if (["b", "buy", "bought", "purchase", "long", "bot", "cover", "buy to open"].includes(s)) return "buy";
    if (["s", "sell", "sold", "sale", "short", "sld", "sell to close"].includes(s)) return "sell";
    if (s.startsWith("buy") || s.startsWith("purch")) return "buy";
    if (s.startsWith("sell") || s.startsWith("sale")) return "sell";
    return null;
};

const parseOpenFlag = (v: any): boolean | null => {
    if (isEmptyValue(v)) return null;
    const s = String(v).trim().toLowerCase();
    if (["true", "1", "yes", "y", "open", "opened", "active", "holding", "held", "unrealised", "unrealized", "pending", "running"].includes(s)) return true;
    if (["false", "0", "no", "n", "closed", "close", "sold", "exited", "exit", "squared off", "squaredoff", "realised", "realized", "done", "complete", "completed"].includes(s)) return false;
    return null;
};

const SUMMARY_ROW = /^(total|totals|grand total|sub ?total|net|summary|sum|average|avg)$/i;

/* -------------------------------------------------------------------------- */
/*                              HEADER / LAYOUT                               */
/* -------------------------------------------------------------------------- */

interface Layout {
    hadHeader: boolean;
    headerLine: number;           // index into rows where data starts - 1 (or -1 for headerless)
    colField: (Field | "ignore" | null)[];
    colName: string[];
}

const looksNumeric = (s: string) => {
    const n = parseNumber(s);
    return n !== null && !Number.isNaN(n);
};
const looksDate = (s: string) => {
    if (looksNumeric(s) && !/[-/.]/.test(s)) return false; // plain numbers aren't dates here
    const d = parseDate(s);
    return d !== null && d !== "invalid";
};

const findHeader = (rows: RawRow[]): { index: number; fields: (Field | "ignore" | null)[] } | null => {
    const limit = Math.min(rows.length, 40);
    for (let i = 0; i < limit; i++) {
        const cells = rows[i].cells;
        if (cells.filter((c) => c !== "").length < 2) continue;
        const fields = cells.map((c) => (looksNumeric(c) ? null : classifyHeader(c)));
        const known = new Set(fields.filter((f) => f && f !== "ignore"));
        const hasPriceish = known.has("buyPrice") || known.has("sellPrice") || known.has("price");
        // A header row needs at least two recognised fields, or a symbol + anything
        if (known.size >= 2 || (known.has("symbol") && cells.length > 1) || (known.size >= 1 && hasPriceish && cells.length <= 3)) {
            return { index: i, fields };
        }
    }
    return null;
};

/** No header row: infer columns from the data itself. Order assumed: symbol, quantity, buy, sell. */
const inferHeaderless = (rows: RawRow[]): (Field | null)[] | null => {
    const sample = rows.filter((r) => !isBlankRow(r)).slice(0, 25);
    if (!sample.length) return null;
    const width = Math.max(...sample.map((r) => r.cells.length));
    if (width < 3) return null;

    type Kind = "text" | "num" | "date" | "empty";
    const kinds: Kind[] = [];
    for (let c = 0; c < width; c++) {
        const vals = sample.map((r) => r.cells[c] ?? "").filter((v) => !isEmptyValue(v));
        if (!vals.length) { kinds.push("empty"); continue; }
        const dates = vals.filter(looksDate).length;
        const nums = vals.filter(looksNumeric).length;
        if (dates / vals.length > 0.8) kinds.push("date");
        else if (nums / vals.length > 0.8) kinds.push("num");
        else kinds.push("text");
    }
    const textCols = kinds.map((k, i) => (k === "text" ? i : -1)).filter((i) => i >= 0);
    if (!textCols.length) return null;

    const fields: (Field | null)[] = new Array(width).fill(null);
    fields[textCols[0]] = "symbol";
    const numOrder: Field[] = ["quantity", "buyPrice", "sellPrice"];
    let ni = 0, di = 0;
    const dateOrder: Field[] = ["entryDate", "exitDate"];
    kinds.forEach((k, i) => {
        if (k === "num" && ni < numOrder.length) fields[i] = numOrder[ni++];
        if (k === "date" && di < dateOrder.length) fields[i] = dateOrder[di++];
    });
    return ni >= 2 ? fields : null; // need at least quantity + one price
};

/* -------------------------------------------------------------------------- */
/*                                  MAIN PARSE                                */
/* -------------------------------------------------------------------------- */

export const parseTradeCsv = (text: string, options: ParseOptions = {}): ParseResult => {
    const importDate = options.importDate ?? new Date();
    const warnings: string[] = [];
    const errors: RowIssue[] = [];

    const delimiter = detectDelimiter(text);
    const decimalComma = delimiter === ";";
    const allRows = tokenize(text, delimiter);

    const base = (extra: Partial<ParseResult> = {}): ParseResult => ({
        trades: [], errors, warnings, totalRows: 0, delimiter, hadHeader: true,
        mode: "one-row-per-trade", columnMapping: {}, ignoredColumns: [], ...extra,
    });

    if (!allRows.some((r) => !isBlankRow(r))) {
        errors.push({ row: null, reason: "The file is empty." });
        return base();
    }

    /* ---- locate header or infer ---- */
    let layout: Layout;
    const found = findHeader(allRows);
    let dataStart: number;

    if (found) {
        dataStart = found.index + 1;
        layout = { hadHeader: true, headerLine: found.index, colField: found.fields, colName: allRows[found.index].cells };
        if (found.index > 0 && allRows.slice(0, found.index).some((r) => !isBlankRow(r))) {
            warnings.push(`Skipped ${allRows.slice(0, found.index).filter((r) => !isBlankRow(r)).length} line(s) above the header row.`);
        }
    } else {
        const inferred = inferHeaderless(allRows);
        if (!inferred) {
            errors.push({
                row: null,
                reason:
                    "Could not identify the columns. Include a header row with at least a stock name/symbol, quantity and buy price " +
                    "(e.g. \"Stock Name,Quantity,Buy Price,Sell Price\").",
            });
            return base({ hadHeader: false });
        }
        dataStart = 0;
        layout = {
            hadHeader: false, headerLine: -1, colField: inferred,
            colName: inferred.map((_, i) => `column ${i + 1}`),
        };
        warnings.push(
            "No header row found - assumed column order: " +
            inferred.map((f, i) => (f ? `${i + 1}=${f}` : null)).filter(Boolean).join(", ") + "."
        );
    }

    /* ---- resolve duplicate field columns (first wins) ---- */
    const fieldCol: Partial<Record<Field, number>> = {};
    const columnMapping: Record<string, string> = {};
    const ignoredColumns: string[] = [];
    layout.colField.forEach((f, i) => {
        const name = layout.colName[i] || `column ${i + 1}`;
        if (!f || f === "ignore") { if (name.trim()) ignoredColumns.push(name); return; }
        if (fieldCol[f] !== undefined) { ignoredColumns.push(name); warnings.push(`Column "${name}" duplicates "${layout.colName[fieldCol[f]!]}" (both ${f}); using the first.`); return; }
        fieldCol[f] = i;
        columnMapping[name] = f;
    });

    if (fieldCol.symbol === undefined) {
        errors.push({ row: null, reason: "No stock name / symbol column found." });
        return base({ hadHeader: layout.hadHeader, columnMapping, ignoredColumns });
    }

    const perExecution =
        fieldCol.side !== undefined &&
        fieldCol.price !== undefined &&
        fieldCol.buyPrice === undefined &&
        fieldCol.sellPrice === undefined;

    if (!perExecution && fieldCol.buyPrice === undefined && fieldCol.price === undefined) {
        errors.push({ row: null, reason: "No buy price column found." });
        return base({ hadHeader: layout.hadHeader, columnMapping, ignoredColumns });
    }
    if (fieldCol.quantity === undefined) {
        errors.push({ row: null, reason: "No quantity column found." });
        return base({ hadHeader: layout.hadHeader, columnMapping, ignoredColumns });
    }
    if (!perExecution && fieldCol.buyPrice === undefined && fieldCol.price !== undefined) {
        // only a generic "price" column and no side: treat as buy price
        fieldCol.buyPrice = fieldCol.price;
        warnings.push(`Column "${layout.colName[fieldCol.price]}" treated as the buy price.`);
    }

    /* ---- iterate rows ---- */
    const get = (r: RawRow, f: Field) => (fieldCol[f] === undefined ? "" : r.cells[fieldCol[f]!] ?? "");
    const dataRows = allRows.slice(dataStart).filter((r) => !isBlankRow(r));

    let defaultedEntryDate = 0;
    let droppedOptional = 0;
    let skippedSummary = 0;
    const trades: ParsedTrade[] = [];

    const fail = (row: number, reason: string) => errors.push({ row, reason });

    const common = (r: RawRow) => {
        // optional enrichment fields never kill a trade; bad values are dropped + counted
        const out: Partial<ParsedTrade> = {};
        const eb = normalizeEnumValue(get(r, "emotionBefore"), EMOTIONS);
        const ea = normalizeEnumValue(get(r, "emotionAfter"), EMOTIONS);
        const mk = normalizeEnumValue(get(r, "mistakeCategory"), MISTAKES);
        if (eb === "invalid") droppedOptional++; else if (eb) out.emotionBefore = eb;
        if (ea === "invalid") droppedOptional++; else if (ea) out.emotionAfter = ea;
        if (mk === "invalid") droppedOptional++; else if (mk) out.mistakeCategory = mk;
        const cs = parseNumber(get(r, "convictionScore"), decimalComma);
        if (cs !== null) {
            if (Number.isNaN(cs) || cs < 1 || cs > 10) droppedOptional++;
            else out.convictionScore = cs;
        }
        return { ...out, sector: normalizeSector(get(r, "sector")), notes: get(r, "notes") };
    };

    const readDate = (r: RawRow, f: Field, label: string): Date | null | "bad" => {
        const d = parseDate(get(r, f));
        if (d === "invalid") { fail(r.line, `Invalid ${label} "${get(r, f)}"`); return "bad"; }
        return d;
    };

    const readSymbol = (r: RawRow): string | null => {
        const raw = get(r, "symbol");
        if (isEmptyValue(raw)) { fail(r.line, "Missing stock name / symbol"); return null; }
        const sym = cleanSymbol(raw);
        if (!sym) { fail(r.line, "Missing stock name / symbol"); return null; }
        return sym;
    };

    if (!perExecution) {
        /* ---------------- ONE ROW = ONE TRADE ---------------- */
        for (const r of dataRows) {
            if (SUMMARY_ROW.test(get(r, "symbol"))) { skippedSummary++; continue; }
            const symbol = readSymbol(r); if (!symbol) continue;

            const buyPrice = parseNumber(get(r, "buyPrice"), decimalComma);
            if (buyPrice === null) { fail(r.line, "Missing buy price"); continue; }
            if (Number.isNaN(buyPrice) || buyPrice <= 0) { fail(r.line, `Invalid buy price "${get(r, "buyPrice")}"`); continue; }

            const qtyRaw = parseNumber(get(r, "quantity"), decimalComma);
            if (qtyRaw === null) { fail(r.line, "Missing quantity"); continue; }
            if (Number.isNaN(qtyRaw) || qtyRaw === 0) { fail(r.line, `Invalid quantity "${get(r, "quantity")}"`); continue; }
            const quantity = Math.abs(qtyRaw);

            let sellPrice = parseNumber(get(r, "sellPrice"), decimalComma);
            if (sellPrice !== null && Number.isNaN(sellPrice)) { fail(r.line, `Invalid sell price "${get(r, "sellPrice")}"`); continue; }
            if (sellPrice !== null && sellPrice < 0) { fail(r.line, "Sell price cannot be negative"); continue; }
            if (sellPrice === 0) sellPrice = null; // 0 in a sell column means "not sold yet"

            const entry = readDate(r, fieldCol.entryDate !== undefined ? "entryDate" : "tradeDate", "entry date");
            if (entry === "bad") continue;
            const exit = readDate(r, "exitDate", "exit date");
            if (exit === "bad") continue;

            const flag = parseOpenFlag(get(r, "isOpen"));
            let isOpen = flag !== null ? flag : sellPrice == null;
            if (isOpen && sellPrice != null && flag === true) {
                // explicitly open: ignore the sell price
                sellPrice = null;
            }
            if (!isOpen && sellPrice == null) {
                if (flag === false) { fail(r.line, "Marked closed but has no sell price"); continue; }
                isOpen = true;
            }

            let entryDate = entry as Date | null;
            if (!entryDate) { entryDate = importDate; defaultedEntryDate++; }
            if (!isOpen && exit && exit.getTime() < entryDate.getTime() && fieldCol.entryDate !== undefined) {
                // dates swapped? keep data but flag it
                warnings.push(`Row ${r.line}: exit date is before entry date.`);
            }

            trades.push({
                symbol, buyPrice, quantity, entryDate,
                sellPrice: isOpen ? null : sellPrice,
                exitDate: isOpen ? null : exit,
                isOpen,
                pnl: isOpen ? null : round2((sellPrice! - buyPrice) * quantity),
                ...(common(r) as any),
            });
        }
    } else {
        /* ---------------- ONE ROW = ONE EXECUTION (BUY / SELL) ---------------- */
        interface Exec { r: RawRow; symbol: string; side: Side; qty: number; price: number; date: Date | null; seq: number; extras: any }
        const execs: Exec[] = [];
        let seq = 0;
        for (const r of dataRows) {
            if (SUMMARY_ROW.test(get(r, "symbol"))) { skippedSummary++; continue; }
            const symbol = readSymbol(r); if (!symbol) continue;
            const side = parseSide(get(r, "side"));
            if (!side) { fail(r.line, `Unrecognised buy/sell value "${get(r, "side")}"`); continue; }
            const price = parseNumber(get(r, "price"), decimalComma);
            if (price === null) { fail(r.line, "Missing price"); continue; }
            if (Number.isNaN(price) || price <= 0) { fail(r.line, `Invalid price "${get(r, "price")}"`); continue; }
            const q = parseNumber(get(r, "quantity"), decimalComma);
            if (q === null) { fail(r.line, "Missing quantity"); continue; }
            if (Number.isNaN(q) || q === 0) { fail(r.line, `Invalid quantity "${get(r, "quantity")}"`); continue; }
            const date = readDate(r, fieldCol.entryDate !== undefined ? "entryDate" : "tradeDate", "date");
            if (date === "bad") continue;
            execs.push({ r, symbol, side, qty: Math.abs(q), price, date, seq: seq++, extras: common(r) });
        }

        // chronological order when every execution has a date; otherwise keep file order
        if (execs.length && execs.every((e) => e.date)) {
            execs.sort((a, b) => a.date!.getTime() - b.date!.getTime() || a.seq - b.seq);
        }

        const lots = new Map<string, { qty: number; price: number; date: Date | null; extras: any }[]>();
        const EPS = 1e-9;
        for (const e of execs) {
            const queue = lots.get(e.symbol) ?? [];
            lots.set(e.symbol, queue);
            if (e.side === "buy") {
                queue.push({ qty: e.qty, price: e.price, date: e.date, extras: e.extras });
                continue;
            }
            let remaining = e.qty;
            while (remaining > EPS && queue.length) {
                const lot = queue[0];
                const take = Math.min(lot.qty, remaining);
                let entryDate = lot.date;
                if (!entryDate) { entryDate = importDate; defaultedEntryDate++; }
                trades.push({
                    symbol: e.symbol, buyPrice: lot.price, sellPrice: e.price, quantity: take,
                    entryDate, exitDate: e.date, isOpen: false,
                    pnl: round2((e.price - lot.price) * take),
                    ...(lot.extras as any),
                    notes: lot.extras.notes || e.extras.notes || "",
                });
                lot.qty -= take;
                remaining -= take;
                if (lot.qty <= EPS) queue.shift();
            }
            if (remaining > EPS) {
                fail(e.r.line, `Sell of ${trim(remaining)} ${e.symbol} has no earlier matching buy (short selling is not supported)`);
            }
        }
        // anything still in inventory = open position
        lots.forEach((queue, symbol) => {
            for (const lot of queue) {
                let entryDate = lot.date;
                if (!entryDate) { entryDate = importDate; defaultedEntryDate++; }
                trades.push({
                    symbol, buyPrice: lot.price, sellPrice: null, quantity: lot.qty, entryDate,
                    exitDate: null, isOpen: true, pnl: null, ...(lot.extras as any),
                });
            }
        });
        warnings.push("File has one row per buy/sell execution; sells were matched to earlier buys (FIFO) per symbol.");
    }

    if (defaultedEntryDate) warnings.push(`${defaultedEntryDate} trade(s) had no entry date - the import date was used.`);
    if (droppedOptional) warnings.push(`${droppedOptional} optional value(s) (emotion / mistake / conviction) were not recognised and were skipped.`);
    if (skippedSummary) warnings.push(`Skipped ${skippedSummary} total/summary row(s).`);
    if (ignoredColumns.length) warnings.push(`Ignored column(s): ${ignoredColumns.join(", ")}.`);

    errors.sort((a, b) => (a.row ?? 0) - (b.row ?? 0));

    return {
        trades, errors, warnings,
        totalRows: dataRows.length - skippedSummary,
        delimiter, hadHeader: layout.hadHeader,
        mode: perExecution ? "one-row-per-execution" : "one-row-per-trade",
        columnMapping, ignoredColumns,
    };
};

const round2 = (n: number) => Math.round(n * 100) / 100;
const trim = (n: number) => String(Math.round(n * 1e6) / 1e6);

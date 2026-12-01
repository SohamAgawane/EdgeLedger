import assert from "node:assert/strict";
import { parseTradeCsv, decodeBuffer } from "../src/utils/tradeCsvParser";

const NOW = new Date("2026-12-01T00:00:00Z");
const p = (csv: string) => parseTradeCsv(csv, { importDate: NOW });
let n = 0;
const t = (name: string, fn: () => void) => { fn(); n++; console.log("ok -", name); };

t("minimal 4 columns: stock, qty, buy, sell", () => {
    const r = p("Stock Name,Quantity,Buy Price,Sell Price\nRELIANCE,10,2500,2600\nTCS,5,3500,\n");
    assert.equal(r.errors.length, 0);
    assert.equal(r.trades.length, 2);
    assert.deepEqual([r.trades[0].symbol, r.trades[0].quantity, r.trades[0].buyPrice, r.trades[0].sellPrice, r.trades[0].isOpen, r.trades[0].pnl], ["RELIANCE", 10, 2500, 2600, false, 1000]);
    assert.equal(r.trades[1].isOpen, true);
    assert.equal(r.trades[1].pnl, null);
    assert.equal(r.trades[0].sector, "Other");
    assert.equal(r.trades[0].entryDate.getTime(), NOW.getTime());
});

t("shuffled columns, odd header wording", () => {
    const r = p("Sell Price,  qty. ,SCRIP,Avg Buy Price\n110,3,infy,100\n");
    assert.equal(r.errors.length, 0);
    const x = r.trades[0];
    assert.deepEqual([x.symbol, x.quantity, x.buyPrice, x.sellPrice, x.pnl], ["INFY", 3, 100, 110, 30]);
});

t("only symbol, qty, buy (no sell column) => open trades", () => {
    const r = p("qty,buy,stock\n10,50,ITC\n");
    assert.equal(r.trades[0].isOpen, true);
});

t("BOM + CRLF + semicolon + decimal comma + currency", () => {
    const r = p("﻿Symbol;Qty;Buy;Sell\r\nSBIN;100;\"1.234,50\";\"₹1.300,00\"\r\n");
    assert.equal(r.delimiter, ";");
    assert.equal(r.trades[0].buyPrice, 1234.5);
    assert.equal(r.trades[0].sellPrice, 1300);
});

t("tab delimited, Indian grouping, Rs.", () => {
    const r = p("Symbol\tQuantity\tBuy Price\tSell Price\nHDFCBANK\t1,000\tRs. 1,25,000.50\t-\n");
    assert.equal(r.trades[0].quantity, 1000);
    assert.equal(r.trades[0].buyPrice, 125000.5);
    assert.equal(r.trades[0].isOpen, true);
});

t("junk lines above header, blank lines, total row", () => {
    const r = p("My Trades Export\nGenerated on 01/12/2026\n\nStock,Qty,Buy Price,Sell Price\nTCS,1,100,120\n\nTotal,1,100,120\n");
    assert.equal(r.trades.length, 1);
    assert.equal(r.errors.length, 0);
});

t("headerless file guesses symbol, qty, buy, sell", () => {
    const r = p("RELIANCE,10,2500,2600\nTCS,5,3500,3400\n");
    assert.equal(r.hadHeader, false);
    assert.equal(r.trades.length, 2);
    assert.deepEqual([r.trades[1].quantity, r.trades[1].buyPrice, r.trades[1].sellPrice, r.trades[1].pnl], [5, 3500, 3400, -500]);
});

t("many date formats", () => {
    const r = p("Symbol,Qty,Buy Price,Sell Price,Buy Date,Sell Date\nA,1,1,2,31-01-2026,05/02/26\nB,1,1,2,2026-02-03 09:15:00,3-Mar-2026\nC,1,1,2,\"Jan 4, 2026\",\n");
    assert.equal(r.errors.length, 0, JSON.stringify(r.errors));
    assert.equal(r.trades[0].entryDate.toISOString(), "2026-01-31T00:00:00.000Z");
    assert.equal(r.trades[0].exitDate!.toISOString(), "2026-02-05T00:00:00.000Z");
    assert.equal(r.trades[1].entryDate.toISOString(), "2026-02-03T09:15:00.000Z");
    assert.equal(r.trades[1].exitDate!.toISOString(), "2026-03-03T00:00:00.000Z");
    assert.equal(r.trades[2].entryDate.toISOString(), "2026-01-04T00:00:00.000Z");
});

t("per-row errors don't sink the file; row numbers match the file", () => {
    const r = p("Stock,Qty,Buy,Sell\nA,1,10,12\n,1,10,12\nB,x,10,12\nC,1,0,12\nD,2,5,6\n");
    assert.equal(r.trades.length, 2);
    assert.deepEqual(r.errors.map((e) => e.row), [3, 4, 5]);
});

t("optional bad enum values are dropped, not fatal", () => {
    const r = p("Symbol,Qty,Buy,Emotion Before,Mistake Category,Conviction,Sector\nA,1,10,Happy,No Stop Loss,99,banks\n");
    assert.equal(r.trades.length, 1);
    assert.equal(r.trades[0].emotionBefore, undefined);
    assert.equal(r.trades[0].mistakeCategory, "no_stop_loss");
    assert.equal(r.trades[0].convictionScore, undefined);
    assert.equal(r.trades[0].sector, "Banking");
});

t("explicit status column and symbol cleanup", () => {
    const r = p("Symbol,Qty,Buy,Sell,Status\nNSE:RELIANCE-EQ,1,10,12,Open\nTCS.NS,1,10,12,Closed\n");
    assert.equal(r.trades[0].symbol, "RELIANCE");
    assert.equal(r.trades[0].isOpen, true);
    assert.equal(r.trades[0].sellPrice, null);
    assert.equal(r.trades[1].symbol, "TCS");
    assert.equal(r.trades[1].isOpen, false);
});

t("tradebook: one row per execution, FIFO pairing, partial fills, open remainder", () => {
    const r = p(
        "symbol,trade_date,trade_type,quantity,price\n" +
        "INFY,2026-01-10,buy,10,100\n" +
        "INFY,2026-01-11,buy,10,110\n" +
        "INFY,2026-01-15,sell,15,120\n" +
        "TCS,2026-01-12,buy,5,3000\n"
    );
    assert.equal(r.mode, "one-row-per-execution");
    assert.equal(r.errors.length, 0);
    const closed = r.trades.filter((x) => !x.isOpen);
    const open = r.trades.filter((x) => x.isOpen);
    assert.deepEqual(closed.map((x) => [x.quantity, x.buyPrice, x.sellPrice, x.pnl]), [[10, 100, 120, 200], [5, 110, 120, 50]]);
    assert.equal(open.length, 2);
    assert.deepEqual(open.map((x) => [x.symbol, x.quantity]).sort(), [["INFY", 5], ["TCS", 5]]);
});

t("tradebook: sell without buy is a row error", () => {
    const r = p("symbol,type,qty,price\nINFY,sell,5,100\n");
    assert.equal(r.trades.length, 0);
    assert.equal(r.errors.length, 1);
});

t("UTF-16 LE file decodes", () => {
    const buf = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from("Symbol,Qty,Buy\nA,1,10\n", "utf16le")]);
    assert.equal(p(decodeBuffer(buf)).trades.length, 1);
});

t("quoted fields with commas/newlines in notes", () => {
    const r = p('Symbol,Qty,Buy,Notes\nA,1,10,"good, solid\nsetup"\n');
    assert.equal(r.trades[0].notes, "good, solid\nsetup");
});

t("unusable files give a clear file-level error", () => {
    assert.ok(p("").errors[0].reason.includes("empty"));
    assert.ok(p("foo,bar\n1,2\n").errors[0].reason.includes("columns"));
    assert.ok(p("Symbol,Qty\nA,1\n").errors[0].reason.includes("buy price"));
});

console.log(`\n${n} tests passed`);

t("broker holdings export: LTP / P&L / current value columns are ignored", () => {
    const r = p("Instrument,Qty.,Avg. cost,LTP,Cur. val,P&L,Net chg.,Day chg.\nRELIANCE,10,2500,2600,26000,1000,4.0,0.5\n");
    assert.equal(r.errors.length, 0, JSON.stringify(r.errors));
    assert.deepEqual([r.trades[0].symbol, r.trades[0].quantity, r.trades[0].buyPrice, r.trades[0].isOpen], ["RELIANCE", 10, 2500, true]);
});

t("header variants: 'Buy Avg. Price', 'Stock', 'No. of Shares', 'Sold Price'", () => {
    const r = p("Stock,No. of Shares,Buy Avg. Price,Sold Price\nA,2,10,15\n");
    assert.deepEqual([r.trades[0].quantity, r.trades[0].buyPrice, r.trades[0].sellPrice], [2, 10, 15]);
});

console.log("extra tests passed");

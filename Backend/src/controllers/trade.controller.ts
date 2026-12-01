import { Request, Response } from "express";
import fs from "fs";
import { ApiResponse } from "../utils/ApiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import { Trade } from "../models/trade.model";
import { ApiError } from "../utils/ApiError";
import { checkTradeAgainstRules } from "../utils/ruleEngine";
import { decodeBuffer, parseTradeCsv } from "../utils/tradeCsvParser";

/* -------------------------------------------------------------------------- */
/*                                 CONTROLLERS                                */
/* -------------------------------------------------------------------------- */

const createTrade = asyncHandler(async (req: Request, res: Response) => {
    // STEP 1 - Get fields
    const {
        symbol,
        buyPrice,
        sellPrice,
        quantity,
        entryDate,
        exitDate,
        isOpen,
        sector,
        emotionBefore,
        emotionAfter,
        mistakeCategory,
        convictionScore,
        notes
    } = req.body;

    // STEP 2 - Validate required fields
    if (
        !symbol ||
        buyPrice == null ||
        quantity == null ||
        !entryDate ||
        !sector
    ) {
        throw new ApiError(
            400,
            "Symbol, buy price, quantity, entry date and sector are required"
        );
    }

    if (!isOpen && sellPrice == null) {
        throw new ApiError(
            400,
            "Sell price is required for closed trades"
        );
    }

    // STEP 3 - Create trade
    const trade = await Trade.create({
        symbol,
        buyPrice,
        sellPrice: isOpen ? null : sellPrice,
        quantity,
        entryDate,
        exitDate: isOpen ? null : exitDate,
        isOpen,
        sector,
        emotionBefore,
        emotionAfter,
        mistakeCategory,
        convictionScore,
        notes,
        owner: req.user!._id,
    });

    // STEP 4 - Run rules engine
    const warnings = await checkTradeAgainstRules(req.user!._id, trade);

    // STEP 5 - Response
    return res.status(201).json(
        new ApiResponse(
            201,
            { trade, warnings },
            "Trade logged successfully"
        )
    );
});

const getTrades = asyncHandler(async (req: Request, res: Response) => {
    // STEP 1 — always scope to the logged in user
    const filter: any = { owner: req.user!._id };

    // STEP 2 - Optional filters from query params
    if (req.query.sector) {
        filter.sector = req.query.sector;
    }

    if (req.query.mistakeCategory) {
        filter.mistakeCategory = req.query.mistakeCategory;
    }

    // date range filter - from=2026-01-01&to=2026-06-30
    if (req.query.from || req.query.to) {
        filter.entryDate = {};
        // $gte and $lte are MongoDB range operators
        if (req.query.from) filter.entryDate.$gte = new Date(req.query.from as string);
        if (req.query.to) filter.entryDate.$lte = new Date(req.query.to as string);
    }

    // pnl range filter - minPnl=-500&maxPnl=5000
    if (req.query.minPnl || req.query.maxPnl) {
        filter.pnl = {};
        if (req.query.minPnl) filter.pnl.$gte = Number(req.query.minPnl);
        if (req.query.maxPnl) filter.pnl.$lte = Number(req.query.maxPnl);
    }

    // STEP 3 - Pagination
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    // STEP 4 - Fetch trades + total count in parallel
    const [trades, totalCount] = await Promise.all([
        Trade.find(filter)
            .sort({ entryDate: -1 })
            .skip(skip)
            .limit(limit),
        Trade.countDocuments(filter)
    ]);

    return res.status(200).json(
        new ApiResponse(200, {
            trades,
            pagination: {
                totalCount,
                totalPages: Math.ceil(totalCount / limit),
                currentPage: page,
                limit
            }
        }, "Trades fetched successfully")
    );
});

const getTradeById = asyncHandler(async (req: Request, res: Response) => {
    // STEP 1 - Find trade by id
    const trade = await Trade.findById(req.params.id);

    // STEP 2 - 404 if it does not exist
    if (!trade) {
        throw new ApiError(404, "Trade not found");
    }

    // STEP 3 - If it exists but belongs to someone else
    if (trade.owner.toString() !== req.user!._id.toString()) {
        throw new ApiError(403, "You are not authorized to access this trade");
    }

    return res.status(200).json(
        new ApiResponse(200, trade, "Trade fetched successfully")
    );
});

const updateTrade = asyncHandler(async (req: Request, res: Response) => {
    // STEP 1 - Find the trade
    const trade: any = await Trade.findById(req.params.id);

    if (!trade) {
        throw new ApiError(404, "Trade not found");
    }

    // STEP 2 - Check ownership
    if (trade.owner.toString() !== req.user!._id.toString()) {
        throw new ApiError(403, "You are not authorized to access this trade");
    }

    // STEP 3 - Allowed fields
    const allowedFields = [
        "symbol",
        "buyPrice",
        "sellPrice",
        "quantity",
        "entryDate",
        "exitDate",
        "isOpen",
        "sector",
        "emotionBefore",
        "emotionAfter",
        "mistakeCategory",
        "convictionScore",
        "notes",
    ];

    allowedFields.forEach((field) => {
        if (req.body[field] !== undefined) {
            trade[field] = req.body[field];
        }
    });

    // STEP 4 - Handle open trades
    if (trade.isOpen) {
        trade.sellPrice = null;
        trade.exitDate = null;
    } else {
        if (trade.sellPrice == null) {
            throw new ApiError(
                400,
                "Sell price is required for closed trades"
            );
        }

        if (!trade.exitDate) {
            throw new ApiError(
                400,
                "Exit date is required for closed trades"
            );
        }
    }

    // STEP 5 - Save
    await trade.save({ validateBeforeSave: true });

    return res.status(200).json(
        new ApiResponse(
            200,
            trade,
            "Trade updated successfully"
        )
    );
});

const deleteTrade = asyncHandler(async (req: Request, res: Response) => {
    // STEP 1 - Find the trade
    const trade = await Trade.findById(req.params.id);

    if (!trade) {
        throw new ApiError(404, "Trade not found");
    }

    // STEP 2 - Check ownership
    if (trade.owner.toString() !== req.user!._id.toString()) {
        throw new ApiError(403, "You are not authorized to access this trade");
    }

    // STEP 3 - Delete the trade
    await Trade.findByIdAndDelete(req.params.id);

    return res.status(200).json(
        new ApiResponse(200, { deleted: true }, "Trade deleted successfully")
    );
});

const importTradesFromCSV = asyncHandler(async (req: Request, res: Response) => {
    // STEP 1 - Check upload
    if (!req.file) {
        throw new ApiError(400, "No file uploaded");
    }

    const filePath = req.file.path;

    try {
        // STEP 2 - Parse. Columns can be in any order and most are optional; see utils/tradeCsvParser.ts
        const buffer = await fs.promises.readFile(filePath);
        const parsed = parseTradeCsv(decodeBuffer(buffer));
        const errors = [...parsed.errors];

        // A file-level problem (no header / no symbol column / empty) means nothing was importable
        const fileLevelError = errors.find((e) => e.row === null && parsed.trades.length === 0);
        if (fileLevelError) {
            throw new ApiError(400, fileLevelError.reason, errors);
        }

        // STEP 3 - Schema-validate every parsed trade (enums, min/max, ...) so one bad row can't sink the batch
        const docs: any[] = [];
        for (const t of parsed.trades) {
            const doc = { ...t, owner: req.user!._id };
            const schemaErr = new Trade(doc).validateSync();
            if (schemaErr) {
                errors.push({
                    row: null,
                    reason: `${t.symbol}: ${Object.values(schemaErr.errors).map((e: any) => e.message).join("; ")}`,
                });
                continue;
            }
            docs.push(doc);
        }

        // STEP 4 - Insert (partial success allowed). insertMany skips save hooks, pnl is already computed.
        let imported = 0;
        if (docs.length > 0) {
            try {
                const inserted = await Trade.insertMany(docs, { ordered: false });
                imported = inserted.length;
            } catch (err: any) {
                imported = err.result?.insertedCount ?? err.insertedDocs?.length ?? 0;
                errors.push({ row: null, reason: `Database error: ${err.message}` });
            }
        }

        // STEP 5 - Response (existing keys unchanged; extra keys are additive)
        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    totalRows: parsed.totalRows,
                    imported,
                    failed: errors.length,
                    errors,
                    warnings: parsed.warnings,
                    detectedColumns: parsed.columnMapping,
                    ignoredColumns: parsed.ignoredColumns,
                    format: parsed.mode,
                },
                `Import completed. ${imported} trades imported.`
            )
        );
    } finally {
        // Always delete temp file, even on error
        fs.promises.unlink(filePath).catch(() => {});
    }
});

export { createTrade, getTrades, getTradeById, updateTrade, deleteTrade, importTradesFromCSV };
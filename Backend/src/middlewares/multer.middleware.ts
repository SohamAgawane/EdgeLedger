import multer, { FileFilterCallback } from "multer";
import { Request } from "express";
import path from "path";
import fs from "fs";
import { ApiError } from "../utils/ApiError";

const UPLOAD_DIR = "./public/temp";
// make sure the temp folder exists (it is missing on fresh deploys when .gitkeep is not shipped)
try { fs.mkdirSync(UPLOAD_DIR, { recursive: true }); } catch { /* ignore */ }

const storage = multer.diskStorage({
  destination: (req: Request, file: Express.Multer.File, cb) => {
    cb(null, UPLOAD_DIR);
  },

  filename: (req: Request, file: Express.Multer.File, cb) => {
    // strip any path parts from the client-supplied name
    const uniqueSuffix = `${Date.now()}-${path.basename(file.originalname)}`;
    cb(null, uniqueSuffix);
  },
});

// Browsers / OSes label the same .csv file differently (Windows + Excel often send
// application/vnd.ms-excel, some send application/octet-stream or text/plain),
// so the file extension is checked as well as the MIME type.
const allowedExtensions = [".csv", ".tsv", ".txt"];
const allowedMimeTypes = [
  "text/csv",
  "text/x-csv",
  "text/plain",
  "text/tab-separated-values",
  "application/csv",
  "application/x-csv",
  "application/vnd.ms-excel",
  "application/octet-stream",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // only passes if the extension is also .csv
];

const fileFilter = (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  if (allowedExtensions.includes(ext) && allowedMimeTypes.includes(file.mimetype.toLowerCase())) {
    cb(null, true);
  } else {
    cb(new ApiError(400, "Only CSV files (.csv) are allowed."));
  }
};

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter,
});

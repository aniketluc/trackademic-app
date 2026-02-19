import "dotenv/config";
import { Request, Response } from "express";
// @ts-ignore
import PdfPrinterNode from "pdfmake/js/Printer.js";
import QRCode from "qrcode";
import { getCVData } from "./cv.service.js";
import { createCvDocumentDefinition } from "./cv.pdfmake.js";

const PdfPrinter = (PdfPrinterNode as any).default || PdfPrinterNode;

const fonts = {
  Helvetica: {
    normal: "Helvetica",
    bold: "Helvetica-Bold",
    italics: "Helvetica-Oblique",
    bolditalics: "Helvetica-BoldOblique",
  },
  Times: {
    normal: "Times-Roman",
    bold: "Times-Bold",
    italics: "Times-Italic",
    bolditalics: "Times-BoldItalic",
  },
};

export const exportCV = async (req: Request, res: Response) => {
  const userId = (req as any).user.id;

  const data = await getCVData(userId);
  
  // Generate QR Code for Profile Verification
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const profileUrl = `${frontendUrl}/profile/${data.user.username}`;
  const qrCodeData = await QRCode.toDataURL(profileUrl, {
      margin: 1,
      width: 150,
      color: {
          dark: "#18181b",
          light: "#ffffff"
      }
  });

  const docDefinition = createCvDocumentDefinition(data, qrCodeData);

  const printer = new PdfPrinter(fonts);
  const doc = await printer.createPdfKitDocument(docDefinition);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${data.user.username}-cv.pdf"`
  );

  doc.pipe(res);
  doc.end();
};

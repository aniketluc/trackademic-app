import "dotenv/config";
import { Request, Response } from "express";
// @ts-ignore
import PdfPrinterNode from "pdfmake/js/Printer.js";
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
  const docDefinition = createCvDocumentDefinition(data);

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

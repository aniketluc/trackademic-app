import "dotenv/config";
import { Request, Response } from "express";
import puppeteer from "puppeteer";
import { getCVData } from "./cv.service.js";
import { cvTemplate } from "./cv.template.js";

export const exportCV = async (req: Request, res: Response) => {
  const userId = (req as any).user.id;

  const data = await getCVData(userId);
  const html = cvTemplate(data);

  // const browser = await puppeteer.launch({
  //   args: ["--no-sandbox", "--disable-setuid-sandbox"],
  // });
  const browser = await puppeteer.launch({
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH!,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "networkidle0" });

  const pdf = await page.pdf({
    format: "A4",
    printBackground: true,
  });

  await browser.close();

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${data.user.username}-cv.pdf"`
  );

  res.send(pdf);
};

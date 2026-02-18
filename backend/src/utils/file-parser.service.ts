import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import mammoth from "mammoth";
import { Readable } from "stream";
import { signUrl } from "./s3.js";
import zlib from "zlib";

// Helper function to validate AWS environment variables
const validateAwsConfig = () => {
  const missing = [];
  if (!process.env.AWS_REGION) missing.push("AWS_REGION");
  if (!process.env.AWS_ACCESS_KEY_ID) missing.push("AWS_ACCESS_KEY_ID");
  if (!process.env.AWS_SECRET_ACCESS_KEY) missing.push("AWS_SECRET_ACCESS_KEY");
  if (!process.env.S3_BUCKET_NAME) missing.push("S3_BUCKET_NAME");
  
  if (missing.length > 0) {
    console.warn(`AWS environment variables not set: ${missing.join(", ")}. File processing will be disabled.`);
    return false;
  }
  return true;
};

const getS3Client = () => {
  if (!validateAwsConfig()) {
    return null;
  }
  return new S3Client({
    region: process.env.AWS_REGION!,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  });
};

async function streamToBuffer(stream: Readable): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(Buffer.concat(chunks)));
  });
}

export const getFileBuffer = async (
  fileUrl: string
): Promise<{ buffer: Buffer; mimeType: string } | null> => {
  try {
    const s3Client = getS3Client();
    if (!s3Client) return null;

    let s3Key = fileUrl;
    if (fileUrl.startsWith("https://")) {
      const url = new URL(fileUrl);
      s3Key = url.pathname.substring(1);
    }

    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME!,
      Key: s3Key,
    });
    const { Body, ContentType } = await s3Client.send(command);

    if (!Body || !(Body instanceof Readable)) {
      throw new Error("Failed to download file from S3.");
    }

    const buffer = await streamToBuffer(Body);
    
    let decompressedBuffer = buffer;
    if (buffer.length > 2 && buffer[0] === 0x1f && buffer[1] === 0x8b) {
        try {
            decompressedBuffer = zlib.gunzipSync(buffer);
        } catch (err) {
            console.warn("Decompression failed", err);
        }
    }

    return { 
      buffer: decompressedBuffer, 
      mimeType: ContentType || "application/octet-stream" 
    };
  } catch (error) {
    console.error("Error fetching file buffer:", error);
    return null;
  }
};

export const extractTextFromFile = async (
  fileUrl: string,
  fileType: "pdf" | "docx" | "image"
): Promise<string | null> => {
  if (fileType === "image") {
    return null; // Cannot extract text from images yet
  }

  try {
    const s3Client = getS3Client();
    if (!s3Client) {
      console.warn("S3 client not initialized. Skipping file text extraction.");
      return null;
    }

    // Get signed URL for secure access
    const signedUrl = await signUrl(fileUrl);
    if (!signedUrl) {
      console.warn("Failed to generate signed URL. Skipping file text extraction.");
      return null;
    }

    // Extract S3 key from original URL
    let s3Key = fileUrl;
    if (fileUrl.startsWith("https://")) {
      const url = new URL(fileUrl);
      s3Key = url.pathname.substring(1); // Remove leading slash
    }

    console.log("Extracting text from S3 key:", s3Key);

    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME!,
      Key: s3Key,
    });
    const { Body } = await s3Client.send(command);

    if (!Body || !(Body instanceof Readable)) {
      throw new Error("Failed to download file from S3.");
    }

    const buffer = await streamToBuffer(Body);
    
    // Check if gzipped (magic numbers: 1f 8b)
    let decompressedBuffer = buffer;
    if (buffer.length > 2 && buffer[0] === 0x1f && buffer[1] === 0x8b) {
        try {
            decompressedBuffer = zlib.gunzipSync(buffer);
        } catch (err) {
            console.warn("Failed to decompress file, treating as raw.", err);
        }
    }

    if (fileType === "pdf") {
      try {
        // Dynamic import for pdf-parse
        const pdfModule = (await import("pdf-parse")) as any;
        
        let extractedText = "";
        
        // Handle different versions of pdf-parse
        if (pdfModule.PDFParse) {
          // New API (Mehmet Kozan's version - ^2.0.0)
          const pdf = new pdfModule.PDFParse({ data: decompressedBuffer });
          const result = await pdf.getText();
          extractedText = result.text;
          await pdf.destroy();
        } else {
          // Old API (original pdf-parse - ^1.0.0)
          const pdfParse = pdfModule.default || pdfModule;
          const data = await pdfParse(decompressedBuffer);
          extractedText = data.text;
        }
        
        return extractedText;
      } catch (pdfError) {
        console.error("PDF parsing error:", pdfError);
        throw new Error("Failed to parse PDF content");
      }
    }

    if (fileType === "docx") {
      const { value } = await mammoth.extractRawText({ buffer: decompressedBuffer });
      return value;
    }

    return null;
  } catch (error) {
    console.error(`Error extracting text from ${fileType} file:`, error);
    throw new Error("Failed to process file for AI summary.");
  }
};

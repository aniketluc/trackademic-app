import { DeleteObjectCommand, GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Upload } from "@aws-sdk/lib-storage";
import { createGzip } from "zlib";
import { Readable } from "stream";
import crypto from "crypto";
import "dotenv/config";

let s3Client: S3Client | null = null;

export const getS3Client = () => {
  if (s3Client) return s3Client;

  if (!process.env.AWS_REGION || !process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
     console.warn("S3 credentials missing. S3 features will be disabled.");
     return null;
  }

  s3Client = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  });
  return s3Client;
};

export const signUrl = async (url: string | null): Promise<string | null> => {
  if (!url) return null;
  if (!url.includes("s3") && !url.includes("amazonaws")) return url; // not an S3 url

  const s3 = getS3Client();
  if (!s3) return url;

  try {
    // Extract key from URL
    let key = url;
    if (url.startsWith("http")) {
        const urlObj = new URL(url);
        key = urlObj.pathname.substring(1); 
    }

    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME!,
      Key: key,
    });

    return await getSignedUrl(s3, command, { expiresIn: 3600 }); // 1 hour
  } catch (err) {
    console.error("Error signing URL:", err);
    return url; // return original if fail
  }
};

export const uploadFileToS3 = async (
  file: Express.Multer.File,
  folder: string
): Promise<{ location: string; key: string }> => {
  const s3 = getS3Client();
  if (!s3 || !process.env.S3_BUCKET_NAME) {
    throw new Error("S3 not configured");
  }

  const ext = file.originalname.split(".").pop();
  const filename = `${crypto.randomUUID()}.${ext}`;
  const key = `${folder}/${filename}`;

  // Create a readable stream from the buffer
  const stream = Readable.from(file.buffer);
  
  // Create gzip stream
  const gzip = createGzip();
  
  const upload = new Upload({
    client: s3,
    params: {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      Body: stream.pipe(gzip),
      ContentType: file.mimetype,
      ContentEncoding: "gzip",
    },
  });

  await upload.done();
  
  // Construct location URL
  const location = `https://${process.env.S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

  return { location, key };
};

export const deleteFileFromS3 = async (keyOrUrl: string) => {
    const s3 = getS3Client();
    if (!s3 || !process.env.S3_BUCKET_NAME) return;

    let key = keyOrUrl;
    if (keyOrUrl.startsWith("http")) {
        try {
             const urlObj = new URL(keyOrUrl);
             key = urlObj.pathname.substring(1);
        } catch (e) {
            console.warn("Invalid URL passed to deleteFileFromS3", keyOrUrl);
            return;
        }
    }

    try {
        await s3.send(new DeleteObjectCommand({
            Bucket: process.env.S3_BUCKET_NAME,
            Key: key
        }));
        console.log(`Deleted S3 file: ${key}`);
    } catch (err) {
        console.error("Error deleting file from S3:", err);
    }
}
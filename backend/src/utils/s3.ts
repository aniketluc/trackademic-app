import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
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
  if (!url.includes("s3")) return url; // not an S3 url

  const s3 = getS3Client();
  if (!s3) return url;

  try {
    // Extract key from URL
    const urlObj = new URL(url);
    const key = urlObj.pathname.substring(1); 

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

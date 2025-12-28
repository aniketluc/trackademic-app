import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import "dotenv/config";

export const s3 = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export const signUrl = async (url: string | null): Promise<string | null> => {
  if (!url) return null;
  if (!url.includes("s3")) return url; // not an S3 url

  try {
    // Extract key from URL
    // Format: https://bucket.s3.region.amazonaws.com/folder/key
    const urlObj = new URL(url);
    // Pathname starts with /, so remove it. 
    // BUT if the bucket is in the path (path-style), it might differ.
    // Assuming virtual-hosted-style (bucket.s3...) based on user input.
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

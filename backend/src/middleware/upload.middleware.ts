import crypto from "crypto";
import multer from "multer";
import multerS3 from "multer-s3";
import { getS3Client } from "../utils/s3.js";

const createUploadMiddleware = (folder: string) => {
  const s3 = getS3Client();

  if (!s3) {
      // Fallback or warning if S3 is missing
      console.warn(`S3 client not initialized for folder: ${folder}. Uploads will fail.`);
  }

  return multer({
    storage: multerS3({
      s3: s3 as any,
      bucket: process.env.S3_BUCKET_NAME!,
      contentType: multerS3.AUTO_CONTENT_TYPE,
      key: (_req, file, cb) => {
        const ext = file.originalname.split(".").pop();
        const name = crypto.randomUUID();
        cb(null, `${folder}/${name}.${ext}`);
      },
    }),
    limits: {
      fileSize: 10 * 1024 * 1024,
    },
  });
};

export const upload = createUploadMiddleware("posts");
export const uploadAvatar = createUploadMiddleware("avatars");

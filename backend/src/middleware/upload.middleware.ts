import crypto from "crypto";
import multer from "multer";
import multerS3 from "multer-s3";
import { s3 } from "../utils/s3";

export const upload = multer({
  storage: multerS3({
    s3,
    bucket: process.env.S3_BUCKET_NAME!,
    contentType: multerS3.AUTO_CONTENT_TYPE,
    key: (_req, file, cb) => {
      const ext = file.originalname.split(".").pop();
      const name = crypto.randomUUID();
      cb(null, `posts/${name}.${ext}`);
    },
  }),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

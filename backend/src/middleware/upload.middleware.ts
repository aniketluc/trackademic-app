import multer from "multer";

const createUploadMiddleware = (folder: string) => {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB
    },
  });
};

export const upload = createUploadMiddleware("posts");
export const uploadAvatar = createUploadMiddleware("avatars");
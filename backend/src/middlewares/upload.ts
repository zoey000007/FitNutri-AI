/**
 * 文件上传中间件 —— 基于 Multer
 *
 * 设计：
 *   1. 使用 memoryStorage —— 图片不落盘，直接进入内存处理（生产环境适配对象存储）
 *   2. 文件大小限制 —— 防止大图上传导致服务崩溃
 *   3. 文件类型校验 —— 仅允许 jpg/png/webp/heic 常见图片格式
 *   4. 上传后使用 sharp 进行服务端二次压缩
 */
import multer from 'multer';
import path from 'path';
import config from '../config';
import { sendError } from '../utils/response';
import type { Request } from 'express';

// 允许的图片 MIME 类型
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

// 允许的文件扩展名
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];

/** 文件过滤函数 */
function fileFilter(req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) {
  const ext = path.extname(file.originalname).toLowerCase();

  if (ALLOWED_MIME_TYPES.includes(file.mimetype) || ALLOWED_EXTENSIONS.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`不支持的文件类型: ${file.mimetype}，仅支持 JPG/PNG/WebP/HEIC`));
  }
}

// Multer 实例 —— 内存存储，大小限制
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.upload.maxFileSize,
    files: 1, // 单次仅上传 1 张图片
  },
  fileFilter,
});

/** 单图上传中间件 */
export const uploadSingle = upload.single('image');

/** 上传错误处理包装中间件 */
export function uploadErrorHandler(req: Request, res: any, next: any) {
  uploadSingle(req, res, (err: any) => {
    if (err) {
      // Multer 错误
      if (err.code === 'LIMIT_FILE_SIZE') {
        sendError(res, `图片大小超出限制（最大 ${Math.round(config.upload.maxFileSize / 1024 / 1024)}MB）`, 413);
        return;
      }
      sendError(res, err.message || '图片上传失败', 400);
      return;
    }
    // 验证文件是否存在
    if (!req.file) {
      sendError(res, '请上传餐食图片', 400);
      return;
    }
    next();
  });
}

export default { uploadSingle, uploadErrorHandler };

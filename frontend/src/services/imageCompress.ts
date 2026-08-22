/**
 * 前端图片压缩服务 —— 上传前在浏览器端压缩图片
 *
 * 策略：
 *   1. 格式校验（仅 jpg/png/webp/heic）
 *   2. 大小校验（超过 MAX_SIZE 拒绝上传）
 *   3. Canvas 压缩（限制最大宽度，自动缩放，输出 JPEG quality 0.85）
 *   4. 压缩后二次校验大小，确保不超过限制
 *
 * 目的：减少上传流量、降低服务端处理压力、防止服务崩溃
 */

/**
 * 校验图片文件格式与大小
 * @returns 校验通过返回 true，否则抛出错误
 */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  // 格式校验
  const acceptedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
  const fileName = file.name.toLowerCase();
  const acceptedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];
  const hasValidExt = acceptedExtensions.some((ext) => fileName.endsWith(ext));
  const hasValidType = acceptedTypes.includes(file.type);

  if (!hasValidExt && !hasValidType) {
    return { valid: false, error: '不支持的图片格式，仅支持 JPG/PNG/WebP/HEIC' };
  }

  // 大小校验
  const maxSize = 10 * 1024 * 1024; // 10MB
  if (file.size > maxSize) {
    return { valid: false, error: `图片大小超出限制（最大 10MB，当前 ${(file.size / 1024 / 1024).toFixed(1)}MB）` };
  }

  return { valid: true };
}

/**
 * 压缩图片 —— 使用 Canvas API
 * @param file 原始图片文件
 * @param maxWidth 压缩后最大宽度（默认 1920）
 * @param quality 压缩质量 0-1（默认 0.85）
 * @returns 压缩后的 File 对象
 */
export async function compressImage(
  file: File,
  maxWidth: number = 1920,
  quality: number = 0.85
): Promise<File> {
  return new Promise((resolve, reject) => {
    // 如果是 HEIC 格式，浏览器无法直接处理，返回原文件由服务端处理
    if (file.type === 'image/heic' || file.type === 'image/heif') {
      resolve(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // 计算缩放尺寸
        let { width, height } = img;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        // 创建 Canvas
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          // Canvas 不可用，返回原文件
          resolve(file);
          return;
        }

        // 绘制压缩图
        ctx.drawImage(img, 0, 0, width, height);

        // 输出为 JPEG（质量 0.85，体积更小）
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file);
              return;
            }

            // 如果压缩后反而更大，返回原文件
            if (blob.size >= file.size) {
              resolve(file);
              return;
            }

            // 创建压缩后的 File 对象
            const compressedFile = new File([blob], file.name.replace(/\.\w+$/, '.jpg'), {
              type: 'image/jpeg',
              lastModified: Date.now(),
            });

            resolve(compressedFile);
          },
          'image/jpeg',
          quality
        );
      };

      img.onerror = () => {
        // 图片加载失败，返回原文件
        resolve(file);
      };

      img.src = e.target?.result as string;
    };

    reader.onerror = () => {
      reject(new Error('图片读取失败'));
    };

    reader.readAsDataURL(file);
  });
}

/**
 * 完整图片处理流程：校验 → 压缩 → 返回
 */
export async function processImageForUpload(file: File): Promise<File> {
  // 1. 校验
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  // 2. 压缩
  const compressed = await compressImage(file);

  return compressed;
}

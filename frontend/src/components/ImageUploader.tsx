/**
 * 图片上传组件 —— 拖拽上传 + 点击上传 + 预览 + 前端压缩
 *
 * 功能：
 *   1. 支持拖拽和点击两种上传方式
 *   2. 前端自动格式校验 + 大小校验
 *   3. 上传前 Canvas 压缩（减少流量、防止服务崩溃）
 *   4. 图片预览
 *   5. 上传状态与进度反馈
 */
import { useState, useCallback, useRef, type DragEvent } from 'react';
import { Upload, ImageIcon, X, Check } from 'lucide-react';
import clsx from 'clsx';
import { processImageForUpload } from '../services/imageCompress';
import toast from 'react-hot-toast';

interface ImageUploaderProps {
  onFileSelected: (file: File) => void;
  loading?: boolean;
}

export default function ImageUploader({ onFileSelected, loading = false }: ImageUploaderProps) {
  const [dragActive, setDragActive] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [fileSize, setFileSize] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    try {
      // 前端压缩处理
      const processedFile = await processImageForUpload(file);

      // 生成预览
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target?.result as string);
      };
      reader.readAsDataURL(processedFile);

      setFileName(processedFile.name);
      setFileSize(`${(processedFile.size / 1024 / 1024).toFixed(2)} MB`);

      // 回调
      onFileSelected(processedFile);
    } catch (err: any) {
      toast.error(err.message || '图片处理失败');
    }
  }, [onFileSelected]);

  // 拖拽事件
  const handleDrag = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  // 选择文件
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  };

  // 清除
  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreview(null);
    setFileName('');
    setFileSize('');
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <div
      className={clsx('upload-zone p-8', dragActive && 'upload-zone-active')}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      onClick={() => !loading && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.heic,.heif"
        onChange={handleChange}
        className="hidden"
        disabled={loading}
      />

      {preview ? (
        // 预览状态
        <div className="space-y-4">
          <div className="relative">
            <img
              src={preview}
              alt="餐食预览"
              className="max-h-64 mx-auto rounded-xl object-contain"
            />
            {!loading && (
              <button
                onClick={handleClear}
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/50 text-white hover:bg-black/70 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="flex items-center justify-center gap-2 text-sm text-dark-500 dark:text-dark-400">
            <ImageIcon className="h-4 w-4" />
            <span className="font-medium">{fileName}</span>
            <span className="text-dark-300">·</span>
            <span>{fileSize}</span>
            {loading && (
              <span className="text-mint-500 flex items-center gap-1">
                · AI 识别中...
              </span>
            )}
          </div>
        </div>
      ) : (
        // 空状态
        <div className="text-center py-8">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-mint-100 dark:bg-mint-900/30 flex items-center justify-center mb-4">
            <Upload className="h-7 w-7 text-mint-600 dark:text-mint-400" />
          </div>
          <p className="text-base font-semibold text-dark-700 dark:text-dark-200 mb-1">
            拖拽餐食图片到此处
          </p>
          <p className="text-sm text-dark-400 dark:text-dark-500">
            或点击选择文件
          </p>
          <div className="mt-3 flex items-center justify-center gap-2 text-xs text-dark-400 dark:text-dark-500">
            <span className="tag tag-mint">JPG</span>
            <span className="tag tag-mint">PNG</span>
            <span className="tag tag-mint">WebP</span>
            <span className="tag tag-neutral">最大 10MB</span>
          </div>
        </div>
      )}

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/70 dark:bg-dark-900/70 backdrop-blur-sm rounded-2xl">
          <div className="flex flex-col items-center gap-3">
            <svg className="animate-spin h-10 w-10 text-mint-500" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <p className="text-sm font-medium text-mint-600 dark:text-mint-400">AI 正在识别食物...</p>
          </div>
        </div>
      )}
    </div>
  );
}

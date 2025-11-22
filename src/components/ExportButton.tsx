
import React from 'react';
import html2canvas from 'html2canvas';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export const ExportButton: React.FC = () => {
  const [isExporting, setIsExporting] = React.useState(false);

  const exportAsImage = async () => {
    setIsExporting(true);
    
    try {
      const element = document.getElementById('image-content');
      if (!element) {
        toast.error('未找到要导出的内容');
        return;
      }

      // 使用后端代理来获取图片
      const PROXY_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/image-proxy`;

      const loadImageToDataURL = async (src: string): Promise<string> => {
        return new Promise((resolve, reject) => {
          const imgEl = new Image();
          imgEl.crossOrigin = 'anonymous';
          imgEl.onload = () => {
            try {
              const c = document.createElement('canvas');
              c.width = imgEl.naturalWidth;
              c.height = imgEl.naturalHeight;
              const ctx = c.getContext('2d');
              if (!ctx) return reject(new Error('Canvas context missing'));
              ctx.drawImage(imgEl, 0, 0);
              resolve(c.toDataURL('image/png'));
            } catch (e) {
              reject(e);
            }
          };
          imgEl.onerror = reject;
          
          // 如果是外部 URL，使用后端代理
          if (src.startsWith('http://') || src.startsWith('https://')) {
            imgEl.src = `${PROXY_URL}?url=${encodeURIComponent(src)}`;
          } else {
            imgEl.src = src;
          }
        });
      };

      const images = element.querySelectorAll('img');
      const imagePromises = Array.from(images).map(async (img) => {
        const originalSrc = img.getAttribute('src') ?? '';
        if (!originalSrc || originalSrc.startsWith('data:')) return true;
        try {
          const dataUrl = await loadImageToDataURL(originalSrc);
          img.setAttribute('src', dataUrl);
          return true;
        } catch (error) {
          console.warn('#image-inline-fail', originalSrc, error);
          return false;
        }
      });

      await Promise.all(imagePromises);

      // 创建高质量截图
      const canvas = await html2canvas(element, {
        useCORS: true,
        allowTaint: false,
        scale: 2,
        backgroundColor: null,
        width: 400,
        height: element.scrollHeight,
      });

      // 转换为blob并下载
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `xiaohongshu-post-${Date.now()}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
          
          toast.success('图片已成功下载到本地！');
        }
      }, 'image/png', 1.0);
      
    } catch (error) {
      console.error('导出失败:', error);
      toast.error('导出失败，请重试');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button
      onClick={exportAsImage}
      disabled={isExporting}
      className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 font-noto"
      size="lg"
    >
      {isExporting ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          导出中...
        </>
      ) : (
        <>
          <Download className="mr-2 h-4 w-4" />
          下载图片
        </>
      )}
    </Button>
  );
};

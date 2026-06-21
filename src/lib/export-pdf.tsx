'use client';

import { useState, useRef, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import { toPng } from 'html-to-image';

interface ExportPdfButtonProps {
  recordId: string;
  date: string;
  photoUrls: string[];
  textContent: string;
  nickname?: string;
}

export function ExportPdfButton({ date, photoUrls, textContent, nickname }: ExportPdfButtonProps) {
  const [exporting, setExporting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleExport = useCallback(async () => {
    if (!containerRef.current) return;
    setExporting(true);
    try {
      // 显示隐藏的渲染容器
      const container = containerRef.current;
      container.style.display = 'block';

      // 等待图片加载完成
      const images = container.querySelectorAll('img');
      await Promise.all(
        Array.from(images).map(
          (img) =>
            new Promise<void>((resolve) => {
              if (img.complete) {
                resolve();
              } else {
                img.onload = () => resolve();
                img.onerror = () => resolve();
              }
            })
        )
      );

      // 等待一小段时间确保渲染完成
      await new Promise((r) => setTimeout(r, 300));

      // 使用 html-to-image 截取容器为 PNG
      const dataUrl = await toPng(container, {
        quality: 0.95,
        pixelRatio: 2, // 2x 分辨率，确保清晰
      });

      // 隐藏渲染容器
      container.style.display = 'none';

      // 生成 PDF
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 15;

      // 计算图片在 PDF 中的尺寸
      // 容器宽度 380px 对应 PDF 内容宽度
      const pdfContentWidth = pageWidth - margin * 2;
      const pdfContentHeight = pageHeight - margin * 2;

      // 获取截图的实际像素尺寸
      const img = new Image();
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.src = dataUrl;
      });

      const imgRatio = img.width / img.height;
      let imgW = pdfContentWidth;
      let imgH = imgW / imgRatio;

      // 如果内容高度超过一页，按比例缩放到多页
      if (imgH > pdfContentHeight) {
        // 内容超过一页，需要分页
        const totalPages = Math.ceil(imgH / pdfContentHeight);
        const srcPageHeight = img.height / totalPages;

        for (let i = 0; i < totalPages; i++) {
          if (i > 0) pdf.addPage();

          // 裁剪对应区域
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = srcPageHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(
              img,
              0, srcPageHeight * i, img.width, srcPageHeight,
              0, 0, img.width, srcPageHeight
            );
            const pageDataUrl = canvas.toDataURL('image/jpeg', 0.92);
            pdf.addImage(pageDataUrl, 'JPEG', margin, margin, pdfContentWidth, pdfContentHeight);
          }
        }
      } else {
        // 内容不超过一页，居中放置
        const yOffset = margin + (pdfContentHeight - imgH) / 2;
        pdf.addImage(dataUrl, 'JPEG', margin, yOffset, imgW, imgH);
      }

      const formattedDate = date.replace(/-/g, '');
      pdf.save(`咪记_${formattedDate}.pdf`);
    } catch (error) {
      console.error('导出PDF失败:', error);
    } finally {
      if (containerRef.current) {
        containerRef.current.style.display = 'none';
      }
      setExporting(false);
    }
  }, [date]);

  // 格式化日期显示
  const dateObj = new Date(date + 'T00:00:00');
  const dateStr = `${dateObj.getFullYear()}.${String(dateObj.getMonth() + 1).padStart(2, '0')}.${String(dateObj.getDate()).padStart(2, '0')}`;

  return (
    <>
      <button
        onClick={handleExport}
        disabled={exporting}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200
          bg-white text-[#4A3347] border border-[#F8A4B8]/30 hover:bg-[#FDDCE6] hover:border-[#F8A4B8]/50
          disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {exporting ? (
          <>
            <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            导出中...
          </>
        ) : (
          <>
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            导出PDF
          </>
        )}
      </button>

      {/* 隐藏的渲染容器 — 用于生成 PDF 截图 */}
      <div
        ref={containerRef}
        style={{
          display: 'none',
          position: 'fixed',
          left: '-9999px',
          top: '0',
          width: '380px',
          background: '#FFF5F8',
          padding: '24px',
          fontFamily: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
          zIndex: -1,
        }}
      >
        {/* 标题区 */}
        <div style={{ textAlign: 'center', marginBottom: '16px' }}>
          <div style={{ fontSize: '20px', fontWeight: 600, color: '#F8A4B8', marginBottom: '4px' }}>
            咪记
          </div>
          <div style={{ fontSize: '12px', color: '#9B8A9E' }}>
            {nickname ? `${nickname}  ·  ${dateStr}` : dateStr}
          </div>
        </div>

        {/* 分隔线 */}
        <div style={{ height: '1px', background: '#F8A4B8', marginBottom: '16px' }} />

        {/* 照片区 */}
        {photoUrls.map((url, i) => (
          <div key={i} style={{ marginBottom: '8px', textAlign: 'center' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/proxy-image?url=${encodeURIComponent(url)}`}
              alt={`照片${i + 1}`}
              style={{
                maxWidth: '100%',
                maxHeight: '300px',
                borderRadius: '8px',
                objectFit: 'contain',
              }}
              crossOrigin="anonymous"
            />
          </div>
        ))}

        {/* 文字内容 */}
        {textContent && (
          <div style={{
            fontSize: '14px',
            lineHeight: '1.8',
            color: '#4A3347',
            marginTop: '12px',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}>
            {textContent}
          </div>
        )}

        {/* 页脚 */}
        <div style={{
          textAlign: 'center',
          fontSize: '10px',
          color: '#9B8A9E',
          marginTop: '24px',
          paddingTop: '12px',
          borderTop: '1px solid #FDDCE6',
        }}>
          Made with 咪记
        </div>
      </div>
    </>
  );
}

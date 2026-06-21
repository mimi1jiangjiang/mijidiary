'use client';

import { useState } from 'react';
import { jsPDF } from 'jspdf';

interface ExportPdfButtonProps {
  recordId: string;
  date: string;
  photoUrls: string[];
  textContent: string;
  nickname?: string;
}

export function ExportPdfButton({ date, photoUrls, textContent, nickname }: ExportPdfButtonProps) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 20;
      const contentWidth = pageWidth - margin * 2;
      let yPos = margin;

      // 标题：咪记
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(22);
      pdf.setTextColor(248, 164, 184); // #F8A4B8
      pdf.text('MiJi', pageWidth / 2, yPos, { align: 'center' });
      yPos += 8;

      // 日期
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(12);
      pdf.setTextColor(74, 51, 71); // #4A3347
      const dateObj = new Date(date + 'T00:00:00');
      const dateStr = `${dateObj.getFullYear()}.${String(dateObj.getMonth() + 1).padStart(2, '0')}.${String(dateObj.getDate()).padStart(2, '0')}`;
      const subTitle = nickname ? `${nickname}  ·  ${dateStr}` : dateStr;
      pdf.text(subTitle, pageWidth / 2, yPos, { align: 'center' });
      yPos += 4;

      // 分隔线
      pdf.setDrawColor(248, 164, 184);
      pdf.setLineWidth(0.5);
      pdf.line(margin, yPos, pageWidth - margin, yPos);
      yPos += 10;

      // 照片
      for (let i = 0; i < photoUrls.length; i++) {
        const url = photoUrls[i];
        try {
          const imgData = await loadImageAsBase64(url);
          const imgDims = await getImageDimensions(imgData);

          // 计算图片在 PDF 中的尺寸，保持原始比例
          const maxImgWidth = contentWidth;
          const maxImgHeight = 120; // 单张图最大高度120mm
          let imgW = maxImgWidth;
          let imgH = (imgDims.height * imgW) / imgDims.width;

          // 如果高度超出限制，按高度缩放
          if (imgH > maxImgHeight) {
            imgH = maxImgHeight;
            imgW = (imgDims.width * imgH) / imgDims.height;
          }

          // 检查是否需要新页面
          if (yPos + imgH > pageHeight - margin) {
            pdf.addPage();
            yPos = margin;
          }

          // 居中放置
          const xOffset = margin + (contentWidth - imgW) / 2;
          pdf.addImage(imgData, 'JPEG', xOffset, yPos, imgW, imgH);
          yPos += imgH + 6;
        } catch {
          // 图片加载失败，跳过
          console.error(`图片加载失败: ${url}`);
        }
      }

      yPos += 4;

      // 文字内容
      if (textContent) {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(11);
        pdf.setTextColor(74, 51, 71); // #4A3347

        const lines = pdf.splitTextToSize(textContent, contentWidth);
        const lineHeight = 6;

        for (let i = 0; i < lines.length; i++) {
          if (yPos + lineHeight > pageHeight - margin) {
            pdf.addPage();
            yPos = margin;
          }
          pdf.text(lines[i], margin, yPos);
          yPos += lineHeight;
        }
      }

      // 页脚
      yPos += 10;
      if (yPos < pageHeight - margin) {
        pdf.setFontSize(8);
        pdf.setTextColor(155, 138, 158); // #9B8A9E
        pdf.text('Made with MiJi', pageWidth / 2, pageHeight - margin, { align: 'center' });
      }

      const formattedDate = date.replace(/-/g, '');
      pdf.save(`咪记_${formattedDate}.pdf`);
    } catch (error) {
      console.error('导出PDF失败:', error);
    } finally {
      setExporting(false);
    }
  };

  return (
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
  );
}

// 加载图片为 base64（通过后端代理绕过 CORS）
async function loadImageAsBase64(url: string): Promise<string> {
  const proxyUrl = `/api/proxy-image?url=${encodeURIComponent(url)}`;
  const response = await fetch(proxyUrl);
  if (!response.ok) throw new Error(`图片加载失败: ${url}`);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error(`图片读取失败: ${url}`));
    reader.readAsDataURL(blob);
  });
}

// 获取 base64 图片的原始尺寸（等待加载完成）
function getImageDimensions(base64: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error('获取图片尺寸失败'));
    img.src = base64;
  });
}

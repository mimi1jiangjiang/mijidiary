'use client';

import { useState } from 'react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas-pro';

interface ExportPdfButtonProps {
  recordId: string;
  date: string;
}

export function ExportPdfButton({ recordId, date }: ExportPdfButtonProps) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const element = document.getElementById('record-detail-content');
      if (!element) return;

      // 临时移除按钮区域
      const actionsArea = document.getElementById('record-actions');
      const commentsArea = document.getElementById('comments-section');
      const originalActionsDisplay = actionsArea?.style.display;
      const originalCommentsDisplay = commentsArea?.style.display;
      if (actionsArea) actionsArea.style.display = 'none';
      if (commentsArea) commentsArea.style.display = 'none';

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#FFF5F8',
        logging: false,
      });

      // 恢复按钮区域
      if (actionsArea) actionsArea.style.display = originalActionsDisplay || '';
      if (commentsArea) commentsArea.style.display = originalCommentsDisplay || '';

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      const pdf = new jsPDF('p', 'mm', 'a4');
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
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

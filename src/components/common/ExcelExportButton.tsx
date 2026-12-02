import React, { useState } from 'react';
import { Button, message } from 'antd';
import { FileExcelOutlined } from '@ant-design/icons';
import { exportToExcel } from '@/utils/excel.utils';

interface ExcelExportButtonProps {
  data: any[];
  filename: string;
  sheetName?: string;
  columnWidths?: { wch: number }[];
}

export default function ExcelExportButton({
  data,
  filename,
  sheetName = 'Sheet1',
  columnWidths
}: ExcelExportButtonProps) {
  const [exporting, setExporting] = useState(false);

  const handleClick = () => {
    if (!data || data.length === 0) {
      message.warning('Không có dữ liệu để xuất Excel');
      return;
    }

    setExporting(true);
    const hideLoading = message.loading('Đang chuẩn bị file Excel...', 0);

    // Giả lập độ trễ nhẹ để trải nghiệm mượt hơn
    setTimeout(() => {
      const success = exportToExcel(
        data, 
        filename, 
        sheetName, 
        columnWidths
      );

      hideLoading();
      if (success) {
        message.success('Xuất Excel thành công!');
      } else {
        message.error('Có lỗi xảy ra khi xuất Excel');
      }
      setExporting(false);
    }, 500);
  };

  return (
    <Button onClick={handleClick} loading={exporting} icon={<FileExcelOutlined />}>
      Xuất Excel
    </Button>
  );
}

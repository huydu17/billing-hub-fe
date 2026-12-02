import React, { useState } from 'react';
import { Upload, Button, message } from 'antd';
import { ImportOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';

interface ExcelImportButtonProps {
  onImported: (data: any[]) => void;
}

export default function ExcelImportButton({ onImported }: ExcelImportButtonProps) {
  const [loading, setLoading] = useState(false);

  const beforeUpload = (file: File) => {
    const isExcel = file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
                    file.type === 'application/vnd.ms-excel';
    
    if (!isExcel && !file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      message.error('Vui lòng chọn định dạng file Excel (.xlsx hoặc .xls)');
      return false;
    }

    setLoading(true);
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) {
          throw new Error('File Excel không có dữ liệu hoặc không có sheet nào.');
        }
        const worksheet = workbook.Sheets[firstSheetName];
        if (!worksheet) {
          throw new Error('Không thể đọc nội dung sheet.');
        }
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        onImported(jsonData);
        message.success(`Đã đọc thành công ${jsonData.length} dòng dữ liệu!`);
      } catch (error) {
        console.error('Import error:', error);
        message.error('Có lỗi xảy ra khi đọc file Excel. Vui lòng kiểm tra lại định dạng.');
      } finally {
        setLoading(false);
      }
    };

    reader.readAsBinaryString(file);
    return false; // Chặn upload lên server vì mình xử lý tại client
  };

  return (
    <Upload
      name="file"
      showUploadList={false}
      beforeUpload={beforeUpload}
      accept=".xlsx, .xls"
    >
      <Button loading={loading} icon={<ImportOutlined />}>
        Nhập Excel
      </Button>
    </Upload>
  );
}

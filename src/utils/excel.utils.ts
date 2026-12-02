import * as XLSX from 'xlsx';

/**
 * Tiện ích xuất dữ liệu ra file Excel
 * @param data Mảng dữ liệu đã được map tiêu đề tiếng Việt
 * @param filename Tên file mong muốn (không cần đuôi .xlsx)
 * @param sheetName Tên sheet trong file
 * @param columnWidths Mảng định nghĩa độ rộng cột (ví dụ: [{wch: 15}, {wch: 30}])
 */
export const exportToExcel = (
  data: any[], 
  filename: string, 
  sheetName: string = 'Sheet1', 
  columnWidths?: { wch: number }[]
) => {
  try {
    // 1. Tạo Worksheet từ dữ liệu JSON
    const ws = XLSX.utils.json_to_sheet(data);
    
    // 2. Tạo Workbook mới và thêm Worksheet vào
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);

    // 3. Cấu hình độ rộng cột nếu có
    if (columnWidths) {
      ws['!cols'] = columnWidths;
    }

    // 4. Xuất và tải file về máy
    const fullFilename = `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, fullFilename);
    
    return true;
  } catch (error) {
    console.error('Export Excel Error:', error);
    return false;
  }
};

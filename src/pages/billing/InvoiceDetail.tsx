import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  Breadcrumb, 
  Button, 
  Descriptions, 
  Modal, 
  Form, 
  Input, 
  message,
  Spin,
  Tag
} from 'antd';
import { 
  ArrowLeftOutlined, 
  PrinterOutlined, 
  DownloadOutlined, 
  CheckCircleOutlined
} from '@ant-design/icons';
import { InvoiceStatus, PaymentMethod, PaymentStatus } from '@/constants/status.constants';
import invoiceService from '@/services/api/invoice.service';
import paymentService from '@/services/api/payment.service';
import settingService, { type SystemSettingsData } from '@/services/api/setting.service';
import type { IInvoice } from '@/types/invoice.types';

export default function InvoiceDetailView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState<IInvoice | null>(null);
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [companySettings, setCompanySettings] = useState<SystemSettingsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.BANK_TRANSFER);
  const [referenceCode, setReferenceCode] = useState<string>('');
  const [paymentNotes, setPaymentNotes] = useState<string>('');

  // --- FETCH INVOICE BY ID ---
  const fetchInvoice = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [data, invPayments] = await Promise.all([
        invoiceService.getInvoiceById(id),
        paymentService.getPaymentsByInvoice(id).catch(() => [])
      ]);
      setInvoice(data);
      const confirmedTotal = invPayments
        .filter(p => p.status === PaymentStatus.CONFIRMED)
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      setPaidAmount(confirmedTotal);
    } catch (err: any) {
      message.error(err.message || 'Không thể tải chi tiết hóa đơn');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchInvoice();
    settingService.getSettings()
      .then(setCompanySettings)
      .catch(() => {
        // Fallback default info handled in render
      });
  }, [fetchInvoice]);

  // --- HELPERS ---
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value || 0);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yyyy = d.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    } catch {
      return dateStr;
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleIssue = async () => {
    if (!invoice?.id) return;
    try {
      await invoiceService.issueInvoice(invoice.id);
      message.success('Đã phát hành hóa đơn thành công!');
      fetchInvoice();
    } catch (err: any) {
      message.error(err.message || 'Phát hành hóa đơn thất bại');
    }
  };

  const handleExportPDF = async () => {
    if (!invoice?.id) {
      message.error('Không tìm thấy thông tin hóa đơn để xuất PDF!');
      return;
    }

    const hideLoading = message.loading('Đang tải tệp PDF hóa đơn từ máy chủ...', 0);
    try {
      await invoiceService.downloadInvoicePdf(invoice.id, invoice.invoiceNumber);
      hideLoading();
      message.success(`Đã tải xuống Hoa_don_${invoice.invoiceNumber}.pdf!`);
    } catch (err: any) {
      hideLoading();
      console.error('PDF Download Error:', err);
      message.error(err.message || 'Có lỗi xảy ra khi tải tệp PDF hóa đơn');
    }
  };

  const getStatusColor = (status: InvoiceStatus) => {
    switch (status) {
      case InvoiceStatus.PAID: return 'green';
      case InvoiceStatus.ISSUED: return 'blue';
      case InvoiceStatus.OVERDUE: return 'red';
      case InvoiceStatus.DRAFT: return 'orange';
      case InvoiceStatus.CANCELLED: return 'default';
      default: return 'default';
    }
  };

  const getStatusLabel = (status: InvoiceStatus) => {
    switch (status) {
      case InvoiceStatus.PAID: return 'Đã thanh toán';
      case InvoiceStatus.ISSUED: return 'Đã phát hành';
      case InvoiceStatus.OVERDUE: return 'Quá hạn';
      case InvoiceStatus.DRAFT: return 'Bản nháp (Chưa phát hành)';
      case InvoiceStatus.CANCELLED: return 'Đã hủy';
      default: return status;
    }
  };

  if (loading || !invoice) {
    return (
      <div className="page-container" style={{ textAlign: 'center', padding: '80px 0' }}>
        <Spin size="large" tip="Đang tải dữ liệu hóa đơn..." />
      </div>
    );
  }

  return (
    <div className="invoice-detail-container" style={{ minHeight: '100%', paddingBottom: 40 }}>
      {/* Breadcrumb */}
      <div className="breadcrumb-print-hide">
        <Breadcrumb className="page-breadcrumb">
          <Breadcrumb.Item>Trang chủ</Breadcrumb.Item>
          <Breadcrumb.Item>Tài chính & cước</Breadcrumb.Item>
          <Breadcrumb.Item><Link to="/billing/invoices">Danh sách hóa đơn</Link></Breadcrumb.Item>
          <Breadcrumb.Item>Hóa đơn #{invoice.invoiceNumber}</Breadcrumb.Item>
        </Breadcrumb>
      </div>

      {/* Action Bar */}
      <div className="action-bar breadcrumb-print-hide" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
        <Button onClick={() => navigate(-1)} icon={<ArrowLeftOutlined />}>
          Quay lại
        </Button>
        
        <div className="action-buttons-right" style={{ display: 'flex', gap: 12 }}>
          {invoice.status === InvoiceStatus.DRAFT && (
            <Button 
              type="primary" 
              onClick={handleIssue}
              icon={<CheckCircleOutlined />}
              style={{ backgroundColor: '#1890ff' }}
            >
              Phát hành hóa đơn
            </Button>
          )}

          {(invoice.status === InvoiceStatus.ISSUED || invoice.status === InvoiceStatus.OVERDUE) && (
            <Button 
              type="primary" 
              onClick={() => {
                const remaining = Math.max(0, invoice.totalAmount - paidAmount);
                setPaymentAmount(remaining);
                setIsPaymentModalOpen(true);
              }}
              icon={<CheckCircleOutlined />}
              style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
            >
              Xác nhận thanh toán
            </Button>
          )}

          <Button onClick={handlePrint} icon={<PrinterOutlined />}>
            In hóa đơn
          </Button>
          <Button onClick={handleExportPDF} icon={<DownloadOutlined />}>
            Xuất PDF
          </Button>
        </div>
      </div>

      {/* A4 Invoice Paper */}
      <div 
        className={`invoice-paper ${invoice.status === InvoiceStatus.PAID ? 'is-paid' : ''}`}
        style={{
          background: 'white',
          width: '100%',
          maxWidth: 900,
          margin: '0 auto',
          padding: '16mm',
          boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
          borderRadius: 8,
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Watermark theo trạng thái */}
        {invoice.status === InvoiceStatus.PAID && (
          <div 
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%) rotate(-30deg)',
              fontSize: 70,
              fontWeight: 900,
              opacity: 0.08,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              zIndex: 0,
              color: '#52c41a'
            }}
          >
            ĐÃ THANH TOÁN
          </div>
        )}
        {invoice.status === InvoiceStatus.OVERDUE && (
          <div 
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%) rotate(-30deg)',
              fontSize: 70,
              fontWeight: 900,
              opacity: 0.08,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              zIndex: 0,
              color: '#f5222d'
            }}
          >
            QUÁ HẠN
          </div>
        )}
        {invoice.status === InvoiceStatus.DRAFT && (
          <div
            style={{
              position: 'absolute',
              top: '48%',
              left: '50%',
              transform: 'translate(-50%, -50%) rotate(-28deg)',
              fontSize: 64,
              fontWeight: 900,
              opacity: 0.15,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              zIndex: 0,
              color: '#fa8c16',
              border: '6px solid #fa8c16',
              padding: '8px 28px',
              borderRadius: 12,
              letterSpacing: 4
            }}
          >
            BẢN NHÁP
          </div>
        )}
        {invoice.status === InvoiceStatus.CANCELLED && (
          <div
            style={{
              position: 'absolute',
              top: '48%',
              left: '50%',
              transform: 'translate(-50%, -50%) rotate(-28deg)',
              fontSize: 64,
              fontWeight: 900,
              opacity: 0.15,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              zIndex: 0,
              color: '#f5222d',
              border: '6px solid #f5222d',
              padding: '8px 28px',
              borderRadius: 12,
              letterSpacing: 4
            }}
          >
            ĐÃ HỦY
          </div>
        )}

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
          <div className="invoice-header-left">
            {companySettings?.logoUrl ? (
              <img
                src={companySettings.logoUrl}
                alt="Company Logo"
                style={{ maxHeight: 48, maxWidth: 180, objectFit: 'contain', marginBottom: 8, display: 'block' }}
              />
            ) : (
              <h2 style={{ color: '#1890ff', fontWeight: 800, marginBottom: 8, letterSpacing: 1 }}>BILLING HUB</h2>
            )}
            <div style={{ fontSize: 13, lineHeight: 1.6, color: '#595959' }}>
              <strong>{companySettings?.companyName || 'TỔNG CÔNG TY DỊCH VỤ VIỄN THÔNG & ĐIỆN TOÁN'}</strong><br />
              {companySettings?.address || 'Tòa nhà Công nghệ số, Quận Cầu Giấy, Hà Nội'}<br />
              Hotline hỗ trợ: {companySettings?.phone || '1800 1260'}<br />
              Mã số thuế: {companySettings?.taxCode || '0101234567'}
            </div>
          </div>
          <div className="invoice-header-right" style={{ textAlign: 'right' }}>
            <h1 style={{ fontSize: 21, fontWeight: 700, color: invoice.status === InvoiceStatus.DRAFT ? '#d46b08' : '#262626', marginBottom: 10 }}>
              {invoice.status === InvoiceStatus.DRAFT ? 'HÓA ĐƠN NHÁP (CHƯA PHÁT HÀNH)' : 'HÓA ĐƠN CƯỚC PHÍ DỊCH VỤ'}
            </h1>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
              <div>
                <span style={{ color: '#8c8c8c' }}>Số hóa đơn: </span>
                <strong style={{ color: '#1890ff', fontSize: 15 }}>{invoice.invoiceNumber}</strong>
              </div>
              <div>
                <span style={{ color: '#8c8c8c' }}>Trạng thái: </span>
                <Tag color={getStatusColor(invoice.status)} style={{ margin: 0 }}>{getStatusLabel(invoice.status)}</Tag>
              </div>
              <div>
                <span style={{ color: '#8c8c8c' }}>Kỳ cước: </span>
                <strong style={{ color: '#262626' }}>{invoice.billingPeriod}</strong>
              </div>
              <div>
                <span style={{ color: '#8c8c8c' }}>{invoice.status === InvoiceStatus.DRAFT ? 'Ngày lập dự kiến: ' : 'Ngày phát hành: '}</span>
                <strong style={{ color: '#262626' }}>{formatDate(invoice.issueDate)}</strong>
              </div>
              <div>
                <span style={{ color: '#8c8c8c' }}>Hạn thanh toán: </span>
                <strong style={{ color: invoice.status === InvoiceStatus.OVERDUE ? '#f5222d' : '#262626' }}>
                  {formatDate(invoice.dueDate)}
                </strong>
              </div>
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid #e8e8e8', margin: '20px 0' }}></div>

        {/* Thông tin Khách hàng */}
        <div style={{ marginBottom: 24, position: 'relative', zIndex: 1 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 10, color: '#1890ff', textTransform: 'uppercase' }}>
            Thông tin Khách hàng Doanh nghiệp
          </h3>
          <Descriptions column={2} bordered size="small">
            <Descriptions.Item label="Tên khách hàng" span={2}>
              <strong>{invoice.customerName}</strong>
            </Descriptions.Item>
            <Descriptions.Item label="Email liên hệ">
              {invoice.customerEmail || 'Chưa cập nhật'}
            </Descriptions.Item>
            <Descriptions.Item label="Số điện thoại">
              {invoice.customerPhone || 'Chưa cập nhật'}
            </Descriptions.Item>
            <Descriptions.Item label="Địa chỉ" span={2}>
              {invoice.customerAddress || 'Chưa cập nhật'}
            </Descriptions.Item>
          </Descriptions>
        </div>

        {/* Bảng danh sách cước / dịch vụ */}
        <div style={{ marginBottom: 24, position: 'relative', zIndex: 1 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f0f5ff' }}>
                <th style={{ padding: '10px 8px', textAlign: 'center', borderBottom: '2px solid #1890ff', width: '6%' }}>STT</th>
                <th style={{ padding: '10px 8px', textAlign: 'left', borderBottom: '2px solid #1890ff', width: '38%' }}>Tên dịch vụ</th>
                <th style={{ padding: '10px 8px', textAlign: 'center', borderBottom: '2px solid #1890ff', width: '9%' }}>SL</th>
                <th style={{ padding: '10px 8px', textAlign: 'right', borderBottom: '2px solid #1890ff', width: '18%' }}>Đơn giá (VNĐ)</th>
                <th style={{ padding: '10px 8px', textAlign: 'center', borderBottom: '2px solid #1890ff', width: '10%' }}>VAT (%)</th>
                <th style={{ padding: '10px 8px', textAlign: 'right', borderBottom: '2px solid #1890ff', width: '19%' }}>Tiền hàng (VNĐ)</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items && invoice.items.length > 0 ? (
                invoice.items.map((item, index) => (
                  <tr key={item.id || index}>
                    <td style={{ padding: '10px 8px', borderBottom: '1px solid #f0f0f0', textAlign: 'center', color: '#595959' }}>{index + 1}</td>
                    <td style={{ padding: '10px 8px', borderBottom: '1px solid #f0f0f0', color: '#262626' }}>
                      <strong>{item.serviceName || item.description}</strong>
                      {item.serviceDescription && (
                        <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>{item.serviceDescription}</div>
                      )}
                    </td>
                    <td style={{ padding: '10px 8px', borderBottom: '1px solid #f0f0f0', textAlign: 'center' }}>{item.quantity}</td>
                    <td style={{ padding: '10px 8px', borderBottom: '1px solid #f0f0f0', textAlign: 'right' }}>{formatCurrency(item.unitPrice)}</td>
                    <td style={{ padding: '10px 8px', borderBottom: '1px solid #f0f0f0', textAlign: 'center' }}>
                      <Tag color="blue" style={{ margin: 0 }}>{item.taxRate ?? invoice.taxRate ?? 10}%</Tag>
                    </td>
                    <td style={{ padding: '10px 8px', borderBottom: '1px solid #f0f0f0', textAlign: 'right', fontWeight: 600 }}>{formatCurrency(item.amount)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} style={{ padding: 20, textAlign: 'center', color: '#8c8c8c' }}>Không có dòng chi tiết</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Tổng kết tiền */}
        <div style={{ width: 360, marginLeft: 'auto', marginBottom: 32, position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', color: '#595959', fontSize: 13 }}>
            <span>Cộng tiền hàng (chưa VAT):</span>
            <span>{formatCurrency(invoice.subtotal)}</span>
          </div>
          {invoice.discount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', color: '#52c41a', fontSize: 13 }}>
              <span>Chiết khấu giảm trừ:</span>
              <span>-{formatCurrency(invoice.discount)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', color: '#595959', fontSize: 13 }}>
            <span>Tổng tiền thuế VAT:</span>
            <span>{formatCurrency(invoice.taxAmount)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #262626', marginTop: 8, paddingTop: 10 }}>
            <span style={{ fontWeight: 700, fontSize: 15, color: '#262626' }}>Tổng thanh toán:</span>
            <strong style={{ fontSize: 18, color: '#f5222d' }}>{formatCurrency(invoice.totalAmount)}</strong>
          </div>
          {paidAmount > 0 && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', color: '#52c41a', fontSize: 13 }}>
                <span>Đã thanh toán:</span>
                <strong>-{formatCurrency(paidAmount)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', color: '#262626', fontSize: 14 }}>
                <span style={{ fontWeight: 600 }}>Còn lại phải thu:</span>
                <strong style={{ color: '#fa541c' }}>{formatCurrency(Math.max(0, invoice.totalAmount - paidAmount))}</strong>
              </div>
            </>
          )}
        </div>

        {/* Footer / Ghi chú */}
        <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 16, fontSize: 13, color: '#595959', position: 'relative', zIndex: 1 }}>
          {invoice.notes && (
            <p style={{ marginBottom: 4, color: '#262626' }}><strong>Ghi chú:</strong> {invoice.notes}</p>
          )}
          <p style={{ marginBottom: 4 }}>
            Vui lòng hoàn tất thanh toán trước ngày <strong style={{ color: '#262626' }}>{formatDate(invoice.dueDate)}</strong> để đảm bảo dịch vụ không bị gián đoạn.
          </p>
          <p style={{ margin: 0 }}>
            Thông tin thụ hưởng: <strong style={{ color: '#262626' }}>{companySettings?.bankInfo || (companySettings?.bankAccount ? `${companySettings.bankAccount} - ${companySettings.bankName}` : '0123456789 - Ngân hàng TMCP Ngoại Thương Việt Nam (Vietcombank)')}</strong>
          </p>
        </div>
      </div>

      {/* Quick Payment Modal */}
      <Modal
        open={isPaymentModalOpen}
        title={`Ghi nhận thanh toán cho hóa đơn #${invoice.invoiceNumber}`}
        onCancel={() => setIsPaymentModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setIsPaymentModalOpen(false)}>Hủy</Button>,
          <Button 
            key="ok" 
            type="primary" 
            loading={paymentSubmitting}
            onClick={async () => {
              if (!invoice?.id || paymentAmount <= 0) {
                message.error('Số tiền thanh toán không hợp lệ');
                return;
              }
              setPaymentSubmitting(true);
              try {
                await paymentService.createPayment({
                  invoiceId: Number(invoice.id),
                  amount: paymentAmount,
                  method: paymentMethod,
                  referenceCode: referenceCode.trim() || undefined,
                  notes: paymentNotes.trim() || undefined
                });
                message.success('Ghi nhận thanh toán thành công! Hóa đơn đã được tự động gạch nợ.');
                setIsPaymentModalOpen(false);
                fetchInvoice();
              } catch (err: any) {
                message.error(err.response?.data?.message || err.message || 'Thanh toán thất bại');
              } finally {
                setPaymentSubmitting(false);
              }
            }}
            style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
          >
            Xác nhận thanh toán
          </Button>
        ]}
      >
        <div style={{ marginBottom: 16 }}>
          <p style={{ margin: '0 0 6px 0' }}>Khách hàng: <strong>{invoice.customerName}</strong></p>
          <p style={{ margin: '0 0 4px 0' }}>Tổng hóa đơn: <strong>{formatCurrency(invoice.totalAmount)}</strong></p>
          {paidAmount > 0 && (
            <p style={{ margin: '0 0 4px 0', color: '#52c41a' }}>
              Đã thanh toán trước đó: <strong>{formatCurrency(paidAmount)}</strong>
            </p>
          )}
          <p style={{ margin: 0 }}>
            Số tiền còn nợ:{' '}
            <strong style={{ color: '#f5222d', fontSize: 16 }}>
              {formatCurrency(Math.max(0, invoice.totalAmount - paidAmount))}
            </strong>
          </p>
        </div>

        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 500 }}>Số tiền thanh toán (VNĐ):</label>
          <Input 
            type="number"
            value={paymentAmount}
            onChange={(e) => setPaymentAmount(Number(e.target.value) || 0)}
          />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 500 }}>Phương thức thanh toán:</label>
          <select 
            value={paymentMethod} 
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            style={{ width: '100%', padding: '6px 11px', borderRadius: 6, border: '1px solid #d9d9d9' }}
          >
            <option value="BANK_TRANSFER">Chuyển khoản ngân hàng</option>
            <option value="CASH">Tiền mặt</option>
            <option value="CARD">Thẻ ngân hàng / Visa</option>
          </select>
        </div>

        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 500 }}>Mã giao dịch / Số UNC:</label>
          <Input 
            value={referenceCode}
            onChange={(e) => setReferenceCode(e.target.value)}
            placeholder="Ví dụ: VCB-98213891..."
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 500 }}>Ghi chú:</label>
          <Input.TextArea 
            rows={2}
            value={paymentNotes}
            onChange={(e) => setPaymentNotes(e.target.value)}
            placeholder="Ghi chú đối soát..."
          />
        </div>
      </Modal>
    </div>
  );
}

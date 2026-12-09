import { Dialog } from '@mui/material';
import { MessageSquareHeart, User, Stethoscope, Clock, MapPin, FileText, Sparkles, X } from 'lucide-react';
import type { ConsultationItem } from '@/services/consultation-ab';

interface ConsultationDetailModalProps {
  open: boolean;
  onClose: () => void;
  consultation: ConsultationItem | null;
}

export function ConsultationDetailModal({ open, onClose, consultation }: ConsultationDetailModalProps) {
  if (!consultation) return null;

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return 'Chưa xác định';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Không hợp lệ';

      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();

      return `${hours}:${minutes} - ${day}/${month}/${year}`;
    } catch {
      return 'Không hợp lệ';
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 20px 40px -12px rgba(15, 23, 42, 0.18)',
          overflow: 'hidden',
        },
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 flex-shrink-0">
            <MessageSquareHeart className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Chi tiết lịch tư vấn</h3>
            <p className="text-xs text-slate-500">Thông tin khách hàng, nha sĩ phụ trách và lịch hẹn tư vấn</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-100">
            {consultation.status || 'TƯ VẤN'}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="px-6 py-5 space-y-4 overflow-y-auto bg-white">
        {/* Customer */}
        <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-100">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            <User className="w-3.5 h-3.5 text-purple-500" />
            Thông tin khách hàng
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <div className="text-xs text-slate-400">Tên khách hàng</div>
              <div className="text-sm font-semibold text-slate-900 mt-0.5">
                {consultation.customerName || consultation.customer?.fullName || 'Chưa có thông tin'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Số điện thoại</div>
              <div className="text-sm text-slate-800 mt-0.5 tabular-nums">
                {consultation.customerPhone || consultation.customer?.phone || 'Chưa có'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Email</div>
              <div className="text-sm text-slate-800 mt-0.5 truncate">
                {consultation.customerEmail || consultation.customer?.email || 'Chưa có'}
              </div>
            </div>
          </div>
        </div>

        {/* Staff & Time */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-100">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              <Stethoscope className="w-3.5 h-3.5 text-blue-500" />
              Đội ngũ y tế
            </div>
            <div className="space-y-2">
              <div>
                <div className="text-xs text-slate-400">Nha sĩ</div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">
                  {consultation.dentist?.fullName || consultation.dentist?.name || 'Chưa phân công'}
                </div>
                {consultation.dentist?.specialization && (
                  <span className="inline-flex mt-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-100">
                    {consultation.dentist.specialization}
                  </span>
                )}
              </div>
              {consultation.assistantId && (
                <div>
                  <div className="text-xs text-slate-400">Trợ lý</div>
                  <div className="text-sm text-slate-800 mt-0.5">
                    {consultation.assistant?.fullName || consultation.assistant?.name || 'Không có'}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-100">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              <Clock className="w-3.5 h-3.5 text-teal-500" />
              Thời gian
            </div>
            <div className="space-y-2">
              <div>
                <div className="text-xs text-slate-400">Thời gian hẹn</div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5 tabular-nums">
                  {formatDateTime(consultation.scheduledTime)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Thời lượng dự kiến</div>
                <div className="text-sm text-slate-800 mt-0.5 tabular-nums">
                  {consultation.durationMinutes ? `${consultation.durationMinutes} phút` : 'Chưa xác định'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Service & Branch */}
        {(consultation.serviceId || consultation.branchId) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {consultation.serviceId && (
              <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-100">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                  Dịch vụ tư vấn
                </div>
                <div className="text-sm font-semibold text-slate-900">
                  {consultation.service?.name || 'Chưa xác định'}
                </div>
                {consultation.service?.price && (
                  <div className="text-sm font-bold text-blue-600 mt-1 tabular-nums">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(consultation.service.price)}
                  </div>
                )}
              </div>
            )}

            {consultation.branchId && (
              <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-100">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  Chi nhánh
                </div>
                <div className="text-sm font-semibold text-slate-900">
                  {consultation.branch?.name || 'Chưa xác định'}
                </div>
                {consultation.branch?.address && (
                  <div className="text-xs text-slate-500 mt-0.5">{consultation.branch.address}</div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Notes */}
        {consultation.notes && (
          <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-100">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-700/80 mb-1.5">
              <FileText className="w-3.5 h-3.5 text-amber-600" />
              Ghi chú
            </div>
            <p className="text-sm text-slate-800 whitespace-pre-wrap">{consultation.notes}</p>
          </div>
        )}

        {/* System Info */}
        <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-400">
          <span>Ngày tạo: {consultation.createdAt ? new Date(consultation.createdAt).toLocaleString('vi-VN') : '-'}</span>
          <span>Cập nhật: {consultation.updatedAt ? new Date(consultation.updatedAt).toLocaleString('vi-VN') : '-'}</span>
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-end px-6 py-3.5 border-t border-slate-100 bg-slate-50/60">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white transition-colors shadow-sm"
        >
          Đóng
        </button>
      </div>
    </Dialog>
  );
}

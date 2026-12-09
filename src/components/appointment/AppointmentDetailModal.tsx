import { useEffect, useState } from 'react';
import { CalendarCheck, User, Stethoscope, Clock, MapPin, FileText, X } from 'lucide-react';
import { Appointment, statusColors } from '@/data/data';
import type { AppointmentItem } from '@/services/appointments';

interface AppointmentDetailModalProps {
  open: boolean;
  onClose: () => void;
  // Accept either the app's internal Appointment shape or the richer AppointmentItem from the API
  appointment: Appointment | AppointmentItem | null;
  onSave?: (appointment: Appointment) => void; // optional - when provided the modal can save
  fullScreen?: boolean;
}

// Normalized view model used by the modal for rendering
interface ViewAppointment {
  id: number;
  customerName: string;
  customerEmail?: string;
  label?: string;
  service?: string;
  startTime?: string; // human-friendly
  endTime?: string; // human-friendly
  scheduledTimeRaw?: string; // ISO
  estimatedMinutes?: number | null;
  dentistName?: string;
  assistantName?: string;
  branchName?: string;
  notes?: string | null;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export function AppointmentDetailModal({ open, onClose, appointment, fullScreen }: AppointmentDetailModalProps) {
  // Local state holds the appointment snapshot (read-only)
  const [view, setView] = useState<ViewAppointment | null>(null);

  useEffect(() => {
    if (!appointment) {
      setView(null);
      return;
    }

    // If it's already the compact Appointment shape, use directly
    const isDataAppointment = (v: unknown): v is Appointment => {
      return !!v && typeof v === 'object' && 'startTime' in (v as Record<string, unknown>) && 'endTime' in (v as Record<string, unknown>) && 'doctorId' in (v as Record<string, unknown>);
    };

    if (isDataAppointment(appointment)) {
      const appt = appointment as Appointment;
      setView({
        id: appt.id,
        customerName: appt.customerName,
        service: appt.service,
        startTime: appt.startTime,
        endTime: appt.endTime,
        status: (appt as unknown as Record<string, unknown>).status as string | undefined,
      });
      return;
    }

    // it's likely an AppointmentItem from the API — normalize fields
    const it = appointment as AppointmentItem;
    const scheduled = it.scheduledTime ? new Date(it.scheduledTime) : null;
    const est = (typeof it.estimatedMinutes === 'number' && it.estimatedMinutes > 0) ? it.estimatedMinutes : (typeof it.estimatedMinutes === 'number' ? it.estimatedMinutes : (typeof it.serviceDuration === 'number' ? it.serviceDuration : null));
    const end = scheduled && est ? new Date(scheduled.getTime() + (est || 0) * 60000) : null;

    setView({
      id: it.id,
      label: it.label,
      customerName: it.customerName ?? it.customerUsername ?? '',
      customerEmail: it.customerEmail ?? undefined,
      service: it.serviceName ?? undefined,
      startTime: scheduled ? scheduled.toLocaleString() : undefined,
      endTime: end ? end.toLocaleString() : undefined,
      scheduledTimeRaw: it.scheduledTime,
      estimatedMinutes: typeof it.estimatedMinutes === 'number' ? it.estimatedMinutes : typeof it.serviceDuration === 'number' ? it.serviceDuration : null,
      dentistName: it.dentistName,
      assistantName: it.assistantName,
      branchName: it.branchName,
      notes: it.notes ?? null,
      status: it.status ?? undefined,
      createdAt: it.createdAt,
      updatedAt: it.updatedAt,
    });
  }, [appointment]);

  if (!open || !view) return null;

  const status = (view.status || 'confirmed').toString() as keyof typeof statusColors;
  const colors = statusColors[status] || statusColors.confirmed;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} />

      <div className={fullScreen
        ? "relative bg-white w-full h-full flex flex-col overflow-hidden"
        : "relative bg-white rounded-2xl shadow-2xl border border-slate-200/80 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
      }>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-semibold text-slate-900">Chi tiết lịch hẹn</h3>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-medium tabular-nums">#{view.id}</span>
              </div>
              <p className="text-xs text-slate-500">Thông tin chi tiết ca khám & điều trị</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold"
              style={{ backgroundColor: colors.light, color: colors.text, border: `1px solid ${colors.main}40` }}
            >
              {view.status || 'CONFIRMED'}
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
        <div className="px-6 py-5 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-start gap-3">
              <User className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Khách hàng</div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5 truncate">{view.customerName || 'Khách hàng'}</div>
                {view.customerEmail && <div className="text-xs text-slate-500 truncate mt-0.5">{view.customerEmail}</div>}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-start gap-3">
              <Stethoscope className="w-4 h-4 text-teal-500 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Dịch vụ</div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">{view.service || '-'}</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-start gap-3">
              <Clock className="w-4 h-4 text-indigo-500 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Thời gian</div>
                <div className="text-sm font-medium text-slate-900 mt-0.5 tabular-nums">
                  {view.startTime ?? '-'}{view.endTime ? ` — ${view.endTime}` : ''}
                </div>
                {view.estimatedMinutes ? (
                  <div className="text-xs text-slate-500 mt-0.5">Thời lượng: {view.estimatedMinutes} phút</div>
                ) : null}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-start gap-3">
              <User className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Bác sĩ / Phụ tá</div>
                <div className="text-sm font-medium text-slate-900 mt-0.5">
                  {view.dentistName ?? '-'}{view.assistantName ? ` / ${view.assistantName}` : ''}
                </div>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-start gap-3">
            <MapPin className="w-4 h-4 text-rose-500 mt-0.5 flex-shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Chi nhánh</div>
              <div className="text-sm font-medium text-slate-900 mt-0.5">{view.branchName ?? 'Chi nhánh mặc định'}</div>
            </div>
          </div>

          {view.notes ? (
            <div className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-100 flex items-start gap-3">
              <FileText className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-medium uppercase tracking-wider text-amber-700/80">Ghi chú</div>
                <div className="text-sm text-slate-800 mt-0.5 whitespace-pre-wrap">{view.notes}</div>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-400">
            <span>Tạo lúc: {view.createdAt ? new Date(view.createdAt).toLocaleString('vi-VN') : '-'}</span>
            <span>Cập nhật: {view.updatedAt ? new Date(view.updatedAt).toLocaleString('vi-VN') : '-'}</span>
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
      </div>
    </div>
  );
}
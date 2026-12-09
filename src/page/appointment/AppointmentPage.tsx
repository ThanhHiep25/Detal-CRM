import { useState, useEffect } from "react";
import { AppointmentForm } from "../../components/appointment/AppointmentForm";
import { CalendarView } from "../../components/appointment/CalendarView";
import { Stack } from "@mui/material";
import { CalendarPlus } from "lucide-react";
import { ScheduleTimeline } from "@/components/appointment/ScheduleTimeline";
import { DentistAPI, type Dentist } from '../../services/dentist';

export function AppointmentPage() {
  const [date, setDate] = useState<Date | null>(new Date());
  // lift dentist selection so the timeline (page-level) can read it
  const [dentistId, setDentistId] = useState<number | ''>('');
  const [dentists, setDentists] = useState<Dentist[]>([]);

  useEffect(() => {
    let mounted = true;
    DentistAPI.getDentists()
      .then(res => {
        if (!mounted) return;
        if (res && res.success && Array.isArray(res.data)) setDentists(res.data);
        else setDentists([]);
      })
      .catch(() => { if (mounted) setDentists([]); });
    return () => { mounted = false; };
  }, []);

  return (
    <div className="w-full space-y-5">
      {/* Header Section */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
            <CalendarPlus className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Đặt lịch hẹn tư vấn / điều trị</h1>
            <p className="text-slate-500 text-sm mt-0.5">Chọn ngày, nha sĩ và khung giờ trống để khởi tạo lịch hẹn</p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm">
        <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2.5}>
          {/* Cột trái */}
          <CalendarView date={date} setDate={setDate} />

          {/* Cột phải */}
          <Stack direction="column" spacing={2} sx={{ flex: 1, minWidth: 0 }}>
            <AppointmentForm dentistId={dentistId} setDentistId={setDentistId} pageDate={date} setPageDate={setDate} />
            {/* Show timeline for selected day (ScheduleTimeline used on the page level for both tabs) */}
            <ScheduleTimeline
              dentistId={typeof dentistId === 'number' ? dentistId : undefined}
              // format date using local date parts to avoid UTC offset shifting the day
              date={date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}` : undefined}
              dentistName={dentists.find(d => d.id === dentistId)?.name}
            />
          </Stack>
        </Stack>
      </div>
    </div>
  );
}
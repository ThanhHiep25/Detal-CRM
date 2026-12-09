import { Card, CardContent, Typography, Box } from "@mui/material";
import { StaticDatePicker } from "@mui/x-date-pickers";
import { blue } from "@mui/material/colors";
import { useEffect, useState } from "react";
import { AppointmentAPI } from "@/services/appointments";

interface CalendarViewProps {
  date: Date | null;
  setDate: (date: Date | null) => void;
}

function LiveClock() {
  const [now, setNow] = useState<Date>(new Date());
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const ampm = now.getHours() >= 12 ? 'PM' : 'AM';

  return (
    <Typography variant="body2" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
      Nha khoa • {hh}:{mm}:{ss} {ampm}
    </Typography>
  );
}

export function CalendarView({ date, setDate }: CalendarViewProps) {
  const [counts, setCounts] = useState({ morning: 0, afternoon: 0 });

  useEffect(() => {
    let mounted = true;
    const targetYmd = date
      ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      : '';

    AppointmentAPI.getAll()
      .then((res) => {
        if (!mounted) return;
        const list = res && Array.isArray(res.data) ? res.data : [];
        let morning = 0;
        let afternoon = 0;
        list.forEach((a) => {
          const st = String(a.scheduledTime || '');
          if (targetYmd && !st.startsWith(targetYmd)) return;
          const timePart = st.split('T')[1] || '';
          const hour = parseInt(timePart.slice(0, 2), 10);
          if (!Number.isNaN(hour)) {
            if (hour < 12) morning += 1;
            else afternoon += 1;
          }
        });
        setCounts({ morning, afternoon });
      })
      .catch(() => {
        if (mounted) setCounts({ morning: 0, afternoon: 0 });
      });

    return () => { mounted = false; };
  }, [date]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: { xs: '100%', lg: 320 }, flexShrink: 0 }}>
      <Card elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden' }}>
        <StaticDatePicker
          displayStaticWrapperAs="desktop"
          value={date}
          onChange={(newDate) => setDate(newDate as Date | null)}
          sx={{
            '.MuiPickersLayout-toolbar, .MuiDialogActions-root': { display: 'none' },
            '.MuiPickersDay-root.Mui-selected': {
              backgroundColor: blue[600],
              color: 'white',
              borderRadius: '50%',
              '&:hover': { backgroundColor: blue[700] },
              '&:focus': { backgroundColor: blue[600] }
            },
          }}
        />
      </Card>
      <Card elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: '16px' }}>
        <CardContent>
          <Typography variant="body1" fontWeight={600} color="text.primary">
            Tổng lịch {date?.toLocaleDateString('vi-VN')}
          </Typography>
          <LiveClock />
          <Box sx={{ display: 'flex', justifyContent: 'space-around', mt: 2, pt: 1.5, borderTop: '1px solid #f1f5f9', textAlign: 'center' }}>
            <Box>
              <Typography variant="h4" color="primary" fontWeight="bold" sx={{ fontVariantNumeric: 'tabular-nums' }}>{counts.morning}</Typography>
              <Typography variant="body2" color="text.secondary">Buổi sáng</Typography>
            </Box>
            <Box>
              <Typography variant="h4" color="secondary" fontWeight="bold" sx={{ fontVariantNumeric: 'tabular-nums' }}>{counts.afternoon}</Typography>
              <Typography variant="body2" color="text.secondary">Buổi chiều</Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

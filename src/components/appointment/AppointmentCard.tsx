import { statusColors } from '@/data/data';
import { Box, Typography, Button } from '@mui/material';


interface AppointmentCardProps {
  appointment: {
    id?: number | string;
    customerName: string;
    service: string;
    startTime: string;
    endTime: string;
    status: keyof typeof statusColors;
  };
  top: number;
  height: number;
  customColor?: { main: string; light: string; text: string }; // Allow custom color override
  leftPercent?: number;
  widthPercent?: number;
  showTreatment?: boolean;
}

export function AppointmentCard({ appointment, top, height, customColor, leftPercent, widthPercent, showTreatment }: AppointmentCardProps) {
  const defaultColor = statusColors[appointment.status] || statusColors.confirmed;
  const color = customColor || defaultColor;
  const statusStr = String(appointment.status || '').toLowerCase();
  const treatmentDisabled = statusStr.includes('complete');

  return (
    <Box
      sx={{
        position: 'absolute',
        top: `${top}px`,
        height: `${height}px`,
        minHeight: '76px',
        backgroundColor: color.light,
        borderLeft: `4px solid ${color.main}`,
        borderRadius: '10px',
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.06)',
        p: 1.25,
        overflow: 'hidden',
        cursor: 'pointer',
        transition: 'all 0.15s ease',
        '&:hover': {
          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.10)',
          transform: 'translateY(-1px)',
        },
        // conditional horizontal positioning: use percentage-based layout when provided
        ...(leftPercent !== undefined && widthPercent !== undefined
          ? { left: `${leftPercent}%`, width: `${widthPercent}%` }
          : { left: '4px', right: '4px' })
      }}
    >
      {showTreatment && (
        <Button size="small"
          variant="outlined"
          disabled={treatmentDisabled}
          title={treatmentDisabled ? 'Lịch đã hoàn thành' : undefined}
          onClick={(e) => {
            e.stopPropagation();
            try {
              window.dispatchEvent(new CustomEvent('app:navigate', { detail: { page: 'prescription', appointmentId: appointment.id } }));
            }
            catch (err) { console.warn('app:navigate dispatch failed', err); }
          }}
          sx={{ position: 'absolute', bottom: 6, right: 6, minWidth: 0, padding: '2px 8px', fontSize: '0.7rem', borderRadius: '8px', textTransform: 'none', fontWeight: 600, backgroundColor: 'rgba(255,255,255,0.85)' }}>
          Điều trị
        </Button>
      )}
      <Typography variant="body2" fontWeight="bold" color={color.text} noWrap sx={{ fontSize: '0.82rem' }}>
        {appointment.customerName}
      </Typography>
      <Typography variant="caption" color={color.text} noWrap display="block" sx={{ opacity: 0.9 }}>
        {appointment.service}
      </Typography>
      <Typography variant="caption" display="block" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums', fontSize: '0.72rem', mt: 0.25 }}>
        {appointment.startTime} - {appointment.endTime}
      </Typography>
    </Box>
  );
}
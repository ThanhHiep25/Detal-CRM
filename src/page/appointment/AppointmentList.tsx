import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Edit3, AlertTriangle, X } from 'lucide-react';
import {
  Box,
  Card,
  CardContent,
  CardActions,
  Paper,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  TablePagination,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Avatar,
  Chip,
  Stack,
  Popover,
  useTheme,
  useMediaQuery,
  Grid
} from '@mui/material';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import ReplayIcon from '@mui/icons-material/Replay';
import SendIcon from '@mui/icons-material/Send';
import Tooltip from '@mui/material/Tooltip';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import { AppointmentAPI, type AppointmentItem } from '../../services/appointments';
import type { ApiResponse } from '../../services/user';
import { BranchAPI, type Branch } from '../../services/branches';
import { DentistAPI, type Dentist } from '../../services/dentist';
import { ServiceAPI, type ServiceItem } from '../../services/service';
import { useAppointmentsRealtime } from '@/hooks/useAppointmentsRealtime';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { StaticDatePicker } from '@mui/x-date-pickers/StaticDatePicker';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { toast } from 'react-toastify';

// Helper function to normalize status string for consistency
const normalizeStatus = (status: string | undefined | null): string => {
  if (!status) return 'UNKNOWN';
  const s = status.toString().toUpperCase().trim();
  // Map variations to standard status
  if (s === 'CONFIRM' || s === 'CONFIRMED') return 'CONFIRMED';
  if (s === 'PEND' || s === 'PENDING') return 'PENDING';
  if (s === 'COMPLET' || s === 'COMPLETE' || s === 'COMPLETED') return 'COMPLETE';
  if (s === 'CANCEL' || s === 'CANCELLED' || s === 'CANCELED') return 'CANCELLED';
  return s;
};

export default function AppointmentList() {
  const [items, setItems] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [searchBy, setSearchBy] = useState<'all' | 'customer' | 'dentist' | 'time'>('all');
  const [dentistFilter, setDentistFilter] = useState<string>('');
  const [branchFilter, setBranchFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<'time-asc' | 'time-desc' | 'id-desc' | 'customer-asc'>('time-asc');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  // date filter state (YYYY-MM-DD) and picker UI
  const [dateFilter, setDateFilter] = useState<string | null>(null);
  const [pickerAnchor, setPickerAnchor] = useState<HTMLElement | null>(null);
  const [pickerValue, setPickerValue] = useState<Date | null>(null);
  // quick range filter: all / today / week / month
  const [rangeFilter, setRangeFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');

  // Edit dialog state
  const [editOpen, setEditOpen] = useState(false);
  const [editItem, setEditItem] = useState<AppointmentItem | null>(null);
  const [editNotes, setEditNotes] = useState('');
  const [editTime, setEditTime] = useState('');
  // Cancel confirmation
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [cancelTargetId, setCancelTargetId] = useState<number | null>(null);
  // Detail view dialog state
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<AppointmentItem | null>(null);
  // lookup data
  const [dentists, setDentists] = useState<Dentist[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  // edit selects state
  const [editDentistId, setEditDentistId] = useState<number | undefined>(undefined);
  const [editAssistantId, setEditAssistantId] = useState<number | undefined>(undefined);
  const [editBranchId, setEditBranchId] = useState<number | undefined>(undefined);
  const [editServiceId, setEditServiceId] = useState<number | undefined>(undefined);
  const [editEstimatedMinutes, setEditEstimatedMinutes] = useState<number | undefined>(undefined);
  const [editStatus, setEditStatus] = useState<string | undefined>(undefined);
  // track which appointment ids are currently having a reminder sent
  const [sendingReminder, setSendingReminder] = useState<Record<number, boolean>>({});
  // loading states for actions
  const [editLoading, setEditLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState<Record<number, boolean>>({});

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    AppointmentAPI.getAll()
      .then((res: ApiResponse<AppointmentItem[]>) => {
        if (!mounted) return;
        if (res && res.success) setItems(sortByCreatedAtDesc(res.data || []));
        else setError(res.message || 'Không tải được danh sách');
      })
      .catch((e) => { if (mounted) setError((e as Error)?.message || 'Lỗi mạng'); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);
  // Integrate realtime updates: the hook will fetch initial data and push live updates.
  const { appointments: realtimeAppointments, connected } = useAppointmentsRealtime({});

  useEffect(() => {
    if (Array.isArray(realtimeAppointments) && realtimeAppointments.length > 0) {
      setItems(sortByCreatedAtDesc(realtimeAppointments as AppointmentItem[]));
    }
  }, [realtimeAppointments]);

  // load lookup lists
  useEffect(() => {
    (async () => {
      try {
        const dRes = await DentistAPI.getDentists();
        if (dRes && dRes.success) setDentists(dRes.data || []);
      } catch {
        // ignore
      }
      try {
        const bRes = await BranchAPI.getBranches();
        if (bRes && bRes.success) setBranches(bRes.data || []);
      } catch {
        // ignore
      }
      try {
        const sRes = await ServiceAPI.getServices();
        if (sRes && sRes.success) setServices(sRes.data || []);
      } catch {
        // ignore
      }
    })();
  }, []);
  // responsive helper: render compact list on small screens
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  // helper: sort by createdAt descending (newest first)
  const sortByCreatedAtDesc = (arr: AppointmentItem[] = []) => {
    return arr.slice().sort((a, b) => {
      const ta = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  };

  const filtered = useMemo(() => {
    // compute range bounds if rangeFilter is active
    let rangeStart: number | null = null;
    let rangeEnd: number | null = null;
    if (rangeFilter !== 'all') {
      const now = new Date();
      if (rangeFilter === 'today') {
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        rangeStart = start.getTime(); rangeEnd = end.getTime();
      } else if (rangeFilter === 'week') {
        // week starting Monday
        const day = now.getDay(); // 0 (Sun) - 6
        const diffToMon = (day + 6) % 7; // days since Monday
        const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMon, 0, 0, 0, 0);
        const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6, 23, 59, 59, 999);
        rangeStart = mon.getTime(); rangeEnd = sun.getTime();
      } else if (rangeFilter === 'month') {
        const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        rangeStart = start.getTime(); rangeEnd = end.getTime();
      }
    }
    const q = search.trim().toLowerCase();
    const matchesTime = (it: AppointmentItem) => {
      if (!it.scheduledTime) return false;
      try {
        const dt = new Date(it.scheduledTime);
        if (Number.isNaN(dt.getTime())) return false;
        // allow searching by date or time substrings
        const full = dt.toLocaleString().toLowerCase();
        const timeOnly = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }).toLowerCase();
        const iso = it.scheduledTime.toLowerCase();
        return full.includes(q) || timeOnly.includes(q) || iso.includes(q);
      } catch {
        return it.scheduledTime.toLowerCase().includes(q);
      }
    };

    const list = items.filter(it => {
      // apply range filter (if any)
      if (rangeFilter !== 'all') {
        if (!it.scheduledTime) return false;
        try {
          const ts = new Date(it.scheduledTime).getTime();
          if (Number.isNaN(ts)) return false;
          if (rangeStart !== null && rangeEnd !== null) {
            if (ts < rangeStart || ts > rangeEnd) return false;
          }
        } catch {
          return false;
        }
      }
      if (statusFilter && normalizeStatus(it.status) !== statusFilter) return false;
      if (dentistFilter && String(it.dentistId ?? '') !== dentistFilter && (it.dentistName ?? '') !== dentistFilter) return false;
      if (branchFilter && String(it.branchId ?? '') !== branchFilter && (it.branchName ?? '') !== branchFilter) return false;
      // If there's no free-text query, normally we return all items.
      // However when searchBy === 'time' we may still want to apply a dateFilter
      // (picker) even when the search input is empty — so don't early-return
      // in that case.
      if (!q) {
        if (searchBy !== 'time') return true;
        // else fall through to time handling below (it will check dateFilter)
      }

      if (searchBy === 'customer') {
        const hay = `${it.customerUsername ?? ''} ${it.customerName ?? ''} ${it.customerEmail ?? ''}`.toLowerCase();
        return hay.includes(q);
      }
      if (searchBy === 'dentist') {
        const hay = `${it.dentistName ?? ''} ${it.dentistId ?? ''}`.toString().toLowerCase();
        return hay.includes(q);
      }
      if (searchBy === 'time') {
        // If a dateFilter is set use that to match appointment date (YYYY-MM-DD)
        if (dateFilter) {
          if (!it.scheduledTime) return false;
          try {
            const d = new Date(it.scheduledTime);
            if (Number.isNaN(d.getTime())) return false;
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            return `${yyyy}-${mm}-${dd}` === dateFilter;
          } catch { return false; }
        }
        return matchesTime(it);
      }

      // default: search across common fields
      const hay = `${it.label ?? ''} ${it.customerUsername ?? ''} ${it.customerName ?? ''} ${it.customerEmail ?? ''} ${it.serviceName ?? ''} ${it.dentistName ?? ''} ${it.scheduledTime ?? ''}`.toLowerCase();
      return hay.includes(q);
    });

    const getTs = (s?: string) => {
      if (!s) return 0;
      const t = new Date(s).getTime();
      return Number.isNaN(t) ? 0 : t;
    };
    return list.slice().sort((a, b) => {
      if (sortBy === 'time-desc') return getTs(b.scheduledTime) - getTs(a.scheduledTime);
      if (sortBy === 'id-desc') return (b.id ?? 0) - (a.id ?? 0);
      if (sortBy === 'customer-asc') return (a.customerName ?? a.customerUsername ?? '').localeCompare(b.customerName ?? b.customerUsername ?? '', 'vi');
      return getTs(a.scheduledTime) - getTs(b.scheduledTime);
    });
  }, [items, search, statusFilter, dentistFilter, branchFilter, sortBy, searchBy, dateFilter, rangeFilter]);

  // ticking state to update NEW/blink status as time passes
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const paged = useMemo(() => {
    const start = page * rowsPerPage;
    return filtered.slice(start, start + rowsPerPage);
  }, [filtered, page, rowsPerPage]);

  if (loading) return (
    <div className="flex items-center justify-center h-[80vh]">
      <CircularProgress />
    </div>);
  if (error) return (<Box sx={{ p: 3 }}><Typography color="error">{error}</Typography></Box>);

  const handleChangePage = (_: unknown, newPage: number) => { setPage(newPage); };
  const handleChangeRowsPerPage = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); };

  const openEdit = (it: AppointmentItem) => {
    // Prevent editing when appointment is already completed
    const _s0 = normalizeStatus(it.status);
    if (_s0 === 'COMPLETE') {
      alert('Không thể chỉnh sửa lịch hẹn đã hoàn thành.');
      return;
    }
    setEditItem(it);
    setEditNotes(it.notes ?? '');
    setEditDentistId(it.dentistRefId ?? it.dentistId ?? undefined);
    setEditAssistantId(it.assistantUserId ?? it.assistantId ?? undefined);
    setEditBranchId(it.branchId ?? undefined);
    setEditServiceId(it.serviceId ?? undefined);
    setEditEstimatedMinutes(it.estimatedMinutes ?? it.serviceDuration ?? undefined);
    setEditStatus(it.status ?? undefined);
    // convert ISO to yyyy-MM-ddTHH:MM for input
    if (it.scheduledTime) {
      const d = new Date(it.scheduledTime);
      const pad = (n: number) => n.toString().padStart(2, '0');
      const val = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      setEditTime(val);
    } else setEditTime('');
    setEditOpen(true);
  };

  const closeEdit = () => { setEditOpen(false); setEditItem(null); };

  const handleSaveEdit = async () => {
    if (!editItem) return;
    setEditLoading(true);
    try {
      const payload: Partial<AppointmentItem> = { notes: editNotes };
      if (editTime) {
        // convert back to UTC ISO
        const iso = new Date(editTime).toISOString();
        payload.scheduledTime = iso;
      }
      if (editDentistId !== undefined) payload.dentistRefId = editDentistId;
      if (editAssistantId !== undefined) payload.assistantId = editAssistantId;
      if (editBranchId !== undefined) payload.branchId = editBranchId;
      if (editServiceId !== undefined) payload.serviceId = editServiceId;
      if (typeof editEstimatedMinutes === 'number') payload.estimatedMinutes = editEstimatedMinutes;
      if (editStatus !== undefined) payload.status = editStatus;
      const res = await AppointmentAPI.update(editItem.id, payload);
      if (res && res.success) {
        // Use response data to ensure all fields are properly updated from server
        const updatedItem = res.data as AppointmentItem;
        if (updatedItem) {
          setItems(prevItems =>
            prevItems.map(it =>
              it.id === editItem.id ? updatedItem : it
            )
          );
        } else {
          // Fallback if response doesn't include updated item
          setItems(prevItems =>
            prevItems.map(it =>
              it.id === editItem.id ? { ...it, ...payload } : it
            )
          );
        }
        toast.success('Cập nhật lịch hẹn thành công');
        closeEdit();
      } else {
        toast.error(res.message || 'Cập nhật thất bại');
      }
    } catch (e) {
      toast.error((e as Error)?.message || 'Cập nhật thất bại');
    } finally {
      setEditLoading(false);
    }
  };

  const openDetailView = (it: AppointmentItem) => {
    setDetailItem(it);
    setDetailOpen(true);
  };

  const closeDetailView = () => {
    setDetailOpen(false);
    setDetailItem(null);
  };

  const handleCancelAppointment = async (it: AppointmentItem) => {
    // Prevent cancelling/deleting when appointment is completed
    const _s1 = normalizeStatus(it.status);
    if (_s1 === 'COMPLETE') {
      alert('Không thể hủy lịch hẹn đã hoàn thành.');
      return;
    }
    setCancelTargetId(it.id);
    setCancelConfirmOpen(true);
  };

  const doCancel = async () => {
    if (!cancelTargetId) return;
    setCancelLoading(true);
    try {
      const res = await AppointmentAPI.cancel(cancelTargetId);
      if (res && res.success) {
        // Update local state instead of refreshing entire list
        setItems(prevItems =>
          prevItems.filter(it => it.id !== cancelTargetId)
        );
        toast.success('Hủy lịch hẹn thành công');
        setCancelConfirmOpen(false);
      } else {
        toast.error(res.message || 'Hủy thất bại');
      }
    } catch (e) {
      toast.error((e as Error)?.message || 'Hủy thất bại');
    } finally {
      setCancelTargetId(null);
      setCancelLoading(false);
    }
  };

  const handleChangeStatus = async (id: number, status: string) => {
    setStatusLoading(prev => ({ ...prev, [id]: true }));
    try {
      const normalizedStatus = normalizeStatus(status);
      const res = await AppointmentAPI.setStatus(id, normalizedStatus);
      if (res && res.success) {
        // Use response data to ensure all fields are properly updated from server
        const updatedItem = res.data as AppointmentItem;
        if (updatedItem) {
          // Normalize status in response to ensure consistency
          if (updatedItem.status) {
            updatedItem.status = normalizeStatus(updatedItem.status);
          }
          setItems(prevItems =>
            prevItems.map(it =>
              it.id === id ? updatedItem : it
            )
          );
        } else {
          // Fallback if response doesn't include updated item
          setItems(prevItems =>
            prevItems.map(it =>
              it.id === id ? { ...it, status: normalizedStatus } : it
            )
          );
        }
        toast.success('Cập nhật trạng thái thành công');
      } else {
        toast.error(res.message || 'Cập nhật trạng thái thất bại');
      }
    } catch (e) {
      toast.error((e as Error)?.message || 'Cập nhật trạng thái thất bại');
    } finally {
      setStatusLoading(prev => ({ ...prev, [id]: false }));
    }
  };

  const handleSendReminder = async (it: AppointmentItem) => {
    const id = it.id;
    const to = it.customerEmail ?? '';
    if (!to) {
      toast.warn('Không có email khách hàng để gửi nhắc.');
      return;
    }
    setSendingReminder(prev => ({ ...prev, [id]: true }));
    try {
      const payload = { to, message: 'Reminder sent using booking-clinic template' };
      const res = await AppointmentAPI.remind(id, payload, true);
      if (res && res.success) {
        toast.success('Đã gửi nhắc thành công');
      } else {
        toast.error(res?.message || 'Không thể thực hiện thao tác');
      }
    } catch (e) {
      toast.error((e as Error)?.message || 'Gửi nhắc thất bại');
    } finally {
      setSendingReminder(prev => ({ ...prev, [id]: false }));
    }
  };

  return (
    <div className="w-full space-y-5">
      {/* Header Section */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 flex-shrink-0">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Danh sách lịch hẹn</h1>
            <p className="text-slate-500 text-sm mt-0.5">Tra cứu, lọc trạng thái và cập nhật thông tin lịch hẹn</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Tổng lịch hẹn</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{items.length}</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Chờ xác nhận</p>
          <p className="text-2xl font-bold text-amber-600 mt-1 tabular-nums">
            {items.filter(i => normalizeStatus(i.status) === 'PENDING').length}
          </p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Đã xác nhận</p>
          <p className="text-2xl font-bold text-blue-600 mt-1 tabular-nums">
            {items.filter(i => normalizeStatus(i.status) === 'CONFIRMED').length}
          </p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Hoàn thành</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1 tabular-nums">
            {items.filter(i => { const s = normalizeStatus(i.status); return s === 'COMPLETE' || s === 'COMPLETED'; }).length}
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-4 space-y-3.5">
        {/* CSS for pulse animation used by new rows (first 1 minute) */}
        <style>{`@keyframes pulseGreen { 0% { box-shadow: 0 0 0 0 rgba(76,175,80,0); } 50% { box-shadow: 0 0 10px 6px rgba(76,175,80,0.10); } 100% { box-shadow: 0 0 0 0 rgba(76,175,80,0); } }`}</style>

        {/* Hàng 1: Tìm kiếm + Lọc nhanh + Đặt lại + Realtime */}
        <div className="flex flex-wrap items-center gap-2.5">
          <TextField
            sx={{ flex: 1, minWidth: 220, '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}
            size="small"
            placeholder="Tìm kiếm khách hàng, dịch vụ, bác sĩ..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          />
          {searchBy === 'time' && (
            <>
              <Button size="small" variant={dateFilter ? 'contained' : 'outlined'} startIcon={<CalendarTodayIcon />} onClick={(e) => setPickerAnchor(e.currentTarget)} sx={{ textTransform: 'none', borderRadius: '10px' }}>
                {dateFilter ?? 'Chọn ngày'}
              </Button>
              <Popover
                open={Boolean(pickerAnchor)}
                anchorEl={pickerAnchor}
                onClose={() => setPickerAnchor(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
              >
                <Box sx={{ p: 1 }}>
                  <LocalizationProvider dateAdapter={AdapterDateFns}>
                    <StaticDatePicker
                      displayStaticWrapperAs="desktop"
                      value={pickerValue ?? (dateFilter ? new Date(dateFilter) : new Date())}
                      onChange={(newVal) => {
                        if (!newVal) return;
                        const dateObj = newVal instanceof Date ? newVal : newVal.toDate();
                        const yyyy = dateObj.getFullYear();
                        const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
                        const dd = String(dateObj.getDate()).padStart(2, '0');
                        const str = `${yyyy}-${mm}-${dd}`;
                        setDateFilter(str);
                        setPickerValue(dateObj);
                        setPickerAnchor(null);
                      }}
                    />
                  </LocalizationProvider>
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                    <Button size="small" onClick={() => { setDateFilter(null); setPickerValue(null); setPickerAnchor(null); }}>Xóa</Button>
                  </Box>
                </Box>
              </Popover>
            </>
          )}
          <ToggleButtonGroup
            size="small"
            value={rangeFilter}
            exclusive
            onChange={(_, v) => { if (v) { setRangeFilter(v); setDateFilter(null); setPickerValue(null); } }}
            sx={{
              display: 'flex',
              gap: 0.5,
              alignItems: 'center',
              overflowX: 'auto',
              '& .MuiToggleButton-root': {
                textTransform: 'none',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                px: 1.5,
                fontSize: '0.8rem',
                fontWeight: 500,
                color: '#475569',
                '&.Mui-selected': {
                  bgcolor: '#0f172a',
                  color: '#fff',
                  borderColor: '#0f172a',
                  '&:hover': { bgcolor: '#1e293b' }
                }
              }
            }}
          >
            <ToggleButton value="all">Tất cả</ToggleButton>
            <ToggleButton value="today">Hôm nay</ToggleButton>
            <ToggleButton value="week">Tuần này</ToggleButton>
            <ToggleButton value="month">Tháng này</ToggleButton>
          </ToggleButtonGroup>
          <Button
            size="small"
            variant="outlined"
            onClick={() => {
              setSearch('');
              setSearchBy('all');
              setStatusFilter('');
              setDentistFilter('');
              setBranchFilter('');
              setSortBy('time-asc');
              setRangeFilter('all');
              setDateFilter(null);
              setPickerValue(null);
              setPage(0);
            }}
            sx={{ textTransform: 'none', borderRadius: '10px', borderColor: '#e2e8f0', color: '#475569', py: 0.85 }}
          >
            Đặt lại
          </Button>
          <Chip label={connected ? 'Realtime: ON' : 'Realtime: OFF'} color={connected ? 'success' : 'default'} size="small" />
        </div>

        {/* Hàng 2: Bộ lọc chi tiết đều nhau */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 pt-3 border-t border-slate-100">
          <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
            <InputLabel>Tìm theo</InputLabel>
            <Select size="small" label="Tìm theo" value={searchBy} onChange={(e) => { setSearchBy(e.target.value as 'all' | 'customer' | 'dentist' | 'time'); setPage(0); }}>
              <MenuItem value="all">Tất cả</MenuItem>
              <MenuItem value="customer">Khách hàng</MenuItem>
              <MenuItem value="dentist">Nha sĩ</MenuItem>
              <MenuItem value="time">Thời gian</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
            <InputLabel>Trạng thái</InputLabel>
            <Select value={statusFilter} label="Trạng thái" onChange={(e) => { setStatusFilter(e.target.value as string); setPage(0); }}>
              <MenuItem value="">Tất cả trạng thái</MenuItem>
              <MenuItem value="PENDING">Chờ xác nhận</MenuItem>
              <MenuItem value="CONFIRMED">Đã xác nhận</MenuItem>
              <MenuItem value="COMPLETE">Hoàn thành</MenuItem>
              <MenuItem value="CANCELLED">Đã hủy</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
            <InputLabel>Bác sĩ</InputLabel>
            <Select value={dentistFilter} label="Bác sĩ" onChange={(e) => { setDentistFilter(e.target.value as string); setPage(0); }}>
              <MenuItem value="">Tất cả bác sĩ</MenuItem>
              {dentists.map(d => <MenuItem key={d.id} value={String(d.id)}>{d.name}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
            <InputLabel>Chi nhánh</InputLabel>
            <Select value={branchFilter} label="Chi nhánh" onChange={(e) => { setBranchFilter(e.target.value as string); setPage(0); }}>
              <MenuItem value="">Tất cả chi nhánh</MenuItem>
              {branches.map(b => <MenuItem key={b.id} value={b.name}>{b.name}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
            <InputLabel>Sắp xếp</InputLabel>
            <Select value={sortBy} label="Sắp xếp" onChange={(e) => { setSortBy(e.target.value as typeof sortBy); setPage(0); }}>
              <MenuItem value="time-asc">Thời gian sớm → muộn</MenuItem>
              <MenuItem value="time-desc">Thời gian muộn → sớm</MenuItem>
              <MenuItem value="id-desc">Mới nhất → cũ</MenuItem>
              <MenuItem value="customer-asc">Khách hàng (A-Z)</MenuItem>
            </Select>
          </FormControl>
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">

        {filtered.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="body1" color="text.secondary">Không có lịch hẹn nào khớp với bộ lọc hiện tại.</Typography>
          </Box>
        ) : (
          // responsive: show cards on small screens, table on larger screens
          isMobile ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {paged.map(it => (
                <Card key={it.id} variant="outlined" sx={{ cursor: 'pointer', '&:hover': { boxShadow: 3 } }} onClick={() => openDetailView(it)}>
                  <CardContent>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Avatar sx={{ width: 40, height: 40, fontSize: 14 }}>{(it.customerUsername || it.customerName || it.customerEmail || '').charAt(0).toUpperCase()}</Avatar>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{it.label ?? ''}</Typography>
                        <Typography variant="body2">{it.customerName ?? it.customerUsername ?? ''}</Typography>
                        <Typography variant="caption" color="text.secondary">{it.scheduledTime ? new Date(it.scheduledTime).toLocaleString() : ''}</Typography>
                      </Box>
                      <Box>
                        {(() => {
                          const ns = normalizeStatus(it.status);
                          const cls = ns === 'CONFIRMED'
                            ? 'bg-blue-50 text-blue-700 border-blue-100'
                            : ns === 'PENDING'
                              ? 'bg-amber-50 text-amber-700 border-amber-100'
                              : ns === 'CANCELLED'
                                ? 'bg-rose-50 text-rose-700 border-rose-100'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-100';
                          const dot = ns === 'CONFIRMED' ? 'bg-blue-500' : ns === 'PENDING' ? 'bg-amber-500' : ns === 'CANCELLED' ? 'bg-rose-500' : 'bg-emerald-500';
                          const label = ns === 'CONFIRMED' ? 'Đã xác nhận' : ns === 'PENDING' ? 'Chờ xác nhận' : ns === 'CANCELLED' ? 'Đã hủy' : 'Hoàn thành';
                          return (
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                              {label}
                            </span>
                          );
                        })()}
                      </Box>
                    </Stack>
                    <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                      <Typography variant="caption">Bác sĩ: <strong>{it.dentistName ?? it.dentistId ?? ''}</strong></Typography>
                      <Typography variant="caption">Chi nhánh: <strong>{it.branchName ?? it.branchId ?? ''}</strong></Typography>
                    </Stack>
                  </CardContent>
                  <CardActions sx={{ justifyContent: 'flex-end' }}>
                    <Stack direction="row" spacing={0.5}>
                      {(() => {
                        const ns = normalizeStatus(it.status);
                        if (ns === 'PENDING') {
                          return (
                            <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleChangeStatus(it.id, 'CONFIRMED'); }} disabled={!!statusLoading[it.id]}>
                              {statusLoading[it.id] ? <CircularProgress size={16} /> : <CheckCircleOutlineIcon fontSize="small" color="success" />}
                            </IconButton>
                          );
                        }
                        if (ns === 'CONFIRMED') {
                          return (
                            <>
                              <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleChangeStatus(it.id, 'COMPLETE'); }} disabled={!!statusLoading[it.id]}>
                                {statusLoading[it.id] ? <CircularProgress size={16} /> : <DoneAllIcon fontSize="small" color="primary" />}
                              </IconButton>
                              <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleSendReminder(it); }} title={sendingReminder[it.id] ? 'Đang gửi...' : 'Gửi nhắc'} disabled={!!sendingReminder[it.id]}>
                                {sendingReminder[it.id] ? <CircularProgress size={16} /> : <SendIcon fontSize="small" />}
                              </IconButton>
                            </>
                          );
                        }
                        return null;
                      })()}
                      <IconButton size="small" onClick={(e) => { e.stopPropagation(); openEdit(it); }}><EditIcon fontSize="small" /></IconButton>
                      <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleCancelAppointment(it); }}><DeleteIcon fontSize="small" /></IconButton>
                    </Stack>
                  </CardActions>
                </Card>
              ))}
            </Box>
          ) : (
            <Box sx={{ width: '100%', overflowX: 'auto' }} className="border border-slate-200/80 rounded-xl overflow-hidden">
              <TableContainer sx={{ width: '100%' }}>
                <Table sx={{ '& td, & th': { py: 1.75, px: 2, borderColor: '#f1f5f9' } }}>
                  <TableHead>
                    <TableRow sx={{ backgroundColor: '#f8fafc' }}>
                      <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Mã</TableCell>
                      <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Nhãn</TableCell>
                      <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Khách hàng</TableCell>
                      <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Dịch vụ</TableCell>
                      <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Bác sĩ</TableCell>
                      <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Phụ tá</TableCell>
                      <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Chi nhánh</TableCell>
                      <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Thời gian</TableCell>
                      <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Trạng thái</TableCell>
                      <TableCell align="right" sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Hành động</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paged.map((it) => {
                      const createdTs = it.createdAt ? new Date(it.createdAt).getTime() : NaN;
                      const ageMs = Number.isFinite(createdTs) ? now - createdTs : Infinity;
                      const isNew = Number.isFinite(createdTs) && ageMs <= 5 * 60 * 1000; // 5 minutes
                      const isBlinking = Number.isFinite(createdTs) && ageMs <= 1 * 60 * 1000; // 1 minute
                      const cname = it.customerUsername ?? it.customerName ?? it.customerEmail ?? '-';
                      const ns = normalizeStatus(it.status);
                      const statusCls = ns === 'CONFIRMED'
                        ? 'bg-blue-50 text-blue-700 border-blue-100'
                        : ns === 'PENDING'
                          ? 'bg-amber-50 text-amber-700 border-amber-100'
                          : ns === 'CANCELLED'
                            ? 'bg-rose-50 text-rose-700 border-rose-100'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-100';
                      const statusDot = ns === 'CONFIRMED' ? 'bg-blue-500' : ns === 'PENDING' ? 'bg-amber-500' : ns === 'CANCELLED' ? 'bg-rose-500' : 'bg-emerald-500';
                      const statusLabel = ns === 'CONFIRMED' ? 'Đã xác nhận' : ns === 'PENDING' ? 'Chờ xác nhận' : ns === 'CANCELLED' ? 'Đã hủy' : 'Hoàn thành';

                      return (
                        <TableRow
                          key={it.id}
                          hover
                          onClick={() => openDetailView(it)}
                          sx={{
                            cursor: 'pointer',
                            '&:hover': { backgroundColor: '#f8fafc' },
                            ...(isBlinking ? {
                              animation: 'pulseGreen 1s infinite',
                              borderRadius: 1,
                            } : {}),
                          }}
                        >
                          <TableCell sx={{ color: '#64748b', fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>#{it.id}</TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={1} alignItems="center">
                              {it.label ? (
                                <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 whitespace-nowrap">
                                  {it.label}
                                </span>
                              ) : <span className="text-slate-400">-</span>}
                              {isNew ? <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">Mới</span> : null}
                            </Stack>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              <span className="w-8 h-8 rounded-full bg-teal-50 border border-teal-100 text-teal-700 flex items-center justify-center text-xs font-semibold flex-shrink-0">
                                {cname.charAt(0).toUpperCase()}
                              </span>
                              <div className="min-w-0">
                                <div className="font-medium text-slate-900 text-sm whitespace-nowrap">{cname}</div>
                                {it.customerEmail && <div className="text-xs text-slate-500 truncate max-w-[160px]">{it.customerEmail}</div>}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium text-slate-800 text-sm whitespace-nowrap">{it.serviceName ?? it.serviceId ?? '-'}</div>
                            {it.estimatedMinutes ? <div className="text-xs text-slate-500 tabular-nums">{it.estimatedMinutes} phút</div> : null}
                          </TableCell>
                          <TableCell sx={{ color: '#334155', whiteSpace: 'nowrap' }}>{it.dentistName ?? it.dentistId ?? '-'}</TableCell>
                          <TableCell sx={{ color: '#64748b', whiteSpace: 'nowrap' }}>{it.assistantName ?? it.assistantId ?? '-'}</TableCell>
                          <TableCell>
                            {it.branchName ? (
                              <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 whitespace-nowrap">
                                {it.branchName}
                              </span>
                            ) : <span className="text-slate-400">-</span>}
                          </TableCell>
                          <TableCell sx={{ color: '#475569', fontSize: '0.8rem', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                            {it.scheduledTime ? new Date(it.scheduledTime).toLocaleString('vi-VN') : '-'}
                          </TableCell>
                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusCls}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
                              {statusLabel}
                            </span>
                          </TableCell>
                          <TableCell align="right">
                            <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                              {(() => normalizeStatus(it.status) !== 'COMPLETE')() && (
                                <>
                                  {normalizeStatus(it.status) === 'PENDING' && (
                                    <Tooltip title={statusLoading[it.id] ? 'Đang xử lý...' : 'Xác nhận'}>
                                      <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleChangeStatus(it.id, 'CONFIRMED'); }} disabled={!!statusLoading[it.id]}>
                                        {statusLoading[it.id] ? <CircularProgress size={16} /> : <CheckCircleOutlineIcon fontSize="small" color="success" />}
                                      </IconButton>
                                    </Tooltip>
                                  )}

                                  {normalizeStatus(it.status) === 'CONFIRMED' && (
                                    <>
                                      <Tooltip title={statusLoading[it.id] ? 'Đang xử lý...' : 'Hoàn thành'}>
                                        <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleChangeStatus(it.id, 'COMPLETE'); }} disabled={!!statusLoading[it.id]}>
                                          {statusLoading[it.id] ? <CircularProgress size={16} /> : <DoneAllIcon fontSize="small" color="primary" />}
                                        </IconButton>
                                      </Tooltip>
                                      <Tooltip title={sendingReminder[it.id] ? 'Đang gửi...' : 'Gửi nhắc'}>
                                        <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleSendReminder(it); }} disabled={!!sendingReminder[it.id]}>
                                          {sendingReminder[it.id] ? <CircularProgress size={16} /> : <SendIcon fontSize="small" />}
                                        </IconButton>
                                      </Tooltip>
                                    </>
                                  )}

                                  {normalizeStatus(it.status) !== 'PENDING' && (
                                    <Tooltip title={statusLoading[it.id] ? 'Đang xử lý...' : 'Đặt lại PENDING'}>
                                      <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleChangeStatus(it.id, 'PENDING'); }} disabled={!!statusLoading[it.id]}>
                                        {statusLoading[it.id] ? <CircularProgress size={16} /> : <ReplayIcon fontSize="small" />}
                                      </IconButton>
                                    </Tooltip>
                                  )}

                                  <Tooltip title="Chỉnh sửa">
                                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); openEdit(it); }} title="Chỉnh sửa"><EditIcon fontSize="small" /></IconButton>
                                  </Tooltip>

                                  <Tooltip title="Hủy">
                                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleCancelAppointment(it); }} title="Hủy"><DeleteIcon fontSize="small" /></IconButton>
                                  </Tooltip>
                                </>
                              )}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )
        )}

        <TablePagination
          component="div"
          count={filtered.length}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[5, 10, 20, 50]}
        />

        <Dialog
          open={editOpen}
          onClose={closeEdit}
          fullWidth
          maxWidth="md"
          PaperProps={{
            sx: {
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 20px 40px -12px rgba(15, 23, 42, 0.18)',
              overflow: 'hidden',
            },
          }}
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
                <Edit3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Chỉnh sửa lịch hẹn</h3>
                <p className="text-xs text-slate-500">Cập nhật bác sĩ, dịch vụ, thời gian và trạng thái lịch hẹn</p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeEdit}
              aria-label="Đóng"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <DialogContent sx={{ p: 3, backgroundColor: '#fff' }}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
                <InputLabel>Bác sĩ</InputLabel>
                <Select size="small" label="Bác sĩ" value={editDentistId ?? ''} onChange={(e) => setEditDentistId(Number(e.target.value) || undefined)}>
                  <MenuItem value="">(Không chọn)</MenuItem>
                  {dentists.map(d => <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>)}
                </Select>
              </FormControl>

              <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
                <InputLabel>Chi nhánh</InputLabel>
                <Select size="small" label="Chi nhánh" value={editBranchId ?? ''} onChange={(e) => setEditBranchId(Number(e.target.value) || undefined)}>
                  <MenuItem value="">(Không chọn)</MenuItem>
                  {branches.map(b => <MenuItem key={b.id} value={b.id}>{b.name}</MenuItem>)}
                </Select>
              </FormControl>

              <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
                <InputLabel>Dịch vụ</InputLabel>
                <Select size="small" label="Dịch vụ" value={editServiceId ?? ''} onChange={(e) => setEditServiceId(Number(e.target.value) || undefined)}>
                  <MenuItem value="">(Không chọn)</MenuItem>
                  {services.map(s => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
                </Select>
              </FormControl>

              <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
                <InputLabel>Phụ tá</InputLabel>
                <Select size="small" label="Phụ tá" value={editAssistantId ?? ''} onChange={(e) => setEditAssistantId(Number(e.target.value) || undefined)}>
                  <MenuItem value="">(Không chọn)</MenuItem>
                  {dentists.map(d => <MenuItem key={d.id} value={d.userId ?? d.id}>{d.name}</MenuItem>)}
                </Select>
              </FormControl>

              <TextField
                size="small"
                fullWidth
                label="Thời lượng (phút)"
                type="number"
                value={editEstimatedMinutes ?? ''}
                onChange={(e) => setEditEstimatedMinutes(e.target.value ? Number(e.target.value) : undefined)}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}
              />

              <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
                <InputLabel>Trạng thái</InputLabel>
                <Select size="small" label="Trạng thái" value={editStatus ?? ''} onChange={(e) => setEditStatus(e.target.value as string)}>
                  <MenuItem value="">(Không thay đổi)</MenuItem>
                  <MenuItem value="PENDING">PENDING</MenuItem>
                  <MenuItem value="CONFIRMED">CONFIRMED</MenuItem>
                  <MenuItem value="COMPLETE">COMPLETE</MenuItem>
                  <MenuItem value="CANCELLED">CANCELLED</MenuItem>
                </Select>
              </FormControl>

              <div className="sm:col-span-2">
                <TextField
                  size="small"
                  fullWidth
                  label="Ngày/giờ"
                  type="datetime-local"
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}
                />
              </div>

              <div className="sm:col-span-2">
                <TextField
                  size="small"
                  fullWidth
                  label="Ghi chú"
                  multiline
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}
                />
              </div>
            </div>
          </DialogContent>
          <div className="flex justify-end gap-2.5 px-6 py-3.5 border-t border-slate-100 bg-slate-50/60">
            <Button
              onClick={closeEdit}
              disabled={editLoading}
              variant="outlined"
              sx={{ textTransform: 'none', borderRadius: '10px', borderColor: '#e2e8f0', color: '#475569' }}
            >
              Hủy
            </Button>
            <Button
              variant="contained"
              disableElevation
              onClick={handleSaveEdit}
              disabled={editLoading}
              sx={{ textTransform: 'none', borderRadius: '10px', backgroundColor: '#0f172a', '&:hover': { backgroundColor: '#1e293b' }, fontWeight: 600, px: 3 }}
            >
              {editLoading ? <CircularProgress size={18} sx={{ mr: 1, color: '#fff' }} /> : null}
              Lưu thay đổi
            </Button>
          </div>
        </Dialog>

        <Dialog
          open={cancelConfirmOpen}
          onClose={() => setCancelConfirmOpen(false)}
          PaperProps={{
            sx: {
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 20px 40px -12px rgba(15, 23, 42, 0.18)',
              overflow: 'hidden',
            },
          }}
        >
          <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100 bg-white">
            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 flex-shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">Xác nhận hủy lịch hẹn</h3>
              <p className="text-xs text-slate-500">Thao tác này sẽ chuyển trạng thái lịch hẹn sang CANCELLED</p>
            </div>
          </div>
          <DialogContent sx={{ p: 3, backgroundColor: '#fff' }}>
            <div className="p-3.5 bg-rose-50/70 rounded-xl border border-rose-100 text-sm text-rose-800">
              Bạn có chắc chắn muốn hủy lịch hẹn này không?
            </div>
          </DialogContent>
          <div className="flex justify-end gap-2 px-6 py-3.5 border-t border-slate-100 bg-slate-50/60">
            <Button onClick={() => setCancelConfirmOpen(false)} disabled={cancelLoading} variant="outlined" sx={{ textTransform: 'none', borderRadius: '10px', borderColor: '#e2e8f0', color: '#475569' }}>Không</Button>
            <Button variant="contained" disableElevation color="error" onClick={doCancel} disabled={cancelLoading} sx={{ textTransform: 'none', borderRadius: '10px', fontWeight: 600 }}>
              {cancelLoading ? <CircularProgress size={18} sx={{ mr: 1, color: '#fff' }} /> : null}
              Xác nhận hủy
            </Button>
          </div>
        </Dialog>

        {/* Detail view dialog (read-only) */}
        <Dialog
          open={detailOpen}
          onClose={closeDetailView}
          fullWidth
          maxWidth="md"
          PaperProps={{
            sx: {
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 20px 40px -12px rgba(15, 23, 42, 0.18)',
              overflow: 'hidden',
            },
          }}
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
            <div className="flex items-center gap-3">
              <Avatar sx={{ bgcolor: '#eff6ff', color: '#2563eb', border: '1px solid #dbeafe', width: 44, height: 44, fontWeight: 700 }}>
                {(detailItem?.customerUsername || detailItem?.customerName || detailItem?.customerEmail || '-').charAt(0).toUpperCase()}
              </Avatar>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">{detailItem?.label ?? 'Chi tiết lịch hẹn'}</h3>
                <p className="text-xs text-slate-500">{detailItem?.customerName ?? detailItem?.customerUsername ?? '-'}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeDetailView}
              aria-label="Đóng"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <DialogContent dividers sx={{ bgcolor: '#f8fafc', borderColor: '#f1f5f9', p: 3 }}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Thông tin khách hàng */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Thông tin khách hàng</div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Khách hàng</span>
                    <span className="font-semibold text-slate-900 text-right">{detailItem?.customerName ?? detailItem?.customerUsername ?? '-'}</span>
                  </div>
                  <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Email</span>
                    <span className="text-slate-700 text-right break-all">{detailItem?.customerEmail ?? '-'}</span>
                  </div>
                  <div className="flex justify-between gap-2 py-1">
                    <span className="text-slate-500">Nhãn lịch hẹn</span>
                    <span className="font-medium text-slate-800 text-right">{detailItem?.label ?? '-'}</span>
                  </div>
                </div>
              </div>

              {/* Thông tin dịch vụ */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Dịch vụ & Chi phí</div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Dịch vụ</span>
                    <span className="font-semibold text-slate-900 text-right">{detailItem?.serviceName ?? detailItem?.serviceId ?? '-'}</span>
                  </div>
                  <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Thời lượng</span>
                    <span className="text-slate-700 tabular-nums text-right">
                      {detailItem?.serviceDurationMinutes
                        ? `${detailItem.serviceDurationMinutes} phút`
                        : detailItem?.serviceDuration
                          ? `${detailItem.serviceDuration} phút`
                          : detailItem?.estimatedMinutes
                            ? `${detailItem.estimatedMinutes} phút`
                            : '-'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Giá gốc</span>
                    <span className="text-slate-700 tabular-nums text-right">
                      {detailItem?.servicePrice
                        ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(detailItem.servicePrice)
                        : '-'}
                    </span>
                  </div>
                  {detailItem?.serviceDiscountPercent && detailItem.serviceDiscountPercent > 0 ? (
                    <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                      <span className="text-slate-500">Giảm giá</span>
                      <span className="text-amber-600 font-semibold tabular-nums">{detailItem.serviceDiscountPercent}%</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between gap-2 py-1">
                    <span className="font-medium text-slate-700">Tổng thanh toán</span>
                    <span className="font-bold text-emerald-600 tabular-nums text-right">
                      {detailItem?.serviceTotalPrice
                        ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(detailItem.serviceTotalPrice)
                        : detailItem?.servicePrice
                          ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(detailItem.servicePrice)
                          : '-'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Nhân viên & Chi nhánh */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Nhân viên & Cơ sở</div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Bác sĩ</span>
                    <span className="font-medium text-slate-900 text-right">{detailItem?.dentistName ?? detailItem?.dentistId ?? '-'}</span>
                  </div>
                  <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Phụ tá</span>
                    <span className="text-slate-700 text-right">{detailItem?.assistantName ?? detailItem?.assistantId ?? '-'}</span>
                  </div>
                  <div className="flex justify-between gap-2 py-1">
                    <span className="text-slate-500">Chi nhánh</span>
                    <span className="text-slate-700 text-right">{detailItem?.branchName ?? detailItem?.branchId ?? '-'}</span>
                  </div>
                </div>
              </div>

              {/* Lịch và trạng thái */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Thời gian & Trạng thái</div>
                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Thời gian hẹn</span>
                    <span className="font-medium text-slate-900 tabular-nums text-right">
                      {detailItem?.scheduledTime ? new Date(detailItem.scheduledTime).toLocaleString('vi-VN') : '-'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-1">
                    <span className="text-slate-500">Trạng thái</span>
                    {(() => {
                      const ns = normalizeStatus(detailItem?.status);
                      const cls = ns === 'CONFIRMED'
                        ? 'bg-blue-50 text-blue-700 border-blue-100'
                        : ns === 'PENDING'
                          ? 'bg-amber-50 text-amber-700 border-amber-100'
                          : ns === 'CANCELLED'
                            ? 'bg-rose-50 text-rose-700 border-rose-100'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-100';
                      const dot = ns === 'CONFIRMED' ? 'bg-blue-500' : ns === 'PENDING' ? 'bg-amber-500' : ns === 'CANCELLED' ? 'bg-rose-500' : 'bg-emerald-500';
                      const label = ns === 'CONFIRMED' ? 'Đã xác nhận' : ns === 'PENDING' ? 'Chờ xác nhận' : ns === 'CANCELLED' ? 'Đã hủy' : 'Hoàn thành';
                      return (
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                          {label}
                        </span>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {detailItem?.notes && (
                <div className="md:col-span-2 bg-white border border-slate-200/80 rounded-xl p-4 space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Ghi chú</div>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">{detailItem.notes}</p>
                </div>
              )}
            </div>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc', gap: 1 }}>
            <Button onClick={closeDetailView} sx={{ textTransform: 'none', color: '#475569' }}>Đóng</Button>
            <Button variant="contained" startIcon={<EditIcon />} onClick={() => { closeDetailView(); openEdit(detailItem!); }} sx={{ textTransform: 'none', borderRadius: 2, bgcolor: '#0f172a', '&:hover': { bgcolor: '#1e293b' } }}>Chỉnh sửa</Button>
          </DialogActions>
        </Dialog>
      </div>
    </div>
  );
}

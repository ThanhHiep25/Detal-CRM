import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquareHeart, Plus, RefreshCw, X } from 'lucide-react';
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
  Grid,
  Divider
} from '@mui/material';
import Tooltip from '@mui/material/Tooltip';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import RefreshIcon from '@mui/icons-material/Refresh';
import PersonIcon from '@mui/icons-material/Person';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import SendIcon from '@mui/icons-material/Send';
import ReplayIcon from '@mui/icons-material/Replay';
import { ConsultationAPI, type ConsultationItem, type ConsultationPayload, type ConsultationStatus } from '../../services/consultation-ab';
import { DentistAPI, type Dentist } from '../../services/dentist';
import { ServiceAPI, type ServiceItem } from '../../services/service';
import { BranchAPI, type Branch } from '../../services/branches';
import { UserAPI } from '../../services/user';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { StaticDatePicker } from '@mui/x-date-pickers/StaticDatePicker';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function Consultation() {
  const [items, setItems] = useState<ConsultationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Search & filter state
  const [search, setSearch] = useState('');
  const [searchBy, setSearchBy] = useState<'all' | 'customer' | 'dentist' | 'time'>('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  
  // Date filter state
  const [dateFilter, setDateFilter] = useState<string | null>(null);
  const [pickerAnchor, setPickerAnchor] = useState<HTMLElement | null>(null);
  const [pickerValue, setPickerValue] = useState<Date | null>(null);

  // Sort state
  const [sortOption, setSortOption] = useState<'time-asc' | 'time-desc' | 'created-desc' | 'created-asc'>('created-desc');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [dentistFilter, setDentistFilter] = useState<string>('');
  const [branchFilter, setBranchFilter] = useState<string>('');
  
  // Quick range filter: all / today / week / month / year
  const [rangeFilter, setRangeFilter] = useState<'all' | 'today' | 'week' | 'month' | 'year'>('all');

  // Create/Edit dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editItem, setEditItem] = useState<ConsultationItem | null>(null);
  
  // Form state
  const [formData, setFormData] = useState<ConsultationPayload>({
    customerId: null,
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    dentistId: null,
    assistantId: null,
    branchId: null,
    serviceId: null,
    scheduledTime: null,
    durationMinutes: 30,
    notes: '',
    status: 'PENDING'
  });

  // Detail view dialog state
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<ConsultationItem | null>(null);

  // Delete confirmation dialog
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
  const [sendingReminder, setSendingReminder] = useState<Record<number, boolean>>({});
  // loading states
  const [saveLoading, setSaveLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState<Record<number, boolean>>({});

  // Lookup data
  const [dentists, setDentists] = useState<Dentist[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [users, setUsers] = useState<{ id: number; fullName: string; email: string }[]>([]);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // Ticking state for real-time UI updates
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Load consultations
  const loadConsultations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ConsultationAPI.getAll();
      if (res && res.success) {
        setItems(res.data || []);
        setError(null);
      } else {
        setError(res.message || 'Không tải được danh sách lịch hẹn tư vấn');
      }
    } catch (e) {
      setError((e as Error)?.message || 'Lỗi mạng');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConsultations();
  }, [loadConsultations]);

  // Load lookup lists
  useEffect(() => {
    (async () => {
      try {
        const [dRes, bRes, sRes, uRes] = await Promise.all([
          DentistAPI.getDentists(),
          BranchAPI.getBranches(),
          ServiceAPI.getServices(),
          UserAPI.getUsers()
        ]);
        
        if (dRes && dRes.success) setDentists(dRes.data || []);
        if (bRes && bRes.success) setBranches(bRes.data || []);
        if (sRes && sRes.success) setServices(sRes.data || []);
        if (uRes && uRes.success) {
          setUsers((uRes.data || []).map(u => ({
            id: u.id,
            fullName: u.fullName || u.username || '',
            email: u.email || ''
          })));
        }
      } catch (err) {
        console.error('Error loading lookup data:', err);
      }
    })();
  }, []);

  // Filter logic
  const filtered = useMemo(() => {
    let rangeStart: number | null = null;
    let rangeEnd: number | null = null;

    if (rangeFilter !== 'all') {
      const nowDate = new Date();
      if (rangeFilter === 'today') {
        const start = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate(), 0, 0, 0, 0);
        const end = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate(), 23, 59, 59, 999);
        rangeStart = start.getTime();
        rangeEnd = end.getTime();
      } else if (rangeFilter === 'week') {
        const day = nowDate.getDay();
        const diffToMon = (day + 6) % 7;
        const mon = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() - diffToMon, 0, 0, 0, 0);
        const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6, 23, 59, 59, 999);
        rangeStart = mon.getTime();
        rangeEnd = sun.getTime();
      } else if (rangeFilter === 'month') {
        const start = new Date(nowDate.getFullYear(), nowDate.getMonth(), 1, 0, 0, 0, 0);
        const end = new Date(nowDate.getFullYear(), nowDate.getMonth() + 1, 0, 23, 59, 59, 999);
        rangeStart = start.getTime();
        rangeEnd = end.getTime();
      } else if (rangeFilter === 'year') {
        const start = new Date(nowDate.getFullYear(), 0, 1, 0, 0, 0, 0);
        const end = new Date(nowDate.getFullYear(), 11, 31, 23, 59, 59, 999);
        rangeStart = start.getTime();
        rangeEnd = end.getTime();
      }
    }

    const q = search.trim().toLowerCase();
    const matchesTime = (it: ConsultationItem) => {
      if (!it.scheduledTime) return false;
      try {
        const dt = new Date(it.scheduledTime);
        if (Number.isNaN(dt.getTime())) return false;
        const full = dt.toLocaleString().toLowerCase();
        const timeOnly = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }).toLowerCase();
        const iso = it.scheduledTime.toLowerCase();
        return full.includes(q) || timeOnly.includes(q) || iso.includes(q);
      } catch {
        return it.scheduledTime.toLowerCase().includes(q);
      }
    };

    return items.filter(it => {
      // Apply range filter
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

      if (statusFilter) {
        const st = String(it.status || '').toUpperCase();
        if (statusFilter === 'COMPLETED') {
          if (st !== 'COMPLETED' && st !== 'COMPLETE') return false;
        } else if (st !== statusFilter) {
          return false;
        }
      }
      if (dentistFilter && String(it.dentistId ?? '') !== dentistFilter && (it.dentist?.name ?? '') !== dentistFilter) return false;
      if (branchFilter && String(it.branchId ?? '') !== branchFilter && (it.branch?.name ?? '') !== branchFilter) return false;

      if (!q) {
        if (searchBy !== 'time') return true;
      }

      if (searchBy === 'customer') {
        const hay = `${it.customerName ?? ''} ${it.customerPhone ?? ''} ${it.customerEmail ?? ''} ${it.customer?.fullName ?? ''}`.toLowerCase();
        return hay.includes(q);
      }
      if (searchBy === 'dentist') {
        const hay = `${it.dentist?.name ?? ''} ${it.dentistId ?? ''}`.toString().toLowerCase();
        return hay.includes(q);
      }
      if (searchBy === 'time') {
        if (dateFilter) {
          if (!it.scheduledTime) return false;
          try {
            const d = new Date(it.scheduledTime);
            if (Number.isNaN(d.getTime())) return false;
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            return `${yyyy}-${mm}-${dd}` === dateFilter;
          } catch {
            return false;
          }
        }
        return matchesTime(it);
      }

      // Default: search across all fields
      const hay = `${it.customerName ?? ''} ${it.customerPhone ?? ''} ${it.customerEmail ?? ''} ${it.dentist?.name ?? ''} ${it.service?.name ?? ''} ${it.branch?.name ?? ''} ${it.scheduledTime ?? ''} ${it.notes ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, search, searchBy, dateFilter, rangeFilter, statusFilter, dentistFilter, branchFilter]);

  // Sorted list after filtering
  const sorted = useMemo(() => {
    const getTs = (val?: string | null) => {
      if (!val) return 0;
      const t = new Date(val).getTime();
      return Number.isNaN(t) ? 0 : t;
    };
    const getCreated = (val?: string | null) => {
      if (!val) return 0;
      const t = new Date(val).getTime();
      return Number.isNaN(t) ? 0 : t;
    };

    const arr = filtered.slice();
    arr.sort((a, b) => {
      if (sortOption === 'time-asc') return getTs(a.scheduledTime) - getTs(b.scheduledTime);
      if (sortOption === 'time-desc') return getTs(b.scheduledTime) - getTs(a.scheduledTime);
      if (sortOption === 'created-desc') return getCreated(b.createdAt) - getCreated(a.createdAt);
      if (sortOption === 'created-asc') return getCreated(a.createdAt) - getCreated(b.createdAt);
      return 0;
    });
    return arr;
  }, [filtered, sortOption]);

  const paged = useMemo(() => {
    const start = page * rowsPerPage;
    return sorted.slice(start, start + rowsPerPage);
  }, [sorted, page, rowsPerPage]);

  if (loading && items.length === 0) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <CircularProgress />
      </div>
    );
  }

  const handleChangePage = (_: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setRowsPerPage(parseInt(e.target.value, 10));
    setPage(0);
  };

  const openCreateDialog = () => {
    setEditMode(false);
    setEditItem(null);
    setFormData({
      customerId: null,
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      dentistId: null,
      assistantId: null,
      branchId: null,
      serviceId: null,
      scheduledTime: null,
      durationMinutes: 30,
      notes: '',
      status: 'PENDING'
    });
    setDialogOpen(true);
  };

  const openEditDialog = (it: ConsultationItem) => {
    setEditMode(true);
    setEditItem(it);
    
    // Convert ISO to yyyy-MM-ddTHH:MM for input
    let timeValue: string | null = null;
    if (it.scheduledTime) {
      const d = new Date(it.scheduledTime);
      const pad = (n: number) => n.toString().padStart(2, '0');
      timeValue = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    setFormData({
      customerId: it.customerId,
      customerName: it.customerName || '',
      customerPhone: it.customerPhone || '',
      customerEmail: it.customerEmail || '',
      dentistId: it.dentistId,
      assistantId: it.assistantId,
      branchId: it.branchId,
      serviceId: it.serviceId,
      scheduledTime: timeValue,
      durationMinutes: it.durationMinutes || 30,
      notes: it.notes || '',
      status: it.status || 'PENDING'
    });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditItem(null);
  };

  const handleSave = async () => {
    // Validation
    if (!formData.customerName && !formData.customerId) {
      toast.error('Vui lòng nhập tên khách hàng hoặc chọn khách hàng');
      return;
    }

    // Convert datetime-local to ISO (allow null)
    const payload: ConsultationPayload = {
      ...formData,
      scheduledTime: formData.scheduledTime ? new Date(formData.scheduledTime).toISOString() : null,
      durationMinutes: formData.durationMinutes || null
    };

    setSaveLoading(true);
    try {
      let res;
      if (editMode && editItem) {
        res = await ConsultationAPI.update(editItem.id, payload);
      } else {
        res = await ConsultationAPI.create(payload);
      }

      if (res && res.success) {
        toast.success(editMode ? 'Cập nhật thành công' : 'Tạo lịch hẹn thành công');
        await loadConsultations();
        closeDialog();
      } else {
        toast.error(res.message || 'Thao tác thất bại');
      }
    } catch (e) {
      toast.error((e as Error)?.message || 'Lỗi khi lưu dữ liệu');
    }
    finally {
      setSaveLoading(false);
    }
  };

  const openDetailView = (it: ConsultationItem) => {
    setDetailItem(it);
    setDetailOpen(true);
  };

  const closeDetailView = () => {
    setDetailOpen(false);
    setDetailItem(null);
  };

  const handleDelete = (id: number) => {
    setDeleteTargetId(id);
    setDeleteConfirmOpen(true);
  };

  const doDelete = async () => {
    if (!deleteTargetId) return;
    setDeleteConfirmOpen(false);
    setDeleteLoading(true);
    try {
      const res = await ConsultationAPI.delete(deleteTargetId);
      if (res && res.success) {
        toast.success('Xóa thành công');
        await loadConsultations();
      } else {
        toast.error(res.message || 'Xóa thất bại');
      }
    } catch (e) {
      toast.error((e as Error)?.message || 'Xóa thất bại');
    } finally {
      setDeleteTargetId(null);
      setDeleteLoading(false);
    }
  };

  const handleChangeStatus = async (id: number, action: string) => {
    setStatusLoading(prev => ({ ...prev, [id]: true }));
    const mapActionToStatus: Record<string, string> = {
      confirm: 'CONFIRMED',
      complete: 'COMPLETED',
      pending: 'PENDING',
      cancel: 'CANCELLED'
    };
    const status = mapActionToStatus[action] as ConsultationStatus | undefined;
    if (!status) return;
    try {
      const res = await ConsultationAPI.setStatus(id, status as ConsultationStatus);
      if (res && res.success) {
        toast.success('Cập nhật trạng thái thành công');
        await loadConsultations();
      } else {
        toast.error(res?.message || 'Cập nhật trạng thái thất bại');
      }
    } catch (e) {
      toast.error((e as Error)?.message || 'Lỗi khi cập nhật trạng thái');
    }
    finally {
      setStatusLoading(prev => ({ ...prev, [id]: false }));
    }
  };

  const handleSendReminder = async (it: ConsultationItem) => {
    const to = it.customerEmail || it.customer?.email || '';
    if (!to) {
      toast.warn('Không có email khách hàng để gửi nhắc.');
      return;
    }
    setSendingReminder(prev => ({ ...prev, [it.id]: true }));
    try {
      // No backend endpoint for consultation reminders; simulate a quick send for UX parity
      await new Promise((res) => setTimeout(res, 500));
      toast.success('Đã gửi nhắc thành công (giả lập)');
    } catch {
      toast.error('Gửi nhắc thất bại');
    } finally {
      setSendingReminder(prev => ({ ...prev, [it.id]: false }));
    }
  };

  const getStatusVariant = (status?: string) => {
    const s = (status || '').toString().toLowerCase();
    if (s === 'confirmed') return 'success' as const;
    if (s === 'pending') return 'warning' as const;
    if (s === 'cancelled') return 'default' as const;
    if (s === 'completed' || s === 'complete') return 'info' as const;
    return 'default' as const;
  };

  const getStatusLabel = (status?: string) => {
    if (!status) return 'UNKNOWN';
    return status.toString().toUpperCase();
  };

  return (
    <div className="w-full space-y-5">

      {/* Header Section */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 flex-shrink-0">
            <MessageSquareHeart className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Lịch hẹn tư vấn</h1>
            <p className="text-slate-500 text-sm mt-0.5">Quản lý, theo dõi và điều phối lịch hẹn tư vấn khách hàng</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadConsultations}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-slate-500" />
            Tải lại
          </button>
          <button
            type="button"
            onClick={openCreateDialog}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Tạo lịch tư vấn
          </button>
        </div>
      </div>

      {/* 4 Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Tổng lịch tư vấn</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{items.length}</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Chờ xác nhận</p>
          <p className="text-2xl font-bold text-amber-600 mt-1 tabular-nums">
            {items.filter(i => String(i.status || '').toUpperCase() === 'PENDING').length}
          </p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Đã xác nhận</p>
          <p className="text-2xl font-bold text-blue-600 mt-1 tabular-nums">
            {items.filter(i => String(i.status || '').toUpperCase() === 'CONFIRMED').length}
          </p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Hoàn thành</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1 tabular-nums">
            {items.filter(i => { const s = String(i.status || '').toUpperCase(); return s === 'COMPLETE' || s === 'COMPLETED'; }).length}
          </p>
        </div>
      </div>

      {/* Filters Section */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-4 space-y-3.5">
        {/* Hàng 1: Tìm kiếm + Lọc nhanh + Đặt lại */}
        <div className="flex flex-wrap items-center gap-2.5">
          <TextField
            sx={{ flex: 1, minWidth: 220, '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}
            size="small"
            placeholder="Tìm kiếm khách hàng, nha sĩ, dịch vụ, ghi chú..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
          {searchBy === 'time' && (
            <>
              <Button
                size="small"
                variant={dateFilter ? 'contained' : 'outlined'}
                startIcon={<CalendarTodayIcon />}
                onClick={(e) => setPickerAnchor(e.currentTarget)}
                sx={{ textTransform: 'none', borderRadius: '10px' }}
              >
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
                        let dateObj: Date;
                        if (newVal instanceof Date) {
                          dateObj = newVal;
                        } else if (typeof newVal === 'object' && newVal !== null && 'toDate' in newVal && typeof (newVal as { toDate?: unknown }).toDate === 'function') {
                          dateObj = (newVal as { toDate: () => Date }).toDate();
                        } else {
                          dateObj = new Date(String(newVal));
                        }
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
                    <Button
                      size="small"
                      onClick={() => {
                        setDateFilter(null);
                        setPickerValue(null);
                        setPickerAnchor(null);
                      }}
                    >
                      Xóa
                    </Button>
                  </Box>
                </Box>
              </Popover>
            </>
          )}
          <ToggleButtonGroup
            size="small"
            value={rangeFilter}
            exclusive
            onChange={(_, v) => {
              if (v) {
                setRangeFilter(v);
                setDateFilter(null);
                setPickerValue(null);
              }
            }}
            sx={{
              display: 'flex',
              gap: 0.5,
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
            <ToggleButton value="week">Tuần</ToggleButton>
            <ToggleButton value="month">Tháng</ToggleButton>
            <ToggleButton value="year">Năm</ToggleButton>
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
              setSortOption('created-desc');
              setRangeFilter('all');
              setDateFilter(null);
              setPickerValue(null);
              setPage(0);
            }}
            sx={{ textTransform: 'none', borderRadius: '10px', borderColor: '#e2e8f0', color: '#475569', py: 0.85 }}
          >
            Đặt lại
          </Button>
        </div>

        {/* Hàng 2: Bộ lọc chi tiết đều nhau */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 pt-3 border-t border-slate-100">
          <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
            <InputLabel>Tìm theo</InputLabel>
            <Select
              label="Tìm theo"
              value={searchBy}
              onChange={(e) => {
                setSearchBy(e.target.value as 'all' | 'customer' | 'dentist' | 'time');
                setPage(0);
              }}
            >
              <MenuItem value="all">Tất cả</MenuItem>
              <MenuItem value="customer">Khách hàng</MenuItem>
              <MenuItem value="dentist">Nha sĩ</MenuItem>
              <MenuItem value="time">Thời gian</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
            <InputLabel>Trạng thái</InputLabel>
            <Select label="Trạng thái" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as string); setPage(0); }}>
              <MenuItem value="">Tất cả</MenuItem>
              <MenuItem value="PENDING">PENDING</MenuItem>
              <MenuItem value="CONFIRMED">CONFIRMED</MenuItem>
              <MenuItem value="COMPLETED">COMPLETED</MenuItem>
              <MenuItem value="CANCELLED">CANCELLED</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
            <InputLabel>Bác sĩ</InputLabel>
            <Select label="Bác sĩ" value={dentistFilter} onChange={(e) => { setDentistFilter(e.target.value as string); setPage(0); }}>
              <MenuItem value="">Tất cả bác sĩ</MenuItem>
              {dentists.map(d => <MenuItem key={d.id} value={String(d.id)}>{d.name}</MenuItem>)}
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
            <InputLabel>Chi nhánh</InputLabel>
            <Select label="Chi nhánh" value={branchFilter} onChange={(e) => { setBranchFilter(e.target.value as string); setPage(0); }}>
              <MenuItem value="">Tất cả chi nhánh</MenuItem>
              {branches.map(b => <MenuItem key={b.id} value={String(b.id)}>{b.name}</MenuItem>)}
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#f8fafc' } }}>
            <InputLabel>Sắp xếp</InputLabel>
            <Select
              label="Sắp xếp"
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value as typeof sortOption);
                setPage(0);
              }}
            >
              <MenuItem value="time-asc">Thời gian sớm → muộn</MenuItem>
              <MenuItem value="time-desc">Thời gian muộn → sớm</MenuItem>
              <MenuItem value="created-desc">Mới tạo → cũ</MenuItem>
              <MenuItem value="created-asc">Cũ → mới tạo</MenuItem>
            </Select>
          </FormControl>
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">

        {/* Error display */}
        {error && (
          <Box sx={{ p: 2, mb: 2 }}>
            <Typography color="error">{error}</Typography>
          </Box>
        )}

        {/* Results */}
        {filtered.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="body1" color="text.secondary">
              Không có lịch hẹn tư vấn nào khớp với bộ lọc hiện tại.
            </Typography>
          </Box>
        ) : isMobile ? (
          // Mobile card view
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {paged.map((it) => (
              <Card key={it.id} variant="outlined" sx={{ cursor: 'pointer' }} onClick={() => openDetailView(it)}>
                <CardContent>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Avatar sx={{ width: 40, height: 40, bgcolor: 'primary.main' }}>
                      <PersonIcon />
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        {it.customerName || it.customer?.fullName || 'Khách vãng lai'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {it.customerPhone || it.customerEmail || ''}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {it.scheduledTime ? new Date(it.scheduledTime).toLocaleString('vi-VN') : ''}
                      </Typography>
                    </Box>
                  </Stack>
                  <Divider sx={{ my: 1 }} />
                  <Stack direction="column" spacing={0.5}>
                    <Typography variant="caption">
                      <strong>Nha sĩ:</strong> {it.dentist?.name || 'Chưa chọn'}
                    </Typography>
                    <Typography variant="caption">
                      <strong>Dịch vụ:</strong> {it.service?.name || 'Chưa chọn'}
                    </Typography>
                    <Typography variant="caption">
                      <strong>Chi nhánh:</strong> {it.branch?.name || 'Chưa chọn'}
                    </Typography>
                    <Typography variant="caption">
                      <strong>Thời lượng:</strong> {it.durationMinutes ? `${it.durationMinutes} phút` : 'Chưa xác định'}
                    </Typography>
                      <Box sx={{ mt: 1 }}>
                        {(() => {
                          const s = String(it.status || '').toUpperCase();
                          const cls = s === 'CONFIRMED'
                            ? 'bg-blue-50 text-blue-700 border-blue-100'
                            : s === 'PENDING'
                              ? 'bg-amber-50 text-amber-700 border-amber-100'
                              : s === 'CANCELLED'
                                ? 'bg-rose-50 text-rose-700 border-rose-100'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-100';
                          const dot = s === 'CONFIRMED' ? 'bg-blue-500' : s === 'PENDING' ? 'bg-amber-500' : s === 'CANCELLED' ? 'bg-rose-500' : 'bg-emerald-500';
                          return (
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                              {getStatusLabel(it.status)}
                            </span>
                          );
                        })()}
                      </Box>
                  </Stack>
                </CardContent>
                <CardActions sx={{ justifyContent: 'flex-end' }}>
                  <Stack direction="row" spacing={0.5}>
                    {((it.status || '').toString().toLowerCase() === 'pending') && (
                      <Tooltip title="Xác nhận">
                        <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleChangeStatus(it.id, 'confirm'); }} disabled={!!statusLoading[it.id]}>
                          {statusLoading[it.id] ? <CircularProgress size={16} /> : <CheckCircleOutlineIcon fontSize="small" color="success" />}
                        </IconButton>
                      </Tooltip>
                    )}

                    {((it.status || '').toString().toLowerCase() === 'confirmed') && (
                      <>
                        <Tooltip title="Hoàn thành">
                          <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleChangeStatus(it.id, 'complete'); }} disabled={!!statusLoading[it.id]}>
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

                    {(it.status && (it.status || '').toString().toLowerCase() !== 'pending') && (
                      <Tooltip title="Đặt lại PENDING">
                        <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleChangeStatus(it.id, 'pending'); }} disabled={!!statusLoading[it.id]}>
                          {statusLoading[it.id] ? <CircularProgress size={16} /> : <ReplayIcon fontSize="small" />}
                        </IconButton>
                      </Tooltip>
                    )}

                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); openEditDialog(it); }}><EditIcon fontSize="small" /></IconButton>
                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleDelete(it.id); }}><DeleteIcon fontSize="small" /></IconButton>
                  </Stack>
                </CardActions>
              </Card>
            ))}
          </Box>
        ) : (
          // Desktop table view
          <Box sx={{ width: '100%', overflowX: 'auto' }} className="border border-slate-200/80 rounded-xl overflow-hidden">
            <TableContainer sx={{ width: '100%' }}>
              <Table sx={{ '& td, & th': { py: 1.75, px: 2, borderColor: '#f1f5f9' } }}>
                <TableHead>
                  <TableRow sx={{ backgroundColor: '#f8fafc' }}>
                    <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Mã</TableCell>
                    <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Khách hàng</TableCell>
                    <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Liên hệ</TableCell>
                    <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Nha sĩ</TableCell>
                    <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Dịch vụ</TableCell>
                    <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Chi nhánh</TableCell>
                    <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Thời gian hẹn</TableCell>
                    <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Thời lượng</TableCell>
                    <TableCell sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Trạng thái</TableCell>
                    <TableCell align="right" sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Hành động</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paged.map((it) => {
                    const createdTs = it.createdAt ? new Date(it.createdAt).getTime() : NaN;
                    const ageMs = Number.isFinite(createdTs) ? now - createdTs : Infinity;
                    const isNew = Number.isFinite(createdTs) && ageMs <= 5 * 60 * 1000;
                    const cname = it.customerName || it.customer?.fullName || 'Khách vãng lai';
                    const st = String(it.status || '').toUpperCase();
                    const statusCls = st === 'CONFIRMED'
                      ? 'bg-blue-50 text-blue-700 border-blue-100'
                      : st === 'PENDING'
                        ? 'bg-amber-50 text-amber-700 border-amber-100'
                        : st === 'CANCELLED'
                          ? 'bg-rose-50 text-rose-700 border-rose-100'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-100';
                    const statusDot = st === 'CONFIRMED' ? 'bg-blue-500' : st === 'PENDING' ? 'bg-amber-500' : st === 'CANCELLED' ? 'bg-rose-500' : 'bg-emerald-500';

                    return (
                      <TableRow
                        key={it.id}
                        hover
                        onClick={() => openDetailView(it)}
                        sx={{ cursor: 'pointer', '&:hover': { backgroundColor: '#f8fafc' } }}
                      >
                        <TableCell sx={{ color: '#64748b', fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>#{it.id}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-full bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center text-xs font-semibold flex-shrink-0">
                              {cname.charAt(0).toUpperCase()}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium text-slate-900 text-sm whitespace-nowrap">{cname}</span>
                              {isNew && <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-100">Mới</span>}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-xs text-slate-700 tabular-nums">{it.customerPhone || it.customer?.phone || '-'}</div>
                          <div className="text-xs text-slate-500 truncate max-w-[160px]">{it.customerEmail || it.customer?.email || ''}</div>
                        </TableCell>
                        <TableCell sx={{ color: '#334155', whiteSpace: 'nowrap' }}>{it.dentist?.name || it.dentistName || '-'}</TableCell>
                        <TableCell sx={{ fontWeight: 500, color: '#0f172a', whiteSpace: 'nowrap' }}>{it.service?.name || '-'}</TableCell>
                        <TableCell>
                          {(it.branch?.name) ? (
                            <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 whitespace-nowrap">
                              {it.branch.name}
                            </span>
                          ) : <span className="text-slate-400">-</span>}
                        </TableCell>
                        <TableCell sx={{ color: '#475569', fontSize: '0.8rem', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                          {it.scheduledTime ? new Date(it.scheduledTime).toLocaleString('vi-VN') : '-'}
                        </TableCell>
                        <TableCell sx={{ color: '#64748b', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{it.durationMinutes} phút</TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusCls}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
                            {getStatusLabel(it.status)}
                          </span>
                        </TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                            {(() => {
                              const _s = (it.status || '').toString().toLowerCase();
                              return _s !== 'complete' && _s !== 'completed';
                            })() && (
                              <>
                                {((it.status || '').toString().toLowerCase() === 'pending') && (
                                  <Tooltip title="Xác nhận">
                                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleChangeStatus(it.id, 'confirm'); }} disabled={!!statusLoading[it.id]}>
                                      {statusLoading[it.id] ? <CircularProgress size={16} /> : <CheckCircleOutlineIcon fontSize="small" color="success" />}
                                    </IconButton>
                                  </Tooltip>
                                )}

                                {((it.status || '').toString().toLowerCase() === 'confirmed') && (
                                  <>
                                    <Tooltip title="Hoàn thành">
                                      <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleChangeStatus(it.id, 'complete'); }} disabled={!!statusLoading[it.id]}>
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

                                {(it.status && (it.status || '').toString().toLowerCase() !== 'pending') && (
                                  <Tooltip title="Đặt lại PENDING">
                                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleChangeStatus(it.id, 'pending'); }} disabled={!!statusLoading[it.id]}>
                                      {statusLoading[it.id] ? <CircularProgress size={16} /> : <ReplayIcon fontSize="small" />}
                                    </IconButton>
                                  </Tooltip>
                                )}

                                <Tooltip title="Chỉnh sửa">
                                  <IconButton size="small" onClick={(e) => { e.stopPropagation(); openEditDialog(it); }}><EditIcon fontSize="small" /></IconButton>
                                </Tooltip>

                                <Tooltip title="Xóa">
                                  <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleDelete(it.id); }}><DeleteIcon fontSize="small" /></IconButton>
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
        )}

        {/* Pagination */}
        <TablePagination
          component="div"
          count={filtered.length}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[5, 10, 25, 50]}
          labelRowsPerPage="Số dòng mỗi trang:"
        />
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="md" fullWidth>
        <DialogTitle>{editMode ? 'Chỉnh sửa lịch hẹn' : 'Tạo lịch hẹn tư vấn'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Khách hàng (có tài khoản)</InputLabel>
                <Select
                  label="Khách hàng (có tài khoản)"
                  value={formData.customerId || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, customerId: e.target.value ? Number(e.target.value) : null })
                  }
                >
                  <MenuItem value="">Không chọn (khách vãng lai)</MenuItem>
                  {users.map((u) => (
                    <MenuItem key={u.id} value={u.id}>
                      {u.fullName} ({u.email})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Tên khách hàng"
                value={formData.customerName}
                onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                placeholder="Nhập tên khách vãng lai"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Số điện thoại"
                value={formData.customerPhone}
                onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Email"
                value={formData.customerEmail}
                onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Nha sĩ</InputLabel>
                <Select
                  label="Nha sĩ"
                  value={formData.dentistId || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, dentistId: e.target.value ? Number(e.target.value) : null })
                  }
                >
                  <MenuItem value="">Không chọn</MenuItem>
                  {dentists.map((d) => (
                    <MenuItem key={d.id} value={d.id}>
                      {d.name} {d.specialization && `(${d.specialization})`}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Phụ tá</InputLabel>
                <Select
                  label="Phụ tá"
                  value={formData.assistantId || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, assistantId: e.target.value ? Number(e.target.value) : null })
                  }
                >
                  <MenuItem value="">Không chọn</MenuItem>
                  {dentists.map((d) => (
                    <MenuItem key={d.id} value={d.id}>
                      {d.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Chi nhánh</InputLabel>
                <Select
                  label="Chi nhánh"
                  value={formData.branchId || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, branchId: e.target.value ? Number(e.target.value) : null })
                  }
                >
                  <MenuItem value="">Không chọn</MenuItem>
                  {branches.map((b) => (
                    <MenuItem key={b.id} value={b.id}>
                      {b.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Dịch vụ</InputLabel>
                <Select
                  label="Dịch vụ"
                  value={formData.serviceId || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, serviceId: e.target.value ? Number(e.target.value) : null })
                  }
                >
                  <MenuItem value="">Không chọn</MenuItem>
                  {services.map((s) => (
                    <MenuItem key={s.id} value={s.id}>
                      {s.name} - {s.price?.toLocaleString()}đ
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Thời gian hẹn"
                type="datetime-local"
                value={formData.scheduledTime || ''}
                onChange={(e) => setFormData({ ...formData, scheduledTime: e.target.value || null })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Thời lượng (phút)"
                type="number"
                value={formData.durationMinutes || ''}
                onChange={(e) => setFormData({ ...formData, durationMinutes: e.target.value ? Number(e.target.value) : null })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                label="Ghi chú"
                multiline
                rows={3}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Trạng thái</InputLabel>
                <Select
                  label="Trạng thái"
                  value={formData.status || 'PENDING'}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value as ConsultationStatus })
                  }
                >
                  <MenuItem value="PENDING">Chờ xử lý</MenuItem>
                  <MenuItem value="CONFIRMED">Xác nhận</MenuItem>
                  <MenuItem value="CANCELLED">Hủy</MenuItem>
                  <MenuItem value="COMPLETED">Hoàn thành</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDialog} disabled={saveLoading}>Hủy</Button>
          <Button variant="contained" onClick={handleSave} disabled={saveLoading}>
            {saveLoading ? <CircularProgress size={20} sx={{ mr: 1 }} /> : null}
            {editMode ? 'Cập nhật' : 'Tạo'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Detail View Dialog */}
      <Dialog
        open={detailOpen}
        onClose={closeDetailView}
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
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-3">
            <Avatar sx={{ bgcolor: '#faf5ff', color: '#9333ea', border: '1px solid #f3e8ff', width: 42, height: 42, fontWeight: 700 }}>
              {(detailItem?.customerName || detailItem?.customer?.fullName || 'K').charAt(0).toUpperCase()}
            </Avatar>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Chi tiết lịch hẹn tư vấn</h3>
              <p className="text-xs text-slate-500 tabular-nums">Mã lịch tư vấn #{detailItem?.id}</p>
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
          {detailItem && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Customer Information */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Thông tin khách hàng</div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Họ tên</span>
                    <span className="font-semibold text-slate-900 text-right">{detailItem.customerName || detailItem.customer?.fullName || 'Khách vãng lai'}</span>
                  </div>
                  <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Số điện thoại</span>
                    <span className="text-slate-700 tabular-nums text-right">{detailItem.customerPhone || detailItem.customer?.phone || '-'}</span>
                  </div>
                  <div className="flex justify-between gap-2 py-1">
                    <span className="text-slate-500">Email</span>
                    <span className="text-slate-700 text-right break-all">{detailItem.customerEmail || detailItem.customer?.email || '-'}</span>
                  </div>
                </div>
              </div>

              {/* Medical Staff */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Đội ngũ y tế</div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center gap-2 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Nha sĩ phụ trách</span>
                    <div className="text-right">
                      <div className="font-semibold text-slate-900">{detailItem.dentist?.name || 'Chưa chọn'}</div>
                      {detailItem.dentist?.specialization && (
                        <div className="text-xs text-blue-600">{detailItem.dentist.specialization}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex justify-between gap-2 py-1">
                    <span className="text-slate-500">Phụ tá</span>
                    <span className="text-slate-700 text-right">{detailItem.assistant?.name || '-'}</span>
                  </div>
                </div>
              </div>

              {/* Service & Branch */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Dịch vụ & Cơ sở</div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Dịch vụ</span>
                    <span className="font-semibold text-slate-900 text-right">{detailItem.service?.name || 'Chưa chọn'}</span>
                  </div>
                  {detailItem.service?.price && (
                    <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                      <span className="text-slate-500">Giá tham khảo</span>
                      <span className="font-semibold text-emerald-600 tabular-nums text-right">{detailItem.service.price.toLocaleString('vi-VN')} đ</span>
                    </div>
                  )}
                  <div className="flex justify-between gap-2 py-1">
                    <span className="text-slate-500">Chi nhánh</span>
                    <span className="text-slate-700 text-right">{detailItem.branch?.name || 'Chưa chọn'}</span>
                  </div>
                </div>
              </div>

              {/* Time & Status */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Thời gian & Trạng thái</div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Ngày & giờ</span>
                    <span className="font-medium text-slate-900 tabular-nums text-right">
                      {detailItem.scheduledTime ? new Date(detailItem.scheduledTime).toLocaleString('vi-VN') : 'Chưa xác định'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Thời lượng</span>
                    <span className="text-slate-700 tabular-nums text-right">{detailItem.durationMinutes ? `${detailItem.durationMinutes} phút` : '-'}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-1">
                    <span className="text-slate-500">Trạng thái</span>
                    {(() => {
                      const st = String(detailItem.status || '').toUpperCase();
                      const cls = st === 'CONFIRMED'
                        ? 'bg-blue-50 text-blue-700 border-blue-100'
                        : st === 'PENDING'
                          ? 'bg-amber-50 text-amber-700 border-amber-100'
                          : st === 'CANCELLED'
                            ? 'bg-rose-50 text-rose-700 border-rose-100'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-100';
                      const dot = st === 'CONFIRMED' ? 'bg-blue-500' : st === 'PENDING' ? 'bg-amber-500' : st === 'CANCELLED' ? 'bg-rose-500' : 'bg-emerald-500';
                      return (
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                          {getStatusLabel(detailItem.status)}
                        </span>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {detailItem.notes && (
                <div className="md:col-span-2 bg-white border border-slate-200/80 rounded-xl p-4 space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Ghi chú</div>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{detailItem.notes}</p>
                </div>
              )}

              <div className="md:col-span-2 flex flex-wrap justify-between gap-2 text-xs text-slate-400 px-1 pt-1 tabular-nums">
                <span>Ngày tạo: {detailItem.createdAt ? new Date(detailItem.createdAt).toLocaleString('vi-VN') : '-'}</span>
                <span>Cập nhật: {detailItem.updatedAt ? new Date(detailItem.updatedAt).toLocaleString('vi-VN') : '-'}</span>
              </div>
            </div>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc', flexWrap: 'wrap', gap: 1 }}>
          <Button onClick={closeDetailView} variant="outlined">
            Đóng
          </Button>
          
          {/* Status action buttons */}
          <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
            {detailItem?.status !== 'CONFIRMED' && (
              <Button
                size="small"
                variant="outlined"
                onClick={async () => {
                  const id = detailItem!.id;
                  setStatusLoading(prev => ({ ...prev, [id]: true }));
                  try {
                    const res = await ConsultationAPI.confirm(id);
                    if (res?.success) {
                      toast.success('Xác nhận thành công');
                      await loadConsultations();
                      closeDetailView();
                    } else {
                      toast.error(res?.message || 'Xác nhận thất bại');
                    }
                  } catch (e) {
                    toast.error((e as Error)?.message || 'Lỗi');
                  } finally {
                    setStatusLoading(prev => ({ ...prev, [id]: false }));
                  }
                }}
                sx={{ color: '#60a5fa', borderColor: '#60a5fa' }}
                disabled={!!statusLoading[detailItem?.id ?? -1]}
              >
                {statusLoading[detailItem?.id ?? -1] ? <CircularProgress size={16} sx={{ mr: 1 }} /> : null}
                Xác nhận
              </Button>
            )}
            
            {detailItem?.status !== 'COMPLETED' && (
              <Button
                size="small"
                variant="outlined"
                onClick={async () => {
                  const id = detailItem!.id;
                  setStatusLoading(prev => ({ ...prev, [id]: true }));
                  try {
                    const res = await ConsultationAPI.complete(id);
                    if (res?.success) {
                      toast.success('Hoàn thành thành công');
                      await loadConsultations();
                      closeDetailView();
                    } else {
                      toast.error(res?.message || 'Hoàn thành thất bại');
                    }
                  } catch (e) {
                    toast.error((e as Error)?.message || 'Lỗi');
                  } finally {
                    setStatusLoading(prev => ({ ...prev, [id]: false }));
                  }
                }}
                sx={{ color: '#4ade80', borderColor: '#4ade80' }}
                disabled={!!statusLoading[detailItem?.id ?? -1]}
              >
                {statusLoading[detailItem?.id ?? -1] ? <CircularProgress size={16} sx={{ mr: 1 }} /> : null}
                Hoàn thành
              </Button>
            )}
            
            {detailItem?.status !== 'CANCELLED' && (
              <Button
                size="small"
                variant="outlined"
                onClick={async () => {
                  const id = detailItem!.id;
                  setStatusLoading(prev => ({ ...prev, [id]: true }));
                  try {
                    const res = await ConsultationAPI.cancel(id);
                    if (res?.success) {
                      toast.success('Hủy thành công');
                      await loadConsultations();
                      closeDetailView();
                    } else {
                      toast.error(res?.message || 'Hủy thất bại');
                    }
                  } catch (e) {
                    toast.error((e as Error)?.message || 'Lỗi');
                  } finally {
                    setStatusLoading(prev => ({ ...prev, [id]: false }));
                  }
                }}
                sx={{ color: '#ef4444', borderColor: '#ef4444' }}
                disabled={!!statusLoading[detailItem?.id ?? -1]}
              >
                {statusLoading[detailItem?.id ?? -1] ? <CircularProgress size={16} sx={{ mr: 1 }} /> : null}
                Hủy
              </Button>
            )}
          </Box>
          
          <Button
            variant="contained"
            startIcon={<EditIcon />}
            onClick={() => {
              if (detailItem) {
                closeDetailView();
                openEditDialog(detailItem);
              }
            }}
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #5568d3 0%, #6a3f8f 100%)',
              }
            }}
          >
            Chỉnh sửa
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle>Xác nhận xóa</DialogTitle>
        <DialogContent>
          <Typography>Bạn có chắc chắn muốn xóa lịch hẹn này không?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)} disabled={deleteLoading}>Hủy</Button>
          <Button variant="contained" color="error" onClick={doDelete} disabled={deleteLoading}>
            {deleteLoading ? <CircularProgress size={20} sx={{ mr: 1 }} /> : null}
            Xóa
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

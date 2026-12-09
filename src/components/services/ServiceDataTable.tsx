import { Box, Button, TextField, InputAdornment, Tooltip } from "@mui/material";
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { IconButton } from "@mui/material";
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import React from 'react';
import { Layers, Banknote, Clock } from 'lucide-react';
import { ServiceAPI, type ServiceItem } from "../../services/service";
import { ServiceModal } from "./ServiceModal";

const nfVND = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });

// columns will be defined inside component to access handlers

interface ServiceDataTableProps {
  onAddService: () => void;
  reloadKey?: number;
  /** optional category filter id (string). when provided and not 'all', rows will be filtered by category */
  categoryFilter?: string;
  isAdmin?: boolean;
}

export function ServiceDataTable({ onAddService, reloadKey, categoryFilter, isAdmin = false }: ServiceDataTableProps) {
  const [rows, setRows] = React.useState<ServiceItem[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [deletingId, setDeletingId] = React.useState<number | null>(null);
  const [search, setSearch] = React.useState<string>("");
  const [priceRange, setPriceRange] = React.useState<'all' | 'under1m' | '1mto5m' | 'over5m'>('all');
  const [sortBy, setSortBy] = React.useState<'default' | 'priceAsc' | 'priceDesc' | 'durationDesc'>('default');
  const [editOpen, setEditOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ServiceItem | null>(null);

  React.useEffect(() => {
    let mounted = true;
    setLoading(true);
    ServiceAPI.getServices()
      .then(res => {
        if (!mounted) return;
        if (res.success && Array.isArray(res.data)) {
          setRows(res.data);
        } else {
          setRows([]);
          // optional: toast here if desired
        }
      })
      .catch(() => {
        if (mounted) setRows([]);
      })
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [reloadKey]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    let temp = rows;
    // apply category filter if provided and not 'all'
    if (categoryFilter && categoryFilter !== 'all') {
      temp = temp.filter(r => {
        // support several possible shapes without using `any`
        const rowObj = r as unknown as Record<string, unknown>;
        let cat: unknown = null;
        if ('categoryId' in rowObj) cat = rowObj['categoryId'];
        else if (rowObj['category'] && typeof rowObj['category'] === 'object') {
          const catObj = rowObj['category'] as Record<string, unknown>;
          if ('id' in catObj) cat = catObj['id'];
          else cat = rowObj['category'];
        } else {
          cat = rowObj['category'];
        }
        if (cat == null) return false;
        return String(cat) === String(categoryFilter);
      });
    }
    if (q) {
      temp = temp.filter(r =>
        r.name.toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q)
      );
    }
    if (priceRange !== 'all') {
      temp = temp.filter(r => {
        const p = Number(r.price ?? 0);
        if (priceRange === 'under1m') return p < 1000000;
        if (priceRange === '1mto5m') return p >= 1000000 && p <= 5000000;
        return p > 5000000;
      });
    }
    if (sortBy !== 'default') {
      temp = temp.slice().sort((a, b) => {
        if (sortBy === 'priceAsc') return (a.price || 0) - (b.price || 0);
        if (sortBy === 'priceDesc') return (b.price || 0) - (a.price || 0);
        return (b.durationMinutes || 0) - (a.durationMinutes || 0);
      });
    }
    return temp;
  }, [rows, search, categoryFilter, priceRange, sortBy]);

  const handleDelete = React.useCallback(async (id: number) => {
    if (!window.confirm('Bạn chắc chắn muốn xóa dịch vụ này?')) return;
    setDeletingId(id);
    try {
      const res = await ServiceAPI.deleteService(id);
      if (res.success) {
        setRows(prev => prev.filter(r => r.id !== id));
        toast.success('Đã xóa dịch vụ');
      } else {
        const msg = (res.message || '').toString();
        const friendly = (() => {
          const lower = msg.toLowerCase();
          if (
            lower.includes('foreign key constraint') ||
            lower.includes('cannot delete or update a parent row') ||
            lower.includes('constraint fails') ||
            (lower.includes('appointments') && lower.includes('service'))
          ) {
            return 'Không thể xóa dịch vụ vì đang được sử dụng trong lịch hẹn hoặc dữ liệu liên quan. Vui lòng xóa/cập nhật dữ liệu liên quan trước.';
          }
          return msg || 'Xóa thất bại';
        })();
        toast.error(friendly);
      }
    } catch {
      toast.error('Lỗi hệ thống hoặc mạng');
    } finally {
      setDeletingId(null);
    }
  }, []);

  const columns = React.useMemo((): GridColDef[] => [
    { field: 'id', headerName: '#', width: 70 },
    {
      field: 'name',
      headerName: 'Dịch vụ',
      flex: 1,
      minWidth: 200,
      renderCell: (params) => (
        <span className="font-medium text-slate-800">{params.row.name}</span>
      )
    },
    {
      field: 'price',
      headerName: 'Đơn giá',
      width: 160,
      renderCell: (params) => {
        const v = typeof params.row.price === 'number' ? params.row.price : Number(params.row.price ?? 0);
        return <span className="font-semibold text-slate-900 tabular-nums">{nfVND.format(isNaN(v) ? 0 : v)}</span>;
      }
    },
    {
      field: 'durationMinutes',
      headerName: 'Thời lượng',
      width: 135,
      renderCell: (params) => (
        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100 tabular-nums">
          {params.row.durationMinutes ?? 0} phút
        </span>
      )
    },
    {
      field: 'description',
      headerName: 'Mô tả',
      flex: 1.2,
      minWidth: 220,
      renderCell: (params) => (
        <span className="text-slate-500 text-sm truncate">{params.row.description}</span>
      )
    },
    {
      field: 'actions', headerName: 'Xử lý', width: 120, sortable: false,
      renderCell: (params) => (
        <Box>
          <Tooltip title={isAdmin ? "Sửa" : "Bạn không có quyền sửa dịch vụ"}>
            <span>
              <IconButton
                size="small"
                aria-label="edit"
                onClick={() => { setEditing(params.row as ServiceItem); setEditOpen(true); }}
                disabled={!isAdmin}
              >
                <EditIcon />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={isAdmin ? "Xóa" : "Bạn không có quyền xóa dịch vụ "}>
            <span>
              <IconButton
                size="small"
                aria-label="delete"
                onClick={() => handleDelete(params.row.id as number)}
                disabled={deletingId === params.row.id || !isAdmin}
              >
                <DeleteIcon />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      )
    }
  ], [deletingId, handleDelete, isAdmin]);

  const summary = React.useMemo(() => {
    const count = filtered.length;
    if (!count) return { count: 0, avgPrice: 0, avgDuration: 0 };
    const totalPrice = filtered.reduce((s, r) => s + Number(r.price ?? 0), 0);
    const totalDuration = filtered.reduce((s, r) => s + Number(r.durationMinutes ?? 0), 0);
    return {
      count,
      avgPrice: Math.round(totalPrice / count),
      avgDuration: Math.round(totalDuration / count),
    };
  }, [filtered]);

  return (
    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {/* 3 Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Tổng dịch vụ</p>
              <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">{summary.count}</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Đơn giá trung bình</p>
              <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">{nfVND.format(summary.avgPrice)}</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <Banknote className="w-4 h-4" />
            </div>
          </div>
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Thời lượng trung bình</p>
              <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">{summary.avgDuration} phút</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Toolbar và Filters */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-4 flex flex-wrap items-center gap-3">
            <TextField
              variant="outlined"
              size="small"
              placeholder="Tìm kiếm tên hoặc mô tả dịch vụ..."
              sx={{
                flex: 1,
                minWidth: 220,
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  backgroundColor: '#f8fafc',
                }
              }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{ startAdornment: (<InputAdornment position="start"><SearchIcon fontSize="small" className="text-slate-400" /></InputAdornment>) }}
            />
            <select
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value as 'all' | 'under1m' | '1mto5m' | 'over5m')}
              className="border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            >
              <option value="all">Tất cả mức giá</option>
              <option value="under1m">Dưới 1 triệu</option>
              <option value="1mto5m">1 - 5 triệu</option>
              <option value="over5m">Trên 5 triệu</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'default' | 'priceAsc' | 'priceDesc' | 'durationDesc')}
              className="border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            >
              <option value="default">Sắp xếp: Mặc định</option>
              <option value="priceAsc">Giá: Thấp đến cao</option>
              <option value="priceDesc">Giá: Cao đến thấp</option>
              <option value="durationDesc">Thời lượng lâu nhất</option>
            </select>
            <Button
              variant="outlined"
              onClick={() => { setSearch(""); setPriceRange('all'); setSortBy('default'); }}
              sx={{
                textTransform: 'none',
                fontWeight: 500,
                borderRadius: '10px',
                borderColor: '#e2e8f0',
                color: '#475569',
                '&:hover': { borderColor: '#cbd5e1', backgroundColor: '#f8fafc' }
              }}
            >
              Đặt lại
            </Button>
            <Tooltip title={isAdmin ? "Thêm dịch vụ mới" : "Bạn không có quyền thêm dịch vụ"}>
              <span>
                <Button
                  variant="contained"
                  disableElevation
                  onClick={onAddService}
                  disabled={!isAdmin}
                  sx={{
                    backgroundColor: '#0f172a',
                    '&:hover': { backgroundColor: '#1e293b' },
                    textTransform: 'none',
                    fontWeight: 600,
                    borderRadius: '10px',
                    px: 2.5
                  }}
                >
                  + Thêm dịch vụ
                </Button>
              </span>
            </Tooltip>
        </div>
        {/* Bảng dữ liệu */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
          <DataGrid
            rows={filtered}
            columns={columns}
            checkboxSelection
            autoHeight
            pageSizeOptions={[5, 10, 25, 50]}
            initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
            rowHeight={60}
            loading={loading}
            getRowId={(r) => r.id}
            sx={{
              border: 'none',
              '& .MuiDataGrid-columnHeaders': {
                backgroundColor: '#f8fafc',
                color: '#475569',
                fontSize: '0.75rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                borderBottom: '1px solid #e2e8f0',
              },
              '& .MuiDataGrid-cell': {
                borderBottom: '1px solid #f1f5f9',
                display: 'flex',
                alignItems: 'center',
              },
              '& .MuiDataGrid-row:hover': {
                backgroundColor: '#f8fafc',
              },
            }}
          />
          {editing && (
            <ServiceModal
              open={editOpen}
              onClose={() => setEditOpen(false)}
              initialData={editing}
              onSaved={(updated) => {
                setRows(prev => prev.map(r => r.id === updated.id ? updated : r));
                setEditOpen(false);
              }}
            />
          )}
        </div>
    </Box>
  );
}
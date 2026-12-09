import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  TextField,
  Typography,
  MenuItem,
  Select,
  InputLabel,
  FormControl
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { TicketPercent, Plus, Download, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import DiscountsAPI, { type Discount } from '../../services/discounts';
import { DataGrid, GridColDef, GridRenderCellParams } from '@mui/x-data-grid';

export default function DiscountsPage() {
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<Discount> | null>(null);
  const [filterText, setFilterText] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | string>('ALL');
  const [selectionModel, setSelectionModel] = useState<number[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmIds, setConfirmIds] = useState<number[]>([]);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await DiscountsAPI.getAll();
      if (res && res.success) setDiscounts(res.data || []);
      else toast.error(res.message || 'Không thể tải danh sách');
    } catch {
      toast.error('Lỗi khi tải danh sách');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing({ name: '', code: '', percent: undefined, amount: undefined, status: 'ACTIVE' });
    setOpen(true);
  };

  const openEdit = (d: Discount) => {
    setEditing({ ...d });
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setEditing(null);
  };

  const save = async () => {
    if (!editing) return;
    // validation: name required and at least percent or amount
    if (!editing.name || editing.name.trim().length === 0) {
      toast.error('Vui lòng nhập tên mã giảm giá');
      return;
    }
    const hasPercent = typeof editing.percent === 'number' && !Number.isNaN(editing.percent) && editing.percent! > 0;
    const hasAmount = typeof editing.amount === 'number' && !Number.isNaN(editing.amount) && editing.amount! > 0;
    if (!hasPercent && !hasAmount) {
      toast.error('Phải cung cấp percent hoặc amount');
      return;
    }

    try {
      if (editing.id) {
        const res = await DiscountsAPI.update(editing.id, editing as Partial<Discount>);
        if (res && res.success) {
          toast.success('Cập nhật thành công');
          await load();
          close();
        } else {
          toast.error(res.message || 'Cập nhật thất bại');
        }
      } else {
        const payload = { ...editing } as Partial<Discount>;
        const res = await DiscountsAPI.create(payload);
        if (res && res.success) {
          toast.success('Tạo mã giảm giá thành công');
          await load();
          close();
        } else {
          toast.error(res.message || 'Tạo thất bại');
        }
      }
    } catch {
      toast.error('Lỗi khi lưu mã giảm giá');
    }
  };

  // open confirmation dialog for delete (accepts single id or multiple)
  const openDeleteConfirm = (ids: number[]) => {
    setConfirmIds(ids);
    setConfirmOpen(true);
  };

  const doDelete = async (id?: number) => {
    if (!id) return openDeleteConfirm([]);
    openDeleteConfirm([id]);
  };

  const handleConfirmDelete = async () => {
    if (confirmIds.length === 0 && selectionModel.length === 0) {
      setConfirmOpen(false);
      return;
    }
    const idsToDelete = confirmIds.length > 0 ? confirmIds : selectionModel;
    setConfirmLoading(true);
    try {
      // delete sequentially to show clearer errors
      for (const id of idsToDelete) {
        const res = await DiscountsAPI.delete(id);
        if (!res || !res.success) {
          toast.error(`Xóa ${id} thất bại: ${res?.message || 'Lỗi'}`);
        }
      }
      toast.success('Xóa hoàn tất');
      setSelectionModel([]);
      await load();
    } catch {
      toast.error('Lỗi khi xóa');
    } finally {
      setConfirmLoading(false);
      setConfirmOpen(false);
      setConfirmIds([]);
    }
  };

  // export currently visible rows (or selected rows) to CSV
  const exportCsv = () => {
    const visible = discounts.filter(d => {
      const t = filterText.trim().toLowerCase();
      if (t) {
        if (!d.name?.toLowerCase().includes(t) && !(d.code || '').toLowerCase().includes(t)) return false;
      }
      if (filterStatus !== 'ALL' && String(d.status || '').toUpperCase() !== String(filterStatus).toUpperCase()) return false;
      return true;
    });
    const rows = selectionModel.length > 0 ? visible.filter(v => selectionModel.includes(v.id)) : visible;
    if (!rows || rows.length === 0) {
      toast.info('Không có dữ liệu để xuất');
      return;
    }
    const header = ['id', 'code', 'name', 'percent', 'amount', 'expiresAt', 'status'];
    const lines = [header.join(',')];
    for (const r of rows) {
      const line = [
        r.id,
        `"${(r.code || '').replace(/"/g, '""')}"`,
        `"${(r.name || '').replace(/"/g, '""')}"`,
        r.percent ?? '',
        r.amount ?? '',
        r.expiresAt ?? '',
        r.status ?? ''
      ].join(',');
      lines.push(line);
    }
    const csv = lines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `discounts-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const filteredDiscounts = discounts.filter(d => {
    const t = filterText.trim().toLowerCase();
    if (t) {
      if (!d.name?.toLowerCase().includes(t) && !(d.code || '').toLowerCase().includes(t)) return false;
    }
    if (filterStatus !== 'ALL' && String(d.status || '').toUpperCase() !== String(filterStatus).toUpperCase()) return false;
    return true;
  });

  const activeCount = discounts.filter(d => String(d.status || '').toUpperCase() === 'ACTIVE').length;
  const inactiveOrExpiredCount = discounts.length - activeCount;

  return (
    <div className="w-full space-y-5">
      {/* Header Section */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
            <TicketPercent className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Quản lý mã giảm giá</h1>
            <p className="text-slate-500 text-sm mt-0.5">Thiết lập chương trình khuyến mãi, voucher và theo dõi hiệu lực</p>
          </div>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-medium shadow-sm transition-colors self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          Tạo mã mới
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Tổng mã giảm giá</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{discounts.length}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Đang hoạt động</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{activeCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Ngừng / Hết hạn</div>
          <div className="text-2xl font-bold text-slate-700 mt-1 tabular-nums">{inactiveOrExpiredCount}</div>
        </div>
      </div>

      {/* Filter & Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
            <input
              type="text"
              placeholder="Tìm theo tên hoặc mã code..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              className="border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-700 w-full sm:w-64 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
            />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="INACTIVE">Tạm ngừng</option>
              <option value="EXPIRED">Đã hết hạn</option>
            </select>
            {(filterText || filterStatus !== 'ALL') && (
              <button
                type="button"
                onClick={() => { setFilterText(''); setFilterStatus('ALL'); }}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
              >
                Đặt lại
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-medium transition"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              Xuất CSV
            </button>
            <button
              type="button"
              disabled={selectionModel.length === 0}
              onClick={() => openDeleteConfirm(selectionModel)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 hover:bg-rose-100 disabled:opacity-45 disabled:pointer-events-none text-rose-600 border border-rose-200/80 rounded-xl text-xs font-medium transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Xóa chọn {selectionModel.length > 0 ? `(${selectionModel.length})` : ''}
            </button>
          </div>
        </div>

        <Box sx={{ height: 460, width: '100%' }}>
          <DataGrid
            rows={filteredDiscounts}
            columns={[
              {
                field: 'code',
                headerName: 'Mã code',
                width: 150,
                renderCell: (params: GridRenderCellParams) => (
                  <span className="inline-flex px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-800 font-mono text-xs font-semibold">
                    {params.value || '-'}
                  </span>
                )
              } as GridColDef,
              { field: 'name', headerName: 'Tên chương trình', flex: 1, minWidth: 180 } as GridColDef,
              {
                field: 'percent',
                headerName: 'Giảm (%)',
                width: 110,
                renderCell: (params: GridRenderCellParams) => (
                  <span className="tabular-nums font-medium text-slate-700">
                    {params.value != null ? `${params.value}%` : '-'}
                  </span>
                )
              } as GridColDef,
              {
                field: 'amount',
                headerName: 'Giảm (VNĐ)',
                width: 140,
                renderCell: (params: GridRenderCellParams) => (
                  <span className="tabular-nums font-medium text-slate-700">
                    {params.value != null ? `${Number(params.value).toLocaleString('vi-VN')} đ` : '-'}
                  </span>
                )
              } as GridColDef,
              {
                field: 'expiresAt',
                headerName: 'Hết hạn',
                width: 180,
                renderCell: (params: GridRenderCellParams) => (
                  <span className="tabular-nums text-slate-500 text-xs">
                    {params.value ? new Date(String(params.value)).toLocaleString('vi-VN') : '-'}
                  </span>
                )
              } as GridColDef,
              {
                field: 'status',
                headerName: 'Trạng thái',
                width: 150,
                renderCell: (params: GridRenderCellParams) => {
                  const v = String(params.value || '').toUpperCase();
                  const cls = v === 'ACTIVE'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                    : v === 'EXPIRED'
                      ? 'bg-rose-50 text-rose-700 border-rose-100'
                      : 'bg-slate-100 text-slate-600 border-slate-200';
                  const dot = v === 'ACTIVE' ? 'bg-emerald-500' : v === 'EXPIRED' ? 'bg-rose-500' : 'bg-slate-400';
                  const label = v === 'ACTIVE' ? 'Hoạt động' : v === 'EXPIRED' ? 'Hết hạn' : 'Tạm ngừng';
                  return (
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                      {label}
                    </span>
                  );
                }
              } as GridColDef,
              {
                field: 'actions',
                headerName: 'Hành động',
                width: 110,
                sortable: false,
                filterable: false,
                align: 'right',
                headerAlign: 'right',
                renderCell: (params: GridRenderCellParams) => {
                  const row = params.row as Discount;
                  return (
                    <div className="flex items-center justify-end gap-1">
                      <IconButton size="small" onClick={() => openEdit(row)} title="Chỉnh sửa">
                        <EditIcon fontSize="small" className="text-slate-400 hover:text-blue-600" />
                      </IconButton>
                      <IconButton size="small" onClick={() => doDelete(row.id)} title="Xóa">
                        <DeleteIcon fontSize="small" className="text-slate-400 hover:text-rose-600" />
                      </IconButton>
                    </div>
                  );
                }
              } as GridColDef
            ]}
            pageSizeOptions={[5, 10, 25, 50]}
            initialState={{ pagination: { paginationModel: { pageSize: 10, page: 0 } } }}
            pagination
            loading={loading}
            checkboxSelection
            rowSelectionModel={selectionModel}
            onRowSelectionModelChange={(newModel) => setSelectionModel(newModel as number[])}
            disableRowSelectionOnClick
            sx={{
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              fontFamily: 'inherit',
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
              '& .MuiDataGrid-footerContainer': {
                borderTop: '1px solid #e2e8f0',
              },
            }}
          />
        </Box>
      </div>

      {/* Confirmation dialog for deletes */}
      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0', minWidth: 340 } }}
      >
        <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Xác nhận xóa</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: '#475569' }}>
            Bạn có chắc muốn xóa <strong>{confirmIds.length > 0 ? confirmIds.length : selectionModel.length}</strong> mã giảm giá đã chọn?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
          <Button onClick={() => setConfirmOpen(false)} sx={{ textTransform: 'none', color: '#475569' }}>Hủy</Button>
          <Button color="error" variant="contained" onClick={handleConfirmDelete} disabled={confirmLoading} sx={{ textTransform: 'none', borderRadius: 2 }}>
            {confirmLoading ? 'Đang xóa...' : 'Xóa'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={open}
        onClose={close}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0' } }}
      >
        <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>
          {editing?.id ? 'Chỉnh sửa mã giảm giá' : 'Tạo mã giảm giá mới'}
        </DialogTitle>
        <DialogContent dividers sx={{ borderColor: '#f1f5f9' }}>
          <Box sx={{ mt: 0.5 }}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField fullWidth size="small" label="Tên chương trình" value={editing?.name || ''} onChange={(e) => setEditing(s => ({ ...(s || {}), name: e.target.value }))} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Mã (code)" value={editing?.code || ''} onChange={(e) => setEditing(s => ({ ...(s || {}), code: e.target.value }))} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" type="number" label="Percent (%)" value={editing?.percent ?? ''} onChange={(e) => setEditing(s => ({ ...(s || {}), percent: e.target.value === '' ? undefined : Number(e.target.value) }))} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" type="number" label="Amount (VND)" value={editing?.amount ?? ''} onChange={(e) => setEditing(s => ({ ...(s || {}), amount: e.target.value === '' ? undefined : Number(e.target.value) }))} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Hết hạn" type="datetime-local" value={editing?.expiresAt ? new Date(editing.expiresAt).toISOString().slice(0, 16) : ''} onChange={(e) => setEditing(s => ({ ...(s || {}), expiresAt: e.target.value ? new Date(e.target.value).toISOString() : undefined }))} InputLabelProps={{ shrink: true }} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth size="small">
                  <InputLabel id="status-label">Trạng thái</InputLabel>
                  <Select labelId="status-label" label="Trạng thái" value={editing?.status || 'ACTIVE'} onChange={(e) => setEditing(s => ({ ...(s || {}), status: String(e.target.value) }))}>
                    <MenuItem value="ACTIVE">Hoạt động (ACTIVE)</MenuItem>
                    <MenuItem value="INACTIVE">Tạm ngừng (INACTIVE)</MenuItem>
                    <MenuItem value="EXPIRED">Hết hạn (EXPIRED)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
          <Button onClick={close} sx={{ textTransform: 'none', color: '#475569' }}>Hủy</Button>
          <Button variant="contained" onClick={save} sx={{ textTransform: 'none', borderRadius: 2, bgcolor: '#0f172a', '&:hover': { bgcolor: '#1e293b' } }}>
            {editing?.id ? 'Lưu thay đổi' : 'Tạo mã'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

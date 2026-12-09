import { useEffect, useState, useRef } from 'react';
import { Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, Table, TableBody, TableCell, TableHead, TableRow, TablePagination, TextField, Typography } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { Truck, Plus, Download } from 'lucide-react';
import { SupplierAPI, Supplier } from '@/services/supplier';
import { toast } from 'react-toastify';
import ExcelJS from 'exceljs';

export default function SupplierList() {
  const [loading, setLoading] = useState(false);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<Partial<Supplier>>({ code: '', name: '' });
  const [selectedDetails, setSelectedDetails] = useState<Supplier | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState<Supplier | null>(null);
  // refs to manage pending optimistic deletes with undo
  const pendingDeletedRef = useRef<Record<number, Supplier>>({});
  const pendingTimersRef = useRef<Record<number, number>>({});
  const toastIdMapRef = useRef<Record<number, number>>({});
  // advanced UI state
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [sortBy, setSortBy] = useState<'name'|'code'|'id'>('name');
  const [sortDir, setSortDir] = useState<'asc'|'desc'>('asc');

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    const res = await SupplierAPI.getAll();
    if (res.success) setSuppliers(res.data || []);
    else toast.error(res.message || 'Lỗi khi tải nhà cung cấp');
    setLoading(false);
  };

  // True .xlsx export using ExcelJS for reliable styling
  const exportXlsx = async () => {
    try {
      const rows = filteredSorted;
      if (!rows.length) { toast.info('Không có dữ liệu để xuất'); return; }

      const headerCols = [
        { key: 'id', label: 'ID' },
        { key: 'code', label: 'Mã' },
        { key: 'name', label: 'Tên' },
        { key: 'phone', label: 'SĐT' },
        { key: 'representative', label: 'Người đại diện' },
        { key: 'email', label: 'Email' },
        { key: 'address', label: 'Địa chỉ' }
      ];

      const now = new Date();
      const exportedAt = now.toISOString().replace('T', ' ').slice(0, 19);
      const reportTitle = 'BÁO CÁO: DANH SÁCH NHÀ CUNG CẤP';

      const totalSuppliers = rows.length;
      const withPhone = rows.filter(r => (r.phone || '').toString().trim() !== '').length;
      const withEmail = rows.filter(r => (r.email || '').toString().trim() !== '').length;
      const withAddress = rows.filter(r => (r.address || '').toString().trim() !== '').length;

      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Suppliers');

      // Column definitions and widths
      sheet.columns = headerCols.map(h => ({ header: h.label, key: h.key, width: 25 }));

      // Title (merged across columns)
      const lastCol = headerCols.length;
      sheet.mergeCells(1, 1, 1, lastCol);
      const titleCell = sheet.getCell('A1');
      titleCell.value = reportTitle;
      titleCell.font = { name: 'Arial', size: 14, bold: true };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

      // Metadata: company, timestamp, filters, summary
      const companyName = 'NHAKHOA CRM';
      sheet.getCell('A2').value = 'Đơn vị';
      sheet.getCell('B2').value = companyName;
      sheet.getCell('A3').value = 'Thời gian xuất';
      sheet.getCell('B3').value = exportedAt;
      sheet.getCell('A4').value = 'Bộ lọc';
      sheet.getCell('B4').value = query || 'Tất cả';
      sheet.getCell('A5').value = 'Tổng số nhà cung cấp';
      sheet.getCell('B5').value = totalSuppliers;
      sheet.getCell('A6').value = 'Có SĐT';
      sheet.getCell('B6').value = withPhone;
      sheet.getCell('C6').value = 'Có Email';
      sheet.getCell('D6').value = withEmail;
      sheet.getCell('E6').value = 'Có địa chỉ';
      sheet.getCell('F6').value = withAddress;

      // Header row start at row 8 (leave a blank row between meta and table)
      const headerRowNumber = 8;
      const headerRow = sheet.getRow(headerRowNumber);
      headerCols.forEach((h, idx) => {
        const cell = headerRow.getCell(idx + 1);
        cell.value = h.label;
        cell.font = { bold: true, name: 'Arial', size: 11 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E1F2' } } as ExcelJS.Fill;
        cell.alignment = { horizontal: 'center', vertical: 'middle' } as Partial<ExcelJS.Alignment>;
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        } as Partial<ExcelJS.Borders>;
      });
      headerRow.height = 20;

      // Freeze header rows so header is always visible
      sheet.views = [{ state: 'frozen', ySplit: headerRowNumber }];

      // Add data rows after header with alternating row shading and wrapped address
      let rowIndex = headerRowNumber + 1;
      rows.forEach((r, idx) => {
        const rec = r as unknown as Record<string, unknown>;
        const row = sheet.getRow(rowIndex);
        headerCols.forEach((h, ci) => {
          const val = rec[h.key] as string | number | null | undefined;
          const cell = row.getCell(ci + 1);
          cell.value = (val ?? '') as string | number;
          // wrap address column
          if (h.key === 'address') cell.alignment = { wrapText: true, vertical: 'top' } as Partial<ExcelJS.Alignment>;
        });
        // alternating fill for readability
        const isAlt = idx % 2 === 1;
        row.eachCell({ includeEmpty: true }, (cell: ExcelJS.Cell) => {
          if (isAlt) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F9FC' } } as ExcelJS.Fill;
          cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } } as Partial<ExcelJS.Borders>;
        });
        row.commit();
        rowIndex++;
      });

      // Auto-filter on header
      sheet.autoFilter = {
        from: { row: headerRowNumber, column: 1 },
        to: { row: headerRowNumber, column: lastCol }
      };

      // Write workbook to buffer and download
      const buf = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `suppliers-${(new Date()).toISOString().slice(0,10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Đã xuất file Excel');
    } catch (err) {
      console.error('exportXlsx error', err);
      toast.error('Lỗi khi xuất Excel. Vui lòng cài `exceljs` và thử lại.');
    }
  };

  const openCreate = () => { setForm({ code: '', name: '' }); setIsEditing(false); setDialogOpen(true); };
  const openEdit = (s: Supplier) => { setForm({ ...(s as Supplier) }); setIsEditing(true); setDialogOpen(true); };
  const closeCreate = () => { setDialogOpen(false); setIsEditing(false); setForm({ code: '', name: '' }); };

  const handleSave = async () => {
    if (!form.name || !form.code || !form.address || !form.phone || !form.email) { toast.error('Vui lòng nhập đầy đủ thống tin'); return; }
    // Regex: Tên chỉ cho phép chữ cái (bao gồm tiếng Việt) và khoảng trắng
    const NAME_REGEX = /^[\p{L}\s]+$/u;
    if (!NAME_REGEX.test(String(form.name).trim())) { toast.error('Tên không được chứa ký tự đặc biệt hoặc số'); return; }
    // basic validation: email and phone
    if (form.email && !/^\S+@\S+\.\S+$/.test(String(form.email))) { toast.error('Email không hợp lệ'); return; }
    // Regex: SĐT bắt đầu bằng 0 và có đúng 10 chữ số
    if (form.phone && !/^0\d{9}$/.test(String(form.phone))) { toast.error('SĐT phải bắt đầu bằng 0 và có đúng 10 số'); return; }
    if (isEditing && form.id) {
      setUpdating(true);
      const res = await SupplierAPI.update(form.id, form);
      setUpdating(false);
      if (res.success) {
        setSuppliers(prev => prev.map(p => (p.id === res.data?.id ? res.data as Supplier : p)));
        toast.success('Cập nhật thành công');
        closeCreate();
      } else {
        toast.error(res.message || 'Cập nhật thất bại');
      }
    } else {
      setCreating(true);
      const res = await SupplierAPI.create(form);
      setCreating(false);
      if (res.success) {
        setSuppliers(prev => [res.data as Supplier, ...prev]);
        toast.success('Tạo nhà cung cấp thành công');
        closeCreate();
      } else {
        toast.error(res.message || 'Tạo thất bại');
      }
    }
  };

  // derived lists: filter -> sort -> paginate
  const filteredSorted = (() => {
    const q = query.trim().toLowerCase();
    let arr = suppliers.slice();
    if (q) {
      arr = arr.filter(s => (s.name || '').toLowerCase().includes(q) || (s.code || '').toLowerCase().includes(q) || (s.phone || '').toLowerCase().includes(q));
    }
    arr.sort((a, b) => {
      const aVal = a[sortBy] ?? '';
      const bVal = b[sortBy] ?? '';
      if (typeof aVal === 'number' && typeof bVal === 'number') return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
      const aa = String(aVal).toLowerCase();
      const bb = String(bVal).toLowerCase();
      if (aa < bb) return sortDir === 'asc' ? -1 : 1;
      if (aa > bb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return arr;
  })();

  const paginated = filteredSorted.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const handleChangePage = (_: unknown, newPage: number) => { setPage(newPage); };
  const handleChangeRowsPerPage = (e: React.ChangeEvent<HTMLInputElement>) => { setRowsPerPage(Number(e.target.value)); setPage(0); };

  const toggleSort = (field: 'name'|'code'|'id') => {
    if (sortBy === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortBy(field); setSortDir('asc'); }
  };

  // CSV export removed — only Excel export remains (exportXlsx)

  const openDeleteDialog = (s: Supplier) => {
    setDeleteCandidate(s);
    setDeleteDialogOpen(true);
  };

  const closeDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setDeleteCandidate(null);
  };

  // Undo-capable delete: optimistic remove + schedule server delete with undo window
  

  const scheduleServerDelete = (id: number) => {
    const timer = window.setTimeout(() => {
      if (pendingDeletedRef.current[id]) {
        (async () => {
          try {
            const res = await SupplierAPI.delete(id);
            if (res.success) {
              toast.info('Xóa nhà cung cấp đã được thực hiện');
            } else {
              if (pendingDeletedRef.current[id]) setSuppliers(prev => [pendingDeletedRef.current[id], ...prev]);
              toast.warn(res.message || 'Xóa trên thất bại; đã phục hồi');
            }
          } catch (err) {
            console.error('Server delete failed', err);
            if (pendingDeletedRef.current[id]) setSuppliers(prev => [pendingDeletedRef.current[id], ...prev]);
            toast.error('Lỗi khi xóa trên; đã phục hồi địa phương');
          } finally {
            delete pendingDeletedRef.current[id];
            if (pendingTimersRef.current[id]) { clearTimeout(pendingTimersRef.current[id]); delete pendingTimersRef.current[id]; }
            const tId = toastIdMapRef.current[id]; if (tId) { toast.dismiss(tId); delete toastIdMapRef.current[id]; }
          }
        })();
      }
    }, 8000);
    pendingTimersRef.current[id] = timer as unknown as number;
  };

  const undoDelete = (id: number) => {
    const timer = pendingTimersRef.current[id];
    if (timer) {
      clearTimeout(timer);
      delete pendingTimersRef.current[id];
    }
    const deleted = pendingDeletedRef.current[id];
    if (deleted) {
      setSuppliers(prev => [deleted, ...prev]);
      delete pendingDeletedRef.current[id];
      const tId = toastIdMapRef.current[id];
      if (tId) { toast.dismiss(tId); delete toastIdMapRef.current[id]; }
      toast.success('Đã hoàn tác xóa');
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteCandidate?.id) return;
    const id = deleteCandidate.id;
    // optimistic remove
    pendingDeletedRef.current[id] = deleteCandidate;
    setSuppliers(prev => prev.filter(s => s.id !== id));
    closeDeleteDialog();

    // show undo toast
    const tId = toast(({ closeToast }) => (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <span>Đã xóa nhà cung cấp</span>
        <Button variant="text" size="small" onClick={() => { undoDelete(id); closeToast?.(); }}>Hoàn tác</Button>
      </Box>
    ), {
      autoClose: 8000,
      closeOnClick: false,
      pauseOnHover: true,
      onClose: () => {
        if (pendingDeletedRef.current[id]) {
          scheduleServerDelete(id);
        }
      }
    });
    toastIdMapRef.current[id] = tId as unknown as number;
  };

  const withContactCount = suppliers.filter(s => (s.phone || '').trim() !== '' && (s.email || '').trim() !== '').length;

  return (
    <div className="w-full space-y-5">

      {/* Header Section */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Danh sách nhà cung cấp</h1>
            <p className="text-slate-500 text-sm mt-0.5">Quản lý đối tác cung ứng vật tư, thuốc và thiết bị nha khoa</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportXlsx()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-sm font-medium transition"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Xuất Excel
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-medium shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Tạo nhà cung cấp
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Tổng nhà cung cấp</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{suppliers.length}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Đầy đủ SĐT & Email</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{withContactCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Kết quả hiển thị</div>
          <div className="text-2xl font-bold text-slate-700 mt-1 tabular-nums">{filteredSorted.length}</div>
        </div>
      </div>

      {/* Filter & Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-[240px]">
            <input
              type="text"
              placeholder="Tìm mã, tên, số điện thoại..."
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(0); }}
              className="border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-700 w-full sm:w-72 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
            />
            {query && (
              <button
                type="button"
                onClick={() => { setQuery(''); setPage(0); }}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
              >
                Đặt lại
              </button>
            )}
          </div>
          <div className="text-xs font-medium text-slate-500 tabular-nums">
            Hiển thị {paginated.length} / {filteredSorted.length} nhà cung cấp
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-44"><CircularProgress /></div>
        ) : (
          <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f8fafc' }}>
                <TableRow>
                  <TableCell onClick={() => toggleSort('code')} sx={{ cursor: 'pointer', whiteSpace: 'nowrap', fontWeight: 600, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', py: 1.5 }}>
                    Mã {sortBy === 'code' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </TableCell>
                  <TableCell onClick={() => toggleSort('name')} sx={{ cursor: 'pointer', fontWeight: 600, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', py: 1.5 }}>
                    Tên nhà cung cấp {sortBy === 'name' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', py: 1.5 }}>SĐT</TableCell>
                  <TableCell sx={{ fontWeight: 600, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', py: 1.5 }}>Người đại diện</TableCell>
                  <TableCell sx={{ fontWeight: 600, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', py: 1.5 }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 600, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', py: 1.5 }}>Địa chỉ</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', py: 1.5 }}>Hành động</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginated.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-slate-400">Không tìm thấy nhà cung cấp nào.</TableCell>
                  </TableRow>
                ) : (
                  paginated.map(s => (
                    <TableRow key={s.id} hover onClick={() => setSelectedDetails(s)} sx={{ cursor: 'pointer', '&:hover': { bgcolor: '#f8fafc' } }}>
                      <TableCell onClick={(e) => e.stopPropagation()} sx={{ whiteSpace: 'nowrap' }}>
                        <span className="inline-flex px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-800 font-mono text-xs font-semibold">
                          {s.code || '-'}
                        </span>
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()} sx={{ fontWeight: 500, color: '#0f172a' }}>{s.name}</TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()} sx={{ color: '#334155', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{s.phone || '-'}</TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()} sx={{ color: '#475569' }}>{s.representative || '-'}</TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()} sx={{ color: '#475569' }}>{s.email || '-'}</TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()} sx={{ color: '#64748b', maxWidth: 220 }} className="truncate">{s.address || '-'}</TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <IconButton size="small" title="Sửa" onClick={(e) => { e.stopPropagation(); openEdit(s); }}>
                          <EditIcon fontSize="small" className="text-slate-400 hover:text-blue-600" />
                        </IconButton>
                        <IconButton size="small" title="Xóa" onClick={(e) => { e.stopPropagation(); openDeleteDialog(s); }}>
                          <DeleteIcon fontSize="small" className="text-slate-400 hover:text-rose-600" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}

        <TablePagination
          component="div"
          count={filteredSorted.length}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={closeCreate} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0' } }}>
        <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>
          {isEditing ? 'Chỉnh sửa nhà cung cấp' : 'Tạo nhà cung cấp mới'}
        </DialogTitle>
        <DialogContent dividers sx={{ borderColor: '#f1f5f9' }}>
          <Grid container spacing={2} sx={{ mt: 0.2 }}>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Mã nhà cung cấp" value={form.code || ''} onChange={(e) => setForm(prev => ({ ...prev, code: e.target.value }))} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Tên nhà cung cấp" value={form.name || ''} onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Số điện thoại" value={form.phone || ''} onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Người đại diện" value={form.representative || ''} onChange={(e) => setForm(prev => ({ ...prev, representative: e.target.value }))} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth size="small" label="Email" value={form.email || ''} onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth size="small" label="Địa chỉ" value={form.address || ''} onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
          <Button onClick={closeCreate} sx={{ textTransform: 'none', color: '#475569' }}>Hủy</Button>
          <Button variant="contained" onClick={handleSave} disabled={creating || updating} sx={{ textTransform: 'none', borderRadius: 2, bgcolor: '#0f172a', '&:hover': { bgcolor: '#1e293b' } }}>
            {(creating || updating) ? <CircularProgress size={18} color="inherit" /> : (isEditing ? 'Lưu thay đổi' : 'Tạo nhà cung cấp')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Details dialog (read-only) */}
      <Dialog open={!!selectedDetails} onClose={() => setSelectedDetails(null)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0' } }}>
        <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Chi tiết nhà cung cấp</DialogTitle>
        <DialogContent dividers sx={{ borderColor: '#f1f5f9' }}>
          <Grid container spacing={2} sx={{ mt: 0.2 }}>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Mã" value={selectedDetails?.code || ''} InputProps={{ readOnly: true }} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Tên" value={selectedDetails?.name || ''} InputProps={{ readOnly: true }} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Số điện thoại" value={selectedDetails?.phone || ''} InputProps={{ readOnly: true }} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Người đại diện" value={selectedDetails?.representative || ''} InputProps={{ readOnly: true }} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth size="small" label="Email" value={selectedDetails?.email || ''} InputProps={{ readOnly: true }} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth size="small" label="Địa chỉ" value={selectedDetails?.address || ''} InputProps={{ readOnly: true }} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
          <Button onClick={() => setSelectedDetails(null)} sx={{ textTransform: 'none', color: '#475569' }}>Đóng</Button>
          <Button variant="contained" onClick={() => { if (selectedDetails) { openEdit(selectedDetails); setSelectedDetails(null); } }} sx={{ textTransform: 'none', borderRadius: 2, bgcolor: '#0f172a', '&:hover': { bgcolor: '#1e293b' } }}>
            Chỉnh sửa
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteDialogOpen} onClose={closeDeleteDialog} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0' } }}>
        <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Xác nhận xóa</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: '#475569' }}>
            Bạn có chắc muốn xóa nhà cung cấp <strong>{deleteCandidate?.name}</strong>?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
          <Button onClick={closeDeleteDialog} sx={{ textTransform: 'none', color: '#475569' }}>Hủy</Button>
          <Button color="error" variant="contained" onClick={handleConfirmDelete} sx={{ textTransform: 'none', borderRadius: 2 }}>Xóa</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

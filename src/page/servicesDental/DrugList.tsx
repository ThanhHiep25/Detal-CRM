import { useEffect, useMemo, useState } from 'react';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import {
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    InputLabel,
    MenuItem,
    Select,
    IconButton,
    Stack,
    Tooltip,
    TablePagination,
    TextField,
    Typography
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { Pill, Plus } from 'lucide-react';
import { DrugAPI, type DrugItem } from '../../services/drugs';
import { toast } from 'react-toastify';

interface UserData {
    username: string;
    email: string;
    role: string;
    avatar_url?: string;
}

export default function DrugList() {
    const [items, setItems] = useState<DrugItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [tagFilter, setTagFilter] = useState<string>('');
    const [search, setSearch] = useState('');

    const [createOpen, setCreateOpen] = useState(false);
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [creating, setCreating] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [editOpen, setEditOpen] = useState(false);
    const [editing, setEditing] = useState(false);
    const [editForm, setEditForm] = useState<Partial<DrugItem>>({});
    const [form, setForm] = useState<Partial<DrugItem>>({
        name: '',
        tag: '',
        description: '',
        quantity: 0,
        importedAt: '',
        expiryDate: '',
        status: '',
        price: 0,
        priceUnit: ''
    });

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);

    // Get user role from localStorage
    const isAdmin = useMemo(() => {
        try {
            const userData = localStorage.getItem('user');
            if (!userData) return false;
            const user: UserData = JSON.parse(userData);
            return user.role === 'ROLE_ADMIN';
        } catch {
            return false;
        }
    }, []);

    const load = async (tag?: string) => {
        setLoading(true);
        setError(null);
        try {
            const res = await DrugAPI.getDrugs(tag);
            if (res && res.success) setItems(res.data || []);
            else setError(res.message || 'Không lấy được danh sách thuốc');
        } catch (e) {
            setError((e as Error)?.message || 'Lỗi mạng');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    // derived list of tags from items for quick chips
    const tags = useMemo(() => {
        const s = new Set<string>();
        items.forEach(i => { if (i.tag) s.add(i.tag); });
        return Array.from(s).sort();
    }, [items]);

    const STATUS_OPTIONS: { value: string; label: string }[] = [
        { value: 'in_stock', label: 'Có hàng' },
        { value: 'low_stock', label: 'Sắp hết' },
        { value: 'out_of_stock', label: 'Hết hàng' },
        { value: 'near_expiry', label: 'Sắp hết hạn' },
        { value: 'expired', label: 'Hết hạn' },
        { value: 'pending', label: 'Đang chờ' },
        { value: 'discontinued', label: 'Ngưng cung cấp' }
    ];

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return items.filter(it => {
            if (tagFilter) {
                if (!it.tag || it.tag.toLowerCase() !== tagFilter.toLowerCase()) return false;
            }
            if (statusFilter) {
                if (!it.status || it.status.toLowerCase() !== statusFilter.toLowerCase()) return false;
            }
            if (!q) return true;
            return (it.name || '').toLowerCase().includes(q) || (it.description || '').toLowerCase().includes(q) || (it.tag || '').toLowerCase().includes(q);
        });
    }, [items, search, tagFilter, statusFilter]);

    // pagination slice
    const paged = useMemo(() => {
        const start = page * rowsPerPage;
        return filtered.slice(start, start + rowsPerPage);
    }, [filtered, page, rowsPerPage]);

    const openCreate = () => { setForm({ name: '', tag: '', description: '', quantity: 0, importedAt: '', expiryDate: '', status: '', price: 0, priceUnit: '' }); setCreateOpen(true); };
    const closeCreate = () => { setCreateOpen(false); };

    const handleCreate = async () => {
        setCreating(true);
        try {
            const payload: Partial<DrugItem> = {
                name: (form.name || '').trim(),
                tag: form.tag,
                description: form.description,
                quantity: Number(form.quantity || 0),
                importedAt: form.importedAt,
                expiryDate: form.expiryDate,
                status: form.status
                ,price: Number(form.price || 0),
                priceUnit: form.priceUnit
            };
            const res = await DrugAPI.createDrug(payload);
            if (res && res.success) {
                await load();
                closeCreate();
                toast.success('Tạo thành công');
            } else {
                toast.error(res.message || 'Tạo thất bại');
            }
        } catch (e) {
            toast.error((e as Error)?.message || 'Lỗi mạng');
        } finally {
            setCreating(false);
        }
    };

    const openConfirm = (id: number) => { setDeletingId(id); setConfirmOpen(true); };
    const closeConfirm = () => { setConfirmOpen(false); setDeletingId(null); };
    const handleDeleteConfirm = async () => {
        if (deletingId == null) return;
        try {
            const res = await DrugAPI.deleteDrug(deletingId);
            if (res && res.success) {
                toast.success('Xóa thành công');
                await load();
            } else {
                toast.error(res.message || 'Xóa thất bại');
            }
        } catch (e) {
            toast.error((e as Error)?.message || 'Lỗi mạng');
        } finally {
            closeConfirm();
        }
    };

    const openEdit = (item: DrugItem) => {
        setEditForm({ ...item });
        setEditOpen(true);
    };
    const closeEdit = () => { setEditOpen(false); setEditForm({}); };
    const handleUpdate = async () => {
        if (!editForm || typeof editForm.id !== 'number') return;
        setEditing(true);
        try {
            const payload: Partial<DrugItem> = {
                name: (editForm.name || '').trim(),
                tag: editForm.tag,
                description: editForm.description,
                quantity: Number(editForm.quantity || 0),
                importedAt: editForm.importedAt,
                expiryDate: editForm.expiryDate,
                status: editForm.status
                ,price: Number(editForm.price || 0),
                priceUnit: editForm.priceUnit
            };
            const res = await DrugAPI.updateDrug(editForm.id, payload);
            if (res && res.success) {
                toast.success('Cập nhật thành công');
                await load();
                closeEdit();
            } else {
                toast.error(res.message || 'Cập nhật thất bại');
            }
        } catch (e) {
            toast.error((e as Error)?.message || 'Lỗi mạng');
        } finally {
            setEditing(false);
        }
    };

    const inStockCount = items.filter(i => i.status === 'in_stock').length;
    const alertCount = items.filter(i => ['low_stock', 'out_of_stock', 'near_expiry', 'expired'].includes(String(i.status || ''))).length;

    const getStatusBadge = (st?: string) => {
        const label = STATUS_OPTIONS.find(s => s.value === st)?.label || st || '-';
        if (st === 'in_stock') return { label, cls: 'bg-emerald-50 text-emerald-700 border-emerald-100', dot: 'bg-emerald-500' };
        if (st === 'low_stock' || st === 'near_expiry') return { label, cls: 'bg-amber-50 text-amber-700 border-amber-100', dot: 'bg-amber-500' };
        if (st === 'out_of_stock' || st === 'expired') return { label, cls: 'bg-rose-50 text-rose-700 border-rose-100', dot: 'bg-rose-500' };
        return { label, cls: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' };
    };

    return (
        <div className="w-full space-y-5">

            {/* Header Section */}
            <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
                        <Pill className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Danh sách thuốc</h1>
                        <p className="text-slate-500 text-sm mt-0.5">Quản lý danh mục thuốc, tồn kho, đơn giá và hạn sử dụng</p>
                    </div>
                </div>
                <Tooltip title={isAdmin ? "Tạo thuốc mới" : "Bạn không có quyền tạo"}>
                    <span>
                        <button
                            onClick={openCreate}
                            disabled={!isAdmin}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-sm font-medium shadow-sm transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            Thêm thuốc mới
                        </button>
                    </span>
                </Tooltip>
            </div>

            {/* KPI Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Tổng đầu thuốc</div>
                    <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{items.length}</div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                    <div className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Còn hàng</div>
                    <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{inStockCount}</div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                    <div className="text-xs font-semibold uppercase tracking-wider text-amber-600">Cần chú ý (Sắp hết / Hết hạn)</div>
                    <div className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">{alertCount}</div>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
                    <div className="lg:col-span-5">
                        <input
                            type="text"
                            placeholder="Tìm theo tên thuốc, tag hoặc mô tả..."
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                            className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
                        />
                    </div>
                    <div className="lg:col-span-3">
                        <select
                            value={tagFilter}
                            onChange={(e) => { const v = e.target.value; setTagFilter(v); load(v || undefined); setPage(0); }}
                            className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
                        >
                            <option value="">Tất cả thể loại (Tag)</option>
                            {tags.map(t => (
                                <option key={t} value={t}>{t}</option>
                            ))}
                        </select>
                    </div>
                    <div className="lg:col-span-3">
                        <select
                            value={statusFilter}
                            onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
                            className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
                        >
                            <option value="">Tất cả trạng thái</option>
                            {STATUS_OPTIONS.map(s => (
                                <option key={s.value} value={s.value}>{s.label}</option>
                            ))}
                        </select>
                    </div>
                    <div className="lg:col-span-1 flex justify-end">
                        {(search || tagFilter || statusFilter) && (
                            <button
                                type="button"
                                onClick={() => { setSearch(''); setTagFilter(''); setStatusFilter(''); load(); setPage(0); }}
                                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition whitespace-nowrap"
                            >
                                Đặt lại
                            </button>
                        )}
                    </div>
                </div>

                {/* Quick Status Pills */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                    <button
                        type="button"
                        onClick={() => { setTagFilter(''); setStatusFilter(''); load(); setPage(0); }}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition ${!statusFilter ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'}`}
                    >
                        Tất cả
                    </button>
                    {STATUS_OPTIONS.map(s => (
                        <button
                            key={s.value}
                            type="button"
                            onClick={() => { setStatusFilter(s.value); setPage(0); }}
                            className={`px-3 py-1 rounded-full text-xs font-medium transition ${statusFilter === s.value ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'}`}
                        >
                            {s.label}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
            ) : error ? (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>
            ) : (
                <>
                    {!isMobile ? (
                        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-sm border-collapse">
                                    <thead className="bg-slate-50/90 text-slate-500 text-xs font-semibold uppercase tracking-wider border-b border-slate-200/80">
                                        <tr>
                                            <th className="py-3.5 px-4 text-left">Mã</th>
                                            <th className="py-3.5 px-4 text-left">Tên thuốc</th>
                                            <th className="py-3.5 px-4 text-left">Thể loại</th>
                                            <th className="py-3.5 px-4 text-right">Số lượng</th>
                                            <th className="py-3.5 px-4 text-right">Giá</th>
                                            <th className="py-3.5 px-4 text-left">Đơn vị</th>
                                            <th className="py-3.5 px-4 text-center">Trạng thái</th>
                                            <th className="py-3.5 px-4 text-left">Hạn dùng</th>
                                            <th className="py-3.5 px-4 text-left">Mô tả</th>
                                            <th className="py-3.5 px-4 text-right">Hành động</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {paged.map(d => {
                                            const badge = d.status ? getStatusBadge(d.status) : null;
                                            return (
                                                <tr key={d.id} className="hover:bg-slate-50/80 transition-colors">
                                                    <td className="py-3.5 px-4 text-slate-500 tabular-nums font-medium">#{d.id}</td>
                                                    <td className="py-3.5 px-4 font-medium text-slate-900">{d.name}</td>
                                                    <td className="py-3.5 px-4">
                                                        {d.tag ? (
                                                            <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">{d.tag}</span>
                                                        ) : '-'}
                                                    </td>
                                                    <td className="py-3.5 px-4 text-right font-medium text-slate-800 tabular-nums">{d.quantity ?? 0}</td>
                                                    <td className="py-3.5 px-4 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                                                        {d.price != null ? d.price.toLocaleString('vi-VN') + ' đ' : '-'}
                                                    </td>
                                                    <td className="py-3.5 px-4 text-slate-600">{d.priceUnit ?? '-'}</td>
                                                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                        {badge ? (
                                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${badge.cls}`}>
                                                                <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                                                                {badge.label}
                                                            </span>
                                                        ) : '-'}
                                                    </td>
                                                    <td className="py-3.5 px-4 text-slate-500 tabular-nums whitespace-nowrap">{d.expiryDate ?? '-'}</td>
                                                    <td className="py-3.5 px-4 text-slate-500 max-w-[220px] truncate">{d.description || '-'}</td>
                                                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                        <div className="flex items-center justify-end gap-1">
                                                            <Tooltip title={isAdmin ? "Sửa" : "Bạn không có quyền sửa"}>
                                                                <span>
                                                                    <IconButton size="small" onClick={() => openEdit(d)} disabled={!isAdmin}>
                                                                        <EditIcon fontSize="small" className="text-slate-400 hover:text-blue-600" />
                                                                    </IconButton>
                                                                </span>
                                                            </Tooltip>
                                                            <Tooltip title={isAdmin ? "Xóa" : "Bạn không có quyền xóa"}>
                                                                <span>
                                                                    <IconButton size="small" onClick={() => openConfirm(d.id)} disabled={!isAdmin}>
                                                                        <DeleteIcon fontSize="small" className="text-slate-400 hover:text-rose-600" />
                                                                    </IconButton>
                                                                </span>
                                                            </Tooltip>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                            {filtered.length === 0 && (
                                <div className="py-10 text-center text-sm text-slate-400">Không có thuốc nào phù hợp.</div>
                            )}
                            {filtered.length > 0 && (
                                <TablePagination
                                    component="div"
                                    count={filtered.length}
                                    page={page}
                                    onPageChange={(_, newPage) => setPage(newPage)}
                                    rowsPerPage={rowsPerPage}
                                    onRowsPerPageChange={(e) => { setRowsPerPage(Number((e.target as HTMLInputElement).value)); setPage(0); }}
                                    rowsPerPageOptions={[5, 10, 25, 50]}
                                    sx={{ borderTop: '1px solid #f1f5f9' }}
                                />
                            )}
                        </div>
                    ) : (
                        <Stack spacing={2}>
                            {filtered.length === 0 && <Typography sx={{ mt: 1 }} color="text.secondary">Không có thuốc nào phù hợp.</Typography>}
                            {paged.map(d => {
                                const badge = d.status ? getStatusBadge(d.status) : null;
                                return (
                                    <div key={d.id} className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-10 h-10 rounded-full bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center font-semibold flex-shrink-0">
                                                    {(d.name || '').charAt(0).toUpperCase() || '?'}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="font-semibold text-sm text-slate-900 truncate">{d.name}</div>
                                                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                                        {d.tag && <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">{d.tag}</span>}
                                                        {badge && (
                                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${badge.cls}`}>
                                                                {badge.label}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-0.5">
                                                <IconButton size="small" onClick={() => openEdit(d)} disabled={!isAdmin}><EditIcon fontSize="small" className="text-slate-400" /></IconButton>
                                                <IconButton size="small" onClick={() => openConfirm(d.id)} disabled={!isAdmin}><DeleteIcon fontSize="small" className="text-slate-400" /></IconButton>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
                                            <div>Số lượng: <strong className="text-slate-900 tabular-nums">{d.quantity ?? 0}</strong></div>
                                            <div>Giá: <strong className="text-slate-900 tabular-nums">{d.price != null ? d.price.toLocaleString('vi-VN') + ' đ' : '-'}</strong></div>
                                            <div>Đơn vị: <strong className="text-slate-900">{d.priceUnit ?? '-'}</strong></div>
                                            <div>Hạn: <strong className="text-slate-900 tabular-nums">{d.expiryDate ?? '-'}</strong></div>
                                        </div>
                                    </div>
                                );
                            })}

                            {filtered.length > 0 && (
                                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                                    <TablePagination
                                        component="div"
                                        count={filtered.length}
                                        page={page}
                                        onPageChange={(_, newPage) => setPage(newPage)}
                                        rowsPerPage={rowsPerPage}
                                        onRowsPerPageChange={(e) => { setRowsPerPage(Number((e.target as HTMLInputElement).value)); setPage(0); }}
                                        rowsPerPageOptions={[5, 10, 25, 50]}
                                    />
                                </Box>
                            )}
                        </Stack>
                    )}
                </>
            )}

            <Dialog open={createOpen} onClose={closeCreate} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0' } }}>
                <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Tạo thuốc mới</DialogTitle>
                <DialogContent dividers sx={{ borderColor: '#f1f5f9' }}>
                    <Stack spacing={2} sx={{ mt: 0.5 }}>
                        <TextField size="small" label="Tên thuốc" value={form.name ?? ''} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} fullWidth />
                        <TextField size="small" label="Thể loại (Tag)" value={form.tag ?? ''} onChange={(e) => setForm(f => ({ ...f, tag: e.target.value }))} fullWidth />
                        <TextField size="small" label="Mô tả" value={form.description ?? ''} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} fullWidth multiline rows={2} />
                        <Stack direction="row" spacing={2}>
                            <TextField
                                fullWidth
                                size="small"
                                label="Số lượng"
                                type="text"
                                inputProps={{ inputMode: 'numeric', pattern: '[0-9]*' }}
                                value={form.quantity ?? 0}
                                onChange={(e) => {
                                    const raw = String(e.target.value || '');
                                    const digits = raw.replace(/\D+/g, '');
                                    const sanitized = digits.replace(/^0+(?=\d)/, '');
                                    setForm(f => ({ ...f, quantity: Number(sanitized || 0) }));
                                }}
                            />
                            <TextField
                                fullWidth
                                size="small"
                                label="Giá (VNĐ)"
                                type="text"
                                inputProps={{ inputMode: 'numeric', pattern: '[0-9]*' }}
                                value={form.price ?? 0}
                                onChange={(e) => {
                                    const raw = String(e.target.value || '');
                                    const digits = raw.replace(/\D+/g, '');
                                    const sanitized = digits.replace(/^0+(?=\d)/, '');
                                    setForm(f => ({ ...f, price: Number(sanitized || 0) }));
                                }}
                            />
                        </Stack>
                        <TextField size="small" label="Đơn vị giá (VD: Viên, Hộp)" value={form.priceUnit ?? ''} onChange={(e) => setForm(f => ({ ...f, priceUnit: e.target.value }))} />
                        <Stack direction="row" spacing={2}>
                            <TextField fullWidth size="small" label="Ngày nhập" type="date" value={form.importedAt ?? ''} onChange={(e) => setForm(f => ({ ...f, importedAt: e.target.value }))} InputLabelProps={{ shrink: true }} />
                            <TextField fullWidth size="small" label="Hạn dùng" type="date" value={form.expiryDate ?? ''} onChange={(e) => setForm(f => ({ ...f, expiryDate: e.target.value }))} InputLabelProps={{ shrink: true }} />
                        </Stack>
                        <FormControl fullWidth size="small">
                            <InputLabel id="create-status-label">Trạng thái</InputLabel>
                            <Select
                                labelId="create-status-label"
                                label="Trạng thái"
                                value={form.status ?? ''}
                                onChange={(e) => setForm(f => ({ ...f, status: String((e.target as HTMLInputElement).value) }))}
                            >
                                <MenuItem value="">Chọn trạng thái</MenuItem>
                                {STATUS_OPTIONS.map(s => (
                                    <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
                    <Button onClick={closeCreate} sx={{ textTransform: 'none', color: '#475569' }}>Hủy</Button>
                    <Button variant="contained" onClick={handleCreate} disabled={creating} sx={{ textTransform: 'none', borderRadius: 2, bgcolor: '#0f172a', '&:hover': { bgcolor: '#1e293b' } }}>{creating ? 'Đang tạo...' : 'Tạo thuốc'}</Button>
                </DialogActions>
            </Dialog>

            {/* Delete confirmation dialog */}
            <Dialog open={confirmOpen} onClose={closeConfirm} PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0', minWidth: 320 } }}>
                <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Xác nhận xóa</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ color: '#475569' }}>Bạn có chắc muốn xóa thuốc này không?</Typography>
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
                    <Button onClick={closeConfirm} sx={{ textTransform: 'none', color: '#475569' }}>Hủy</Button>
                    <Button color="error" variant="contained" onClick={handleDeleteConfirm} sx={{ textTransform: 'none', borderRadius: 2 }}>Xóa</Button>
                </DialogActions>
            </Dialog>

            {/* Edit dialog */}
            <Dialog open={editOpen} onClose={closeEdit} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0' } }}>
                <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Cập nhật thông tin thuốc</DialogTitle>
                <DialogContent dividers sx={{ borderColor: '#f1f5f9' }}>
                    <Stack spacing={2} sx={{ mt: 0.5 }}>
                        <TextField size="small" label="Tên thuốc" value={editForm.name ?? ''} onChange={(e) => setEditForm(f => ({ ...f, name: e.target.value }))} fullWidth />
                        <TextField size="small" label="Thể loại (Tag)" value={editForm.tag ?? ''} onChange={(e) => setEditForm(f => ({ ...f, tag: e.target.value }))} fullWidth />
                        <TextField size="small" label="Mô tả" value={editForm.description ?? ''} onChange={(e) => setEditForm(f => ({ ...f, description: e.target.value }))} fullWidth multiline rows={2} />
                        <Stack direction="row" spacing={2}>
                            <TextField
                                fullWidth
                                size="small"
                                label="Số lượng"
                                type="text"
                                inputProps={{ inputMode: 'numeric', pattern: '[0-9]*' }}
                                value={editForm.quantity ?? 0}
                                onChange={(e) => {
                                    const raw = String(e.target.value || '');
                                    const digits = raw.replace(/\D+/g, '');
                                    const sanitized = digits.replace(/^0+(?=\d)/, '');
                                    setEditForm(f => ({ ...f, quantity: Number(sanitized || 0) }));
                                }}
                            />
                            <TextField
                                fullWidth
                                size="small"
                                label="Giá (VNĐ)"
                                type="text"
                                inputProps={{ inputMode: 'numeric', pattern: '[0-9]*' }}
                                value={editForm.price ?? 0}
                                onChange={(e) => {
                                    const raw = String(e.target.value || '');
                                    const digits = raw.replace(/\D+/g, '');
                                    const sanitized = digits.replace(/^0+(?=\d)/, '');
                                    setEditForm(f => ({ ...f, price: Number(sanitized || 0) }));
                                }}
                            />
                        </Stack>
                        <TextField size="small" label="Đơn vị giá (VD: Viên, Hộp)" value={editForm.priceUnit ?? ''} onChange={(e) => setEditForm(f => ({ ...f, priceUnit: e.target.value }))} />
                        <Stack direction="row" spacing={2}>
                            <TextField fullWidth size="small" label="Ngày nhập" type="date" value={editForm.importedAt ?? ''} onChange={(e) => setEditForm(f => ({ ...f, importedAt: e.target.value }))} InputLabelProps={{ shrink: true }} />
                            <TextField fullWidth size="small" label="Hạn dùng" type="date" value={editForm.expiryDate ?? ''} onChange={(e) => setEditForm(f => ({ ...f, expiryDate: e.target.value }))} InputLabelProps={{ shrink: true }} />
                        </Stack>
                        <FormControl fullWidth size="small">
                            <InputLabel id="edit-status-label">Trạng thái</InputLabel>
                            <Select
                                labelId="edit-status-label"
                                label="Trạng thái"
                                value={editForm.status ?? ''}
                                onChange={(e) => setEditForm(f => ({ ...f, status: String((e.target as HTMLInputElement).value) }))}
                            >
                                <MenuItem value="">Chọn trạng thái</MenuItem>
                                {STATUS_OPTIONS.map(s => (
                                    <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
                    <Button onClick={closeEdit} sx={{ textTransform: 'none', color: '#475569' }}>Hủy</Button>
                    <Button variant="contained" onClick={handleUpdate} disabled={editing} sx={{ textTransform: 'none', borderRadius: 2, bgcolor: '#0f172a', '&:hover': { bgcolor: '#1e293b' } }}>{editing ? 'Đang lưu...' : 'Lưu thay đổi'}</Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}

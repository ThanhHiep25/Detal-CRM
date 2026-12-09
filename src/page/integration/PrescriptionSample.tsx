import React, { useEffect, useState } from 'react';
import PrescriptionSampleAPI, { PrescriptionSample } from '../../services/prescriptionSample';
import DrugAPI, { DrugItem } from '../../services/drugs';
import { TextField, Button, Box, Typography, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import { ClipboardList, Plus, Pill, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const PrescriptionSamplePage: React.FC = () => {
    const [samples, setSamples] = useState<PrescriptionSample[]>([]);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [status, setStatus] = useState('DRAFT');
    const [drugs, setDrugs] = useState<DrugItem[]>([]);
    const [prices, setPrices] = useState<Record<number, number>>({});
    const [selectedDrugId, setSelectedDrugId] = useState<number | ''>('');
    const [selectedDrugQty, setSelectedDrugQty] = useState<number>(1);
    const [sampleLines, setSampleLines] = useState<Array<{ id: number; qty: number }>>([]);
    const [loading, setLoading] = useState(false);

    // small toast helper using react-toastify
    const showToast = (message: string, severity: 'success' | 'error' | 'info' | 'warning' = 'info') => {
        // react-toastify uses 'type' instead of severity
        toast(message, { type: severity });
    };
    const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; id?: number }>({ open: false, id: undefined });
    const [sampleSearch, setSampleSearch] = useState('');

    const [openAddDrug, setOpenAddDrug] = useState(false);
    const [newDrugName, setNewDrugName] = useState('');
    const [newDrugTag, setNewDrugTag] = useState('');
    const [newDrugDesc, setNewDrugDesc] = useState('');
    const [newDrugPrice, setNewDrugPrice] = useState<number | ''>('');
    const [addingDrug, setAddingDrug] = useState(false);
    const [detailOpen, setDetailOpen] = useState(false);
    const [detailSample, setDetailSample] = useState<PrescriptionSample | null>(null);
    const [editingId, setEditingId] = useState<number | null>(null);
    const fetchSamples = async () => {
        setLoading(true);
        const res = await PrescriptionSampleAPI.getSamples();
        setLoading(false);
        if (res.success) setSamples(res.data || []);
        else showToast(res.message || 'Failed to load samples', 'error');
    };

    const fetchDrugs = async () => {
        const res = await DrugAPI.getDrugs();
        if (res.success) setDrugs(res.data || []);
        else { console.warn('Failed to load drugs:', res.message); showToast('Không thể tải danh sách thuốc', 'error'); }
    };

    // keep a simple price map derived from drug catalog
    useEffect(() => {
        if (!drugs || drugs.length === 0) { setPrices({}); return; }
        const map: Record<number, number> = {};
        drugs.forEach(d => {
            if (typeof d.price === 'number' && !Number.isNaN(d.price)) map[d.id] = d.price;
        });
        setPrices(map);
    }, [drugs]);

    // intentionally run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { fetchSamples(); fetchDrugs(); }, []);

    const handleCreate = async () => {
        if (!name.trim()) { showToast('Tên mẫu là bắt buộc', 'warning'); return; }
        if (sampleLines.length === 0) { showToast('Vui lòng thêm ít nhất một thuốc vào đơn', 'warning'); return; }
        const drugIds = sampleLines.map(l => l.id);
        const lines = sampleLines.map(l => ({ drugId: l.id, quantity: l.qty }));
        const totalAmount = sampleLines.reduce((s, it) => s + (((prices[it.id] ?? drugs.find(d => d.id === it.id)?.price) || 0) * it.qty), 0);
        const payload = { name, description, status, drugIds, lines, totalAmount } as unknown as Partial<PrescriptionSample>;
        setLoading(true);
        try {
            let res;
            if (editingId) {
                res = await PrescriptionSampleAPI.updateSample(editingId, payload);
            } else {
                res = await PrescriptionSampleAPI.createSample(payload);
            }
            setLoading(false);
            if (res && res.success) {
                setName(''); setDescription(''); setStatus('DRAFT'); setSampleLines([]);
                setEditingId(null);
                fetchSamples();
                showToast(editingId ? 'Cập nhật mẫu thành công' : 'Tạo mẫu thành công', 'success');
            } else {
                showToast(res?.message || (editingId ? 'Cập nhật mẫu thất bại' : 'Tạo mẫu thất bại'), 'error');
            }
        } catch {
            setLoading(false);
            showToast('Lỗi khi lưu mẫu', 'error');
        }
    };

    const handleDelete = (id?: number) => {
        if (id == null) return;
        setDeleteConfirm({ open: true, id });
    };
    const openDetail = (s: PrescriptionSample) => {
        setDetailSample(s);
        setDetailOpen(true);
    };

    const closeDetail = () => {
        setDetailOpen(false);
        setDetailSample(null);
    };

    const startEdit = (s: PrescriptionSample) => {
        setEditingId(s.id ?? null);
        setName(s.name || '');
        setDescription(s.description || '');
        setStatus(s.status || 'DRAFT');
        // populate sampleLines from lines or drugIds
        const lines = (s as unknown as { lines?: Array<{ drugId?: number; quantity?: number }> }).lines;
        if (lines && lines.length > 0) {
            setSampleLines(lines.map(l => ({ id: l.drugId as number, qty: l.quantity as number })));
        } else {
            setSampleLines((s.drugIds || []).map(id => ({ id, qty: 1 })));
        }
        // scroll to top where form is
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch { /* ignore */ }
    };

    const handleDeleteConfirmed = async () => {
        const id = deleteConfirm.id;
        if (!id) { setDeleteConfirm({ open: false }); return; }
        setLoading(true);
        const res = await PrescriptionSampleAPI.deleteSample(id);
        setLoading(false);
        setDeleteConfirm({ open: false });
        if (res.success) { fetchSamples(); showToast('Xóa mẫu thành công', 'success'); }
        else { showToast(res.message || 'Xóa thất bại', 'error'); }
    };

    const currentTotal = sampleLines.reduce((s, it) => s + (((prices[it.id] ?? drugs.find(d => d.id === it.id)?.price) || 0) * it.qty), 0);
    const filteredSamples = samples.filter(s => {
        const q = sampleSearch.trim().toLowerCase();
        if (!q) return true;
        return (s.name || '').toLowerCase().includes(q) || (s.description || '').toLowerCase().includes(q);
    });

    const resetForm = () => {
        setEditingId(null);
        setName('');
        setDescription('');
        setStatus('DRAFT');
        setSampleLines([]);
    };

    return (
        <div className="w-full space-y-5">
            {/* Header */}
            <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
                        <ClipboardList className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Danh sách đơn thuốc mẫu</h1>
                        <p className="text-slate-500 text-sm mt-0.5">Thiết lập đơn thuốc chuẩn và quản lý mẫu kê đơn nhanh</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium tabular-nums">
                        {samples.length} mẫu đơn thuốc
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left: Form + quantity/lines */}
                <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                        <div>
                            <h2 className="text-base font-semibold text-slate-900">
                                {editingId ? `Chỉnh sửa mẫu #${editingId}` : 'Thêm mẫu đơn thuốc mới'}
                            </h2>
                            <p className="text-xs text-slate-500 mt-0.5">Điền thông tin mẫu và chọn danh sách thuốc đi kèm</p>
                        </div>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : status === 'INACTIVE' ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-amber-50 text-amber-700 border-amber-100'}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${status === 'ACTIVE' ? 'bg-emerald-500' : status === 'INACTIVE' ? 'bg-slate-400' : 'bg-amber-500'}`} />
                            {status === 'ACTIVE' ? 'Hoạt động' : status === 'INACTIVE' ? 'Tạm ngừng' : 'Bản nháp'}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">Tên mẫu đơn thuốc</label>
                            <input
                                type="text"
                                placeholder="VD: Đơn giảm đau sau nhổ răng khôn"
                                value={name}
                                onChange={e => setName(e.target.value)}
                                className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">Trạng thái</label>
                            <select
                                value={status}
                                onChange={e => setStatus(e.target.value)}
                                className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
                            >
                                <option value="DRAFT">Bản nháp (DRAFT)</option>
                                <option value="ACTIVE">Hoạt động (ACTIVE)</option>
                                <option value="INACTIVE">Tạm ngừng (INACTIVE)</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Mô tả / Hướng dẫn sử dụng</label>
                        <textarea
                            rows={2}
                            placeholder="Ghi chú chỉ định, liều dùng chung..."
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
                        />
                    </div>

                    {/* Drug selector */}
                    <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                                <Pill className="w-3.5 h-3.5 text-blue-600" /> Thêm thuốc vào đơn mẫu
                            </span>
                            <button
                                type="button"
                                onClick={() => setOpenAddDrug(true)}
                                className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline"
                            >
                                + Thêm thuốc mới vào kho
                            </button>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2.5">
                            <select
                                value={String(selectedDrugId)}
                                onChange={e => {
                                    const v = e.target.value;
                                    const n = parseInt(v, 10);
                                    setSelectedDrugId(Number.isNaN(n) ? '' : n);
                                }}
                                className="flex-1 border border-slate-200 bg-white rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
                            >
                                <option value="">Chọn thuốc...</option>
                                {drugs.map(d => (
                                    <option key={d.id} value={String(d.id)}>
                                        {d.name}{d.tag ? ` (${d.tag})` : ''}
                                    </option>
                                ))}
                            </select>

                            <input
                                type="number"
                                min={1}
                                value={selectedDrugQty}
                                onChange={e => setSelectedDrugQty(Math.max(1, Number(e.target.value) || 1))}
                                className="w-full sm:w-24 border border-slate-200 bg-white rounded-xl px-3 py-2 text-sm text-slate-800 text-center tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                title="Số lượng"
                            />

                            <button
                                type="button"
                                onClick={() => {
                                    if (!selectedDrugId) { showToast('Vui lòng chọn thuốc', 'warning'); return; }
                                    const exists = sampleLines.find(l => l.id === selectedDrugId);
                                    if (exists) {
                                        setSampleLines(prev => prev.map(l => l.id === selectedDrugId ? { ...l, qty: l.qty + selectedDrugQty } : l));
                                    } else {
                                        setSampleLines(prev => [...prev, { id: selectedDrugId as number, qty: selectedDrugQty }]);
                                    }
                                    setSelectedDrugId(''); setSelectedDrugQty(1);
                                }}
                                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition flex-shrink-0"
                            >
                                <Plus className="w-4 h-4" /> Thêm
                            </button>
                        </div>
                    </div>

                    {/* Selected lines */}
                    <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                        <div className="px-4 py-2.5 bg-slate-50/90 border-b border-slate-200/80 flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Chi tiết đơn thuốc</span>
                            <span className="text-xs font-medium text-slate-500 tabular-nums">{sampleLines.length} thuốc</span>
                        </div>
                        {sampleLines.length > 0 ? (
                            <div className="overflow-x-auto max-h-[280px]">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-slate-50/60 text-slate-500 text-xs border-b border-slate-100">
                                        <tr>
                                            <th className="py-2.5 px-4 text-left font-semibold">Tên thuốc</th>
                                            <th className="py-2.5 px-3 text-right font-semibold">Đơn giá</th>
                                            <th className="py-2.5 px-3 text-center font-semibold w-24">SL</th>
                                            <th className="py-2.5 px-4 text-right font-semibold">Thành tiền</th>
                                            <th className="py-2.5 px-3 text-right font-semibold w-12"></th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {sampleLines.map(line => {
                                            const d = drugs.find(x => x.id === line.id);
                                            const price = (prices[line.id] ?? d?.price) || 0;
                                            const subtotal = price * (line.qty || 0);
                                            return (
                                                <tr key={line.id} className="hover:bg-slate-50/60">
                                                    <td className="py-2.5 px-4 font-medium text-slate-800">{d ? d.name : String(line.id)}</td>
                                                    <td className="py-2.5 px-3 text-right text-slate-600 tabular-nums">{price.toLocaleString('vi-VN')} đ</td>
                                                    <td className="py-2.5 px-3 text-center">
                                                        <input
                                                            type="number"
                                                            min={1}
                                                            value={line.qty}
                                                            onChange={e => {
                                                                const q = Math.max(1, Number(e.target.value) || 1);
                                                                setSampleLines(prev => prev.map(l => l.id === line.id ? { ...l, qty: q } : l));
                                                            }}
                                                            className="w-16 border border-slate-200 rounded-lg px-2 py-1 text-center text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                                        />
                                                    </td>
                                                    <td className="py-2.5 px-4 text-right font-medium text-slate-900 tabular-nums">{subtotal.toLocaleString('vi-VN')} đ</td>
                                                    <td className="py-2.5 px-3 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSampleLines(prev => prev.filter(p => p.id !== line.id))}
                                                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                                            title="Xóa dòng"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="py-8 text-center text-xs text-slate-400">Chưa thêm thuốc nào vào đơn mẫu.</div>
                        )}
                        <div className="px-4 py-3 bg-slate-50/70 border-t border-slate-200/80 flex items-center justify-between">
                            <span className="text-xs font-medium text-slate-500">Tổng dự kiến</span>
                            <span className="text-base font-bold text-slate-900 tabular-nums">{currentTotal.toLocaleString('vi-VN')} đ</span>
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-2">
                        <button
                            type="button"
                            onClick={resetForm}
                            className="px-4 py-2 text-sm font-medium text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition"
                        >
                            Hủy
                        </button>
                        <button
                            type="button"
                            onClick={handleCreate}
                            disabled={loading}
                            className="px-5 py-2 text-sm font-medium bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl shadow-sm transition"
                        >
                            {editingId ? 'Cập nhật mẫu' : 'Tạo mẫu'}
                        </button>
                    </div>
                </div>

                {/* Right: Samples list */}
                <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-semibold text-slate-900">Danh sách mẫu</h2>
                        <span className="text-xs font-medium text-slate-500 tabular-nums">
                            {loading ? 'Đang tải...' : `${filteredSamples.length} / ${samples.length} mẫu`}
                        </span>
                    </div>

                    <input
                        type="text"
                        placeholder="Tìm kiếm mẫu đơn thuốc..."
                        value={sampleSearch}
                        onChange={e => setSampleSearch(e.target.value)}
                        className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
                    />

                    <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                        {filteredSamples.length === 0 && !loading && (
                            <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                                Không tìm thấy mẫu đơn thuốc nào.
                            </div>
                        )}
                        {filteredSamples.map(s => (
                            <div key={s.id} className={`rounded-xl border p-3.5 transition-all hover:shadow-sm ${editingId === s.id ? 'border-blue-300 bg-blue-50/30' : 'border-slate-200/80 bg-white hover:border-slate-300'}`}>
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-semibold text-sm text-slate-900 truncate">{s.name}</span>
                                            {s.status && (
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${s.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : s.status === 'INACTIVE' ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-700'}`}>
                                                    {s.status}
                                                </span>
                                            )}
                                        </div>
                                        {s.description && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{s.description}</p>}
                                        {s.drugIds && s.drugIds.length > 0 && (
                                            <div className="flex gap-1.5 flex-wrap mt-2.5">
                                                {s.drugIds.map(id => {
                                                    const d = drugs.find(x => x.id === id);
                                                    return (
                                                        <span key={id} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium">
                                                            {d ? d.name : String(id)}
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-0.5 flex-shrink-0">
                                        <Tooltip title="Xem chi tiết">
                                            <IconButton size="small" onClick={() => openDetail(s)} aria-label={`xem-${s.id}`}>
                                                <VisibilityIcon fontSize="small" className="text-slate-400 hover:text-slate-700" />
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title="Chỉnh sửa">
                                            <IconButton size="small" onClick={() => startEdit(s)} aria-label={`sua-${s.id}`}>
                                                <EditIcon fontSize="small" className="text-slate-400 hover:text-blue-600" />
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title="Xóa mẫu">
                                            <IconButton size="small" aria-label="delete" onClick={() => handleDelete(s.id)}>
                                                <DeleteIcon fontSize="small" className="text-slate-400 hover:text-rose-600" />
                                            </IconButton>
                                        </Tooltip>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

                {/* Dialog: add new drug */}
                <Dialog open={openAddDrug} onClose={() => setOpenAddDrug(false)} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0' } }}>
                    <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Thêm thuốc mới</DialogTitle>
                    <DialogContent dividers sx={{ borderColor: '#f1f5f9' }}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 0.5 }}>
                            <TextField size="small" label="Tên thuốc (có thể nhập nhiều, ngăn cách bằng dấu phẩy hoặc xuống dòng)" value={newDrugName} onChange={e => setNewDrugName(e.target.value)} fullWidth multiline rows={2} />
                            <TextField size="small" label="Tag (ví dụ: OTC)" value={newDrugTag} onChange={e => setNewDrugTag(e.target.value)} fullWidth />
                            <TextField size="small" label="Mô tả" value={newDrugDesc} onChange={e => setNewDrugDesc(e.target.value)} fullWidth multiline rows={3} />
                            <TextField size="small" label="Giá" value={newDrugPrice === '' ? '' : String(newDrugPrice)} onChange={e => setNewDrugPrice(e.target.value === '' ? '' : Number(e.target.value))} fullWidth />
                        </Box>
                    </DialogContent>
                    <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
                        <Button onClick={() => setOpenAddDrug(false)} disabled={addingDrug} sx={{ textTransform: 'none', color: '#475569' }}>Hủy</Button>
                        <Button variant="contained" onClick={async () => {
                            if (!newDrugName.trim()) { showToast('Tên thuốc là bắt buộc', 'warning'); return; }
                            setAddingDrug(true);
                            try {
                                // split by newline or comma to support bulk add
                                const rawNames = newDrugName.split(/\r?\n|,/).map(s => s.trim()).filter(Boolean);
                                const createdIds: number[] = [];
                                for (const nm of rawNames) {
                                    const payload: Partial<DrugItem> = { name: nm, tag: newDrugTag.trim() || undefined, description: newDrugDesc.trim() || undefined, price: typeof newDrugPrice === 'number' ? newDrugPrice : undefined };
                                    try {
                                        const res = await DrugAPI.createDrug(payload);
                                        if (res.success && res.data && res.data.id) createdIds.push(res.data.id);
                                    } catch (e) {
                                        console.error('createDrug failed for', nm, e);
                                    }
                                }
                                if (createdIds.length > 0) {
                                    await fetchDrugs();
                                    // add created ids to sampleLines (qty = 1), avoid duplicates
                                    setSampleLines(prev => {
                                        const prevIds = prev.map(p => p.id);
                                        const newLines = createdIds.filter(id => !prevIds.includes(id)).map(id => ({ id, qty: 1 }));
                                        return [...prev, ...newLines];
                                    });
                                    setOpenAddDrug(false);
                                    setNewDrugName(''); setNewDrugTag(''); setNewDrugDesc(''); setNewDrugPrice('');
                                } else {
                                    showToast('Không có thuốc nào được tạo (đã xảy ra lỗi)', 'error');
                                }
                            } finally {
                                setAddingDrug(false);
                            }
                        }} disabled={addingDrug} sx={{ textTransform: 'none', borderRadius: 2, bgcolor: '#0f172a', '&:hover': { bgcolor: '#1e293b' } }}>Lưu thuốc</Button>
                    </DialogActions>
                </Dialog>

                {/* Delete confirmation dialog */}
                <Dialog open={deleteConfirm.open} onClose={() => setDeleteConfirm({ open: false, id: undefined })} PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0', minWidth: 320 } }}>
                    <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Xác nhận xóa</DialogTitle>
                    <DialogContent>
                        <Typography variant="body2" sx={{ color: '#475569' }}>Bạn có chắc muốn xóa mẫu đơn thuốc này không?</Typography>
                    </DialogContent>
                    <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
                        <Button onClick={() => setDeleteConfirm({ open: false, id: undefined })} sx={{ textTransform: 'none', color: '#475569' }}>Hủy</Button>
                        <Button color="error" variant="contained" onClick={handleDeleteConfirmed} sx={{ textTransform: 'none', borderRadius: 2 }}>Xóa</Button>
                    </DialogActions>
                </Dialog>

                {/* Detail dialog for a sample */}
                <Dialog open={detailOpen} onClose={closeDetail} fullWidth maxWidth="md" PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0' } }}>
                    <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Chi tiết mẫu đơn thuốc</DialogTitle>
                    <DialogContent dividers sx={{ borderColor: '#f1f5f9' }}>
                        {detailSample ? (
                            <Box>
                                <Typography variant="h6" sx={{ fontWeight: 600, color: '#0f172a' }}>{detailSample.name}</Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{detailSample.description || 'Không có mô tả'}</Typography>
                                <TableContainer sx={{ border: '1px solid #e2e8f0', borderRadius: 2 }}>
                                    <Table size="small">
                                        <TableHead sx={{ bgcolor: '#f8fafc' }}>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 600, color: '#475569' }}>Sản phẩm</TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 600, color: '#475569' }}>Đơn giá</TableCell>
                                                <TableCell align="center" sx={{ fontWeight: 600, color: '#475569' }}>Số lượng</TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 600, color: '#475569' }}>Thành tiền</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {(() => {
                                                type SampleLine = { drugId?: number; id?: number; quantity?: number; qty?: number };
                                                const lines: SampleLine[] = (detailSample as unknown as { lines?: SampleLine[] }).lines || (detailSample.drugIds || []).map((id: number) => ({ drugId: id, quantity: 1 }));
                                                return lines.map((ln: SampleLine, idx: number) => {
                                                    const id = ln.drugId ?? ln.id;
                                                    const qty = ln.quantity ?? ln.qty ?? 1;
                                                    const d = typeof id === 'number' ? drugs.find(x => x.id === id) : undefined;
                                                    const price = (typeof id === 'number' ? (prices[id] ?? d?.price) : undefined) || 0;
                                                    return (
                                                        <TableRow key={idx}>
                                                            <TableCell>{d ? d.name : String(id)}</TableCell>
                                                            <TableCell align="right">{price.toLocaleString('vi-VN')} đ</TableCell>
                                                            <TableCell align="center">{qty}</TableCell>
                                                            <TableCell align="right">{(price * qty).toLocaleString('vi-VN')} đ</TableCell>
                                                        </TableRow>
                                                    );
                                                });
                                            })()}
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            </Box>
                        ) : null}
                    </DialogContent>
                    <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
                        <Button onClick={closeDetail} variant="outlined" size="small" sx={{ textTransform: 'none', borderRadius: 2 }}>Đóng</Button>
                    </DialogActions>
                </Dialog>
        </div>
    );
};

export default PrescriptionSamplePage;

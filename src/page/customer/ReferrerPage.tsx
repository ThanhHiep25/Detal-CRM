import { useMemo, useState } from 'react';
import {
    Box, Grid, Paper, Typography, Button, TextField, FormControl,
    InputLabel, Select, MenuItem, RadioGroup, FormControlLabel, Radio, Stack
} from "@mui/material";
import SearchIcon from '@mui/icons-material/Search';
import { Share2, Plus, Users, UserCheck, Handshake } from 'lucide-react';
import { toast } from 'react-toastify';
import { referrers as initialReferrers } from '@/data/data';

const inputStyles = {
  '& .MuiFilledInput-root': {
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    backgroundColor: '#f8fafc',
    transition: 'background-color 0.2s, border-color 0.2s, box-shadow 0.2s',
    '&:hover': { backgroundColor: '#f1f5f9', borderColor: '#cbd5e1' },
    '&.Mui-focused': { backgroundColor: '#ffffff', borderColor: '#3b82f6', boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.12)' },
    '&::before, &::after': { display: 'none' },
  },
  '& .MuiInputLabel-root': { color: '#64748b', '&.Mui-focused': { color: '#2563eb' } },
};

interface Referrer {
    id: string;
    type?: string;
    name: string;
    phone: string;
    phone2?: string;
    email?: string;
    branch?: string;
    address?: string;
    notes?: string;
}

const SEED_REFERRERS: Referrer[] = [
    ...initialReferrers,
    {
        id: 'EM0128',
        type: 'Nhân viên',
        name: 'Nguyễn Minh Hoàng',
        phone: '0901234567',
        phone2: '',
        email: 'hoang.nm@nhakhoa.local',
        branch: 'q1',
        address: '123 Nguyễn Huệ, Q.1, TP.HCM',
    },
    {
        id: 'EM0129',
        type: 'Cộng tác viên',
        name: 'Trần Thị Bích Ngọc',
        phone: '0938112233',
        phone2: '',
        email: 'ngoc.ctv@example.com',
        branch: 'q3',
        address: '456 Võ Văn Tần, Q.3, TP.HCM',
    },
];

export function ReferrerPage() {
    const [referrerList, setReferrerList] = useState<Referrer[]>(SEED_REFERRERS);
    const [selectedReferrerId, setSelectedReferrerId] = useState<string>(SEED_REFERRERS[1]?.id || SEED_REFERRERS[0]?.id || '');
    const [searchTerm, setSearchTerm] = useState('');
    const [referrerType, setReferrerType] = useState<string>('ALL');
    const [isCreating, setIsCreating] = useState(false);
    const [formData, setFormData] = useState<Referrer>(
        SEED_REFERRERS[1] || SEED_REFERRERS[0]
    );

    const filteredReferrers = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return referrerList.filter(r => {
            if (referrerType !== 'ALL' && (r.type || '') !== referrerType) return false;
            if (!q) return true;
            return (
                r.name.toLowerCase().includes(q) ||
                r.id.toLowerCase().includes(q) ||
                r.phone.toLowerCase().includes(q)
            );
        });
    }, [referrerList, referrerType, searchTerm]);

    const handleSelectReferrer = (event: React.ChangeEvent<HTMLInputElement>) => {
        const newId = event.target.value;
        setIsCreating(false);
        setSelectedReferrerId(newId);
        const selectedData = referrerList.find(r => r.id === newId);
        if (selectedData) setFormData({ ...selectedData });
    };

    const handleInputChange = (field: keyof Referrer) => (event: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({ ...prev, [field]: event.target.value }));
    };

    const handleStartCreate = () => {
        const nextNum = 130 + referrerList.length;
        const newId = `EM0${nextNum}`;
        setIsCreating(true);
        setSelectedReferrerId('');
        setFormData({
            id: newId,
            type: 'Cộng tác viên',
            name: '',
            phone: '',
            phone2: '',
            email: '',
            branch: 'q1',
            address: '',
            notes: '',
        });
    };

    const handleSave = () => {
        if (!formData.name.trim()) {
            toast.error('Vui lòng nhập tên người giới thiệu');
            return;
        }
        if (isCreating) {
            setReferrerList(prev => [formData, ...prev]);
            setSelectedReferrerId(formData.id);
            setIsCreating(false);
            toast.success(`Đã thêm người giới thiệu ${formData.name} (Demo)`);
        } else {
            setReferrerList(prev => prev.map(r => (r.id === formData.id ? { ...formData } : r)));
            toast.success(`Đã cập nhật thông tin ${formData.name} (Demo)`);
        }
    };

    const handleHide = () => {
        if (!selectedReferrerId) return;
        const remaining = referrerList.filter(r => r.id !== selectedReferrerId);
        setReferrerList(remaining);
        if (remaining.length > 0) {
            setSelectedReferrerId(remaining[0].id);
            setFormData({ ...remaining[0] });
        } else {
            handleStartCreate();
        }
        toast.info('Đã ẩn người giới thiệu khỏi danh sách (Demo)');
    };

    const empCount = referrerList.filter(r => r.type === 'Nhân viên').length;
    const partnerCount = referrerList.filter(r => r.type === 'Cộng tác viên').length;

    return (
        <div className="w-full space-y-5">

            {/* Header */}
            <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 flex-shrink-0">
                        <Share2 className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Người giới thiệu</h1>
                        <p className="text-slate-500 text-sm mt-0.5">Tra cứu, thêm mới và cập nhật thông tin nhân viên / cộng tác viên giới thiệu</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleStartCreate}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 transition-colors shadow-sm self-start sm:self-auto"
                >
                    <Plus className="w-4 h-4" />
                    Thêm người giới thiệu
                </button>
            </div>

            {/* 3 Summary KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Tổng người giới thiệu</p>
                        <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{referrerList.length}</p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                        <Users className="w-5 h-5" />
                    </div>
                </div>
                <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Nhân viên</p>
                        <p className="text-2xl font-bold text-blue-600 mt-1 tabular-nums">{empCount}</p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                        <UserCheck className="w-5 h-5" />
                    </div>
                </div>
                <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Cộng tác viên</p>
                        <p className="text-2xl font-bold text-indigo-600 mt-1 tabular-nums">{partnerCount}</p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <Handshake className="w-5 h-5" />
                    </div>
                </div>
            </div>

            <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, border: '1px solid #e2e8f0', borderRadius: '16px', backgroundColor: '#fff' }}>
                <Grid container spacing={3}>
                    {/* Cột trái */}
                    <Grid item xs={12} md={4}>
                        <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-3 h-full">
                            <div className="flex items-center gap-2">
                                <FormControl size="small" sx={{ minWidth: 125, '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#fff' } }}>
                                    <InputLabel>Loại</InputLabel>
                                    <Select label="Loại" value={referrerType} onChange={(e) => setReferrerType(e.target.value)}>
                                        <MenuItem value="ALL">Tất cả</MenuItem>
                                        <MenuItem value="Nhân viên">Nhân viên</MenuItem>
                                        <MenuItem value="Cộng tác viên">Cộng tác viên</MenuItem>
                                    </Select>
                                </FormControl>
                                <TextField
                                    fullWidth
                                    size="small"
                                    placeholder="Tìm mã, tên, SĐT..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    InputProps={{ startAdornment: <SearchIcon fontSize="small" sx={{ mr: 0.75, color: '#94a3b8' }} /> }}
                                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', backgroundColor: '#fff' } }}
                                />
                            </div>

                            <div>
                                <Typography variant="caption" sx={{ fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                    Danh sách ({filteredReferrers.length})
                                </Typography>
                                <RadioGroup value={selectedReferrerId} onChange={handleSelectReferrer} sx={{ mt: 1, maxHeight: 380, overflowY: 'auto' }}>
                                    {filteredReferrers.map(r => (
                                        <FormControlLabel
                                            key={r.id}
                                            value={r.id}
                                            sx={{
                                                mx: 0,
                                                mb: 0.75,
                                                px: 1.5,
                                                py: 0.75,
                                                borderRadius: '10px',
                                                border: selectedReferrerId === r.id ? '1px solid #bfdbfe' : '1px solid transparent',
                                                backgroundColor: selectedReferrerId === r.id ? '#eff6ff' : 'transparent',
                                                '&:hover': { backgroundColor: selectedReferrerId === r.id ? '#eff6ff' : '#f1f5f9' },
                                            }}
                                            control={<Radio size="small" />}
                                            label={
                                                <Box>
                                                    <Typography variant="body2" fontWeight={600} color="#0f172a">{r.name}</Typography>
                                                    <Typography variant="caption" color="#64748b" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                                                        {r.id} • {r.phone} {r.type ? `• ${r.type}` : ''}
                                                    </Typography>
                                                </Box>
                                            }
                                        />
                                    ))}
                                    {filteredReferrers.length === 0 && (
                                        <p className="text-xs text-slate-400 text-center py-6">Không tìm thấy người giới thiệu phù hợp</p>
                                    )}
                                </RadioGroup>
                            </div>
                        </div>
                    </Grid>

                    {/* Cột phải: Form chi tiết */}
                    <Grid item xs={12} md={8}>
                        <div className="p-4 sm:p-5 rounded-xl border border-slate-200/70 bg-white">
                            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-base">
                                        {(formData.name || 'N').charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <p className="text-xs uppercase tracking-wider text-slate-400 font-medium">
                                            {isCreating ? 'Tạo mới người giới thiệu' : 'Hồ sơ chi tiết'}
                                        </p>
                                        <h2 className="text-base font-semibold text-slate-900">
                                            {formData.name || 'Chưa đặt tên'} <span className="text-xs font-medium text-slate-400 tabular-nums">({formData.id})</span>
                                        </h2>
                                    </div>
                                </div>
                                <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                                    {formData.type || 'Cộng tác viên'}
                                </span>
                            </div>

                            <Grid container spacing={2}>
                                <Grid item xs={12} md={4}><TextField disabled fullWidth label="Mã" value={formData.id || ''} variant="filled" sx={inputStyles} InputLabelProps={{ shrink: true }} /></Grid>
                                <Grid item xs={12} md={4}>
                                    <FormControl fullWidth variant="filled" sx={inputStyles}>
                                        <InputLabel shrink>Phân loại</InputLabel>
                                        <Select value={formData.type || 'Cộng tác viên'} onChange={(e) => setFormData(prev => ({ ...prev, type: String(e.target.value) }))}>
                                            <MenuItem value="Nhân viên">Nhân viên</MenuItem>
                                            <MenuItem value="Cộng tác viên">Cộng tác viên</MenuItem>
                                        </Select>
                                    </FormControl>
                                </Grid>
                                <Grid item xs={12} md={4}><TextField fullWidth label="Tên" value={formData.name || ''} onChange={handleInputChange('name')} variant="filled" sx={inputStyles} InputLabelProps={{ shrink: true }} /></Grid>
                                <Grid item xs={12} md={6}><TextField fullWidth label="Điện thoại" value={formData.phone || ''} onChange={handleInputChange('phone')} variant="filled" sx={inputStyles} InputLabelProps={{ shrink: true }} /></Grid>
                                <Grid item xs={12} md={6}><TextField fullWidth label="Điện thoại 2" placeholder="Nhập số điện thoại phụ" value={formData.phone2 || ''} onChange={handleInputChange('phone2')} variant="filled" sx={inputStyles} InputLabelProps={{ shrink: true }} /></Grid>
                                <Grid item xs={12} md={6}><TextField fullWidth label="Email" placeholder="Nhập email" value={formData.email || ''} onChange={handleInputChange('email')} variant="filled" sx={inputStyles} InputLabelProps={{ shrink: true }} /></Grid>
                                <Grid item xs={12} md={6}>
                                    <FormControl fullWidth variant="filled" sx={inputStyles}>
                                        <InputLabel shrink>Chi nhánh</InputLabel>
                                        <Select value={formData.branch || 'q1'} onChange={(e) => setFormData(prev => ({ ...prev, branch: String(e.target.value) }))}>
                                            <MenuItem value="q1">Nha khoa - Quận 1</MenuItem>
                                            <MenuItem value="q3">Nha khoa - Quận 3</MenuItem>
                                        </Select>
                                    </FormControl>
                                </Grid>
                                <Grid item xs={12}><TextField fullWidth label="Địa chỉ" placeholder="Nhập địa chỉ" value={formData.address || ''} onChange={handleInputChange('address')} variant="filled" sx={inputStyles} InputLabelProps={{ shrink: true }} /></Grid>
                                <Grid item xs={12}><TextField fullWidth label="Ghi chú" multiline rows={3} placeholder="Ghi chú thêm..." value={formData.notes || ''} onChange={handleInputChange('notes')} variant="filled" sx={inputStyles} InputLabelProps={{ shrink: true }} /></Grid>
                            </Grid>

                            {/* Các nút hành động */}
                            <Stack direction="row" justifyContent="flex-end" spacing={1.5} sx={{ mt: 3, borderTop: '1px solid #f1f5f9', pt: 2.5 }}>
                                <Button
                                    variant="outlined"
                                    onClick={() => {
                                        const orig = referrerList.find(r => r.id === selectedReferrerId);
                                        if (orig) { setFormData({ ...orig }); setIsCreating(false); }
                                    }}
                                    sx={{ textTransform: 'none', borderRadius: '10px', borderColor: '#e2e8f0', color: '#475569' }}
                                >
                                    Đặt lại
                                </Button>
                                {!isCreating && (
                                    <Button variant="outlined" color="error" onClick={handleHide} sx={{ textTransform: 'none', borderRadius: '10px' }}>
                                        Ẩn
                                    </Button>
                                )}
                                <Button
                                    variant="contained"
                                    disableElevation
                                    onClick={handleSave}
                                    sx={{ textTransform: 'none', borderRadius: '10px', backgroundColor: '#0f172a', '&:hover': { backgroundColor: '#1e293b' }, px: 3, fontWeight: 600 }}
                                >
                                    {isCreating ? 'Thêm mới' : 'Lưu thay đổi'}
                                </Button>
                            </Stack>
                        </div>
                    </Grid>
                </Grid>
            </Paper>
        </div>
    );
}

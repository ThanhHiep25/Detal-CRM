import React, { useEffect, useState } from 'react';
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Box,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
  Typography,
} from '@mui/material';
import { Edit, Delete, ChevronLeft, MapPin, FileText, Code, Building2, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DentalInfoAPI, { DentalInfo } from '@/services/dentalinfo';

interface UserData {
  username?: string;
  email?: string;
  role?: string;
  avatar_url?: string;
}

const DentalInfoManagement: React.FC = () => {
  const navigate = useNavigate();
  const [dentalInfos, setDentalInfos] = useState<DentalInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);
  const [formData, setFormData] = useState<DentalInfo>({
    name: '',
    code: '',
    address: '',
    description: '',
    active: true,
  });
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  // Kiểm tra quyền truy cập
  useEffect(() => {
    try {
      const userData = localStorage.getItem('user');
      if (userData) {
        const user: UserData = JSON.parse(userData);
        if (user.role === 'ROLE_ADMIN') {
          setIsAuthorized(true);
        } else {
          setMessage({ type: 'error', text: 'Bạn không có quyền truy cập trang này' });
          setTimeout(() => navigate('/'), 2000);
        }
      } else {
        setMessage({ type: 'error', text: 'Vui lòng đăng nhập' });
        setTimeout(() => navigate('/'), 2000);
      }
    } catch (err) {
      console.error("Error checking authorization:", err);
      setMessage({ type: 'error', text: 'Lỗi xác thực' });
      setTimeout(() => navigate('/'), 2000);
    }
  }, [navigate]);

  // Tải danh sách
  const fetchDentalInfos = async () => {
    setLoading(true);
    const response = await DentalInfoAPI.getAll();
    if (response.success && response.data) {
      setDentalInfos(response.data);
    } else {
      setMessage({ type: 'error', text: response.error || 'Lỗi khi tải dữ liệu' });
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isAuthorized) {
      fetchDentalInfos();
    }
  }, [isAuthorized]);

  // Mở dialog để tạo mới
  const handleOpenDialog = () => {
    setFormData({
      name: '',
      code: '',
      address: '',
      description: '',
      active: true,
    });
    setEditingId(null);
    setOpenDialog(true);
  };

  // Mở dialog để chỉnh sửa
  const handleEditClick = (item: DentalInfo) => {
    setFormData(item);
    setEditingId(item.id || null);
    setOpenDialog(true);
  };

  // Lưu (tạo mới hoặc cập nhật)
  const handleSave = async () => {
    if (!formData.name.trim()) {
      setMessage({ type: 'error', text: 'Vui lòng nhập tên phòng khám' });
      return;
    }

    let response;
    if (editingId) {
      response = await DentalInfoAPI.update(editingId, formData);
    } else {
      response = await DentalInfoAPI.create(formData);
    }

    if (response.success) {
      setMessage({ type: 'success', text: response.message || 'Thành công' });
      setOpenDialog(false);
      fetchDentalInfos();
    } else {
      setMessage({ type: 'error', text: response.error || 'Lỗi' });
    }
  };

  // Xóa
  const handleDelete = async (id: number) => {
    const response = await DentalInfoAPI.delete(id);
    if (response.success) {
      setMessage({ type: 'success', text: response.message || 'Thành công' });
      setDeleteConfirm(null);
      fetchDentalInfos();
    } else {
      setMessage({ type: 'error', text: response.error || 'Lỗi' });
    }
  };

  // Cập nhật form
  const handleInputChange = (field: keyof DentalInfo, value: unknown) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        {!isAuthorized ? (
          <Box className="flex justify-center items-center flex-col gap-4" style={{ height: '70vh' }}>
            <CircularProgress />
            <p className="text-slate-500 text-sm">Đang xác thực quyền truy cập...</p>
          </Box>
        ) : (
          <>
            {/* Header */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-2xl px-6 py-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <button
                  onClick={() => window.history.back()}
                  className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 flex items-center justify-center text-slate-600 dark:text-slate-300 transition flex-shrink-0"
                  aria-label="Quay lại"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">Quản lý thông tin phòng khám</h1>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Thiết lập hồ sơ cơ sở nha khoa và trạng thái hoạt động</p>
                </div>
              </div>
              <button
                onClick={handleOpenDialog}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-medium shadow-sm transition self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                Thêm phòng khám
              </button>
            </div>

            {message && (
              <Alert severity={message.type} onClose={() => setMessage(null)} sx={{ borderRadius: 3 }}>
                {message.text}
              </Alert>
            )}

            {loading ? (
              <Box className="flex justify-center items-center" style={{ height: '320px' }}>
                <CircularProgress />
              </Box>
            ) : dentalInfos.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center text-sm text-slate-400">
                Chưa có thông tin phòng khám nào.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {dentalInfos.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white break-words">
                          {item.name}
                        </h2>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border flex-shrink-0 ${item.active ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${item.active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                          {item.active ? 'Hoạt động' : 'Đóng cửa'}
                        </span>
                      </div>

                      {item.code && (
                        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                          <Code className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-mono font-semibold bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded">{item.code}</span>
                        </div>
                      )}

                      {item.address && (
                        <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                          <MapPin className="w-3.5 h-3.5 mt-0.5 text-slate-400 flex-shrink-0" />
                          <span className="break-words">{item.address}</span>
                        </div>
                      )}

                      {item.description && (
                        <div className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <FileText className="w-3.5 h-3.5 mt-0.5 text-slate-400 flex-shrink-0" />
                          <p className="line-clamp-3 break-words">{item.description}</p>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        #{item.id}{item.updatedAt ? ` • ${new Date(item.updatedAt).toLocaleDateString('vi-VN')}` : ''}
                      </div>
                      <div className="flex items-center gap-1">
                        <Tooltip title="Chỉnh sửa">
                          <IconButton size="small" onClick={() => handleEditClick(item)}>
                            <Edit className="w-4 h-4 text-slate-400 hover:text-blue-600" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Xóa">
                          <IconButton size="small" onClick={() => setDeleteConfirm(item.id || null)}>
                            <Delete className="w-4 h-4 text-slate-400 hover:text-rose-600" />
                          </IconButton>
                        </Tooltip>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Dialog Tạo/Sửa */}
            <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0' } }}>
              <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>
                {editingId ? 'Chỉnh sửa phòng khám' : 'Thêm phòng khám mới'}
              </DialogTitle>
              <DialogContent dividers sx={{ borderColor: '#f1f5f9', display: 'flex', flexDirection: 'column', gap: 2 }}>
                <TextField
                  size="small"
                  label="Tên phòng khám *"
                  fullWidth
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Ví dụ: Nha Khoa Quốc Tế"
                />
                <TextField
                  size="small"
                  label="Mã (Code)"
                  fullWidth
                  value={formData.code || ''}
                  onChange={(e) => handleInputChange('code', e.target.value)}
                  placeholder="Ví dụ: NKQT-01"
                />
                <TextField
                  size="small"
                  label="Địa chỉ"
                  fullWidth
                  value={formData.address || ''}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  placeholder="Ví dụ: 123 Nguyễn Huệ, Q.1, TP.HCM"
                />
                <TextField
                  size="small"
                  label="Mô tả"
                  fullWidth
                  multiline
                  rows={3}
                  value={formData.description || ''}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Nhập mô tả chi tiết về phòng khám"
                />
                <label className="flex items-center gap-2.5 p-3 bg-slate-50 border border-slate-200/80 rounded-xl cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formData.active !== false}
                    onChange={(e) => handleInputChange('active', e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600"
                  />
                  <span className="text-sm font-medium text-slate-700">Phòng khám đang hoạt động</span>
                </label>
              </DialogContent>
              <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
                <Button onClick={() => setOpenDialog(false)} sx={{ textTransform: 'none', color: '#475569' }}>
                  Hủy
                </Button>
                <Button onClick={handleSave} variant="contained" sx={{ textTransform: 'none', borderRadius: 2, bgcolor: '#0f172a', '&:hover': { bgcolor: '#1e293b' } }}>
                  {editingId ? 'Lưu thay đổi' : 'Tạo mới'}
                </Button>
              </DialogActions>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteConfirm !== null} onClose={() => setDeleteConfirm(null)} PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0', minWidth: 320 } }}>
              <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>
                Xác nhận xóa
              </DialogTitle>
              <DialogContent>
                <Typography variant="body2" sx={{ color: '#475569' }}>
                  Bạn có chắc chắn muốn xóa phòng khám này không? Hành động này không thể hoàn tác.
                </Typography>
              </DialogContent>
              <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
                <Button onClick={() => setDeleteConfirm(null)} sx={{ textTransform: 'none', color: '#475569' }}>
                  Hủy
                </Button>
                <Button
                  onClick={() => deleteConfirm !== null && handleDelete(deleteConfirm)}
                  variant="contained"
                  color="error"
                  sx={{ textTransform: 'none', borderRadius: 2 }}
                >
                  Xóa
                </Button>
              </DialogActions>
            </Dialog>
          </>
        )}
      </div>
    </div>
  );
};

export default DentalInfoManagement;

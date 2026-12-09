'use client'

import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';
import { motion } from "framer-motion";
import { LoaderCircle, Undo2, Edit2, Trash2 } from 'lucide-react';
import { UserAPI, UserMe, UserProfile, AppointmentHistory, Service, Dentist, ApiResponse } from '@/services/user';

const ProfilePage: React.FC = () => {
    const [userMe, setUserMe] = useState<UserMe | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [appointments, setAppointments] = useState<AppointmentHistory[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isEditing, setIsEditing] = useState<boolean>(false);
    const [formData, setFormData] = useState<UserProfile | null>(null);
    const [error, setError] = useState<string>('');
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});

    // New states for appointment editing
    const [editingAppointmentId, setEditingAppointmentId] = useState<number | null>(null);
    const [appointmentEditData, setAppointmentEditData] = useState<{
        scheduledTime?: string;
        notes?: string;
        serviceId?: number | null;
        dentistId?: number | null;
    } | null>(null);
    const [services, setServices] = useState<Service[]>([]);
    const [dentists, setDentists] = useState<Dentist[]>([]);
    const [actionLoading, setActionLoading] = useState<boolean>(false);
    // Sorting state for appointment history
    const [sortBy, setSortBy] = useState<'date' | 'dentist' | 'service' | null>('date');
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

    const sortedAppointments = useMemo(() => {
        const getDentistName = (rec: AppointmentHistory) =>
            (rec.dentistName ?? rec.dentistUsername ?? (dentists.find(d => d.id === rec.dentistId)?.name) ?? '').toLowerCase();
        const getServiceName = (rec: AppointmentHistory) =>
            (rec.serviceName ?? rec.service?.name ?? (services.find(s => s.id === rec.serviceId)?.name) ?? '').toLowerCase();

        const copy = [...appointments];
        copy.sort((a, b) => {
            if (sortBy === 'dentist') {
                const A = getDentistName(a);
                const B = getDentistName(b);
                if (A < B) return sortDir === 'asc' ? -1 : 1;
                if (A > B) return sortDir === 'asc' ? 1 : -1;
                return 0;
            }
            if (sortBy === 'service') {
                const A = getServiceName(a);
                const B = getServiceName(b);
                if (A < B) return sortDir === 'asc' ? -1 : 1;
                if (A > B) return sortDir === 'asc' ? 1 : -1;
                return 0;
            }
            // default: date
            const da = new Date(a.scheduledTime).getTime();
            const db = new Date(b.scheduledTime).getTime();
            return sortDir === 'asc' ? da - db : db - da;
        });
        return copy;
    }, [appointments, sortBy, sortDir, dentists, services]);

    // UI helpers
    const renderStatusBadge = (status?: string) => {
        const map: Record<string, string> = {
            PENDING: 'bg-yellow-100 text-yellow-800',
            CONFIRMED: 'bg-blue-100 text-blue-800',
            COMPLETED: 'bg-green-100 text-green-800',
            CANCELLED: 'bg-red-100 text-red-800',
        };
        const cls = (status && map[status]) || 'bg-gray-100 text-gray-800';
        return (
            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${cls}`}>
                {status}
            </span>
        );
    };

    useEffect(() => {
        const fetchAll = async () => {
            setIsLoading(true);
            setError('');
            try {
                const [meRes, profileRes, historyRes] = await Promise.all([
                    UserAPI.me(),
                    UserAPI.getProfile(),
                    UserAPI.getAppointmentHistory()
                ]);
                if (!meRes.success || !profileRes.success || !historyRes.success) {
                    setError('Không thể tải dữ liệu người dùng.');
                    setIsLoading(false);
                    return;
                }
                setUserMe(meRes.data);
                setProfile(profileRes.data as UserProfile);
                setFormData(profileRes.data as UserProfile);
                setAppointments(historyRes.data as AppointmentHistory[]);
            } catch (err) {
                console.error(err);
                setError('Lỗi khi tải dữ liệu người dùng.');
            } finally {
                setIsLoading(false);
            }
        };
        fetchAll();
    }, []);

    // Helpers to fetch services and dentists when needed
    const fetchServicesAndDentists = async () => {
        try {
            const [svcRes, dRes] = await Promise.all([UserAPI.getServices(), UserAPI.getDentists()]);
            if (svcRes.success) setServices(svcRes.data);
            if (dRes.success) setDentists(dRes.data);
        } catch (e) {
            console.error('Failed to load services or dentists', e);
        }
    };

    const openAppointmentEditor = async (record: AppointmentHistory) => {
        // allow editing only when appointment is PENDING
        if (record.status !== 'PENDING') return;
        await fetchServicesAndDentists();
        setEditingAppointmentId(record.id);
        // convert ISO to datetime-local value
        const toLocalInput = (iso?: string) => {
            if (!iso) return '';
            const d = new Date(iso);
            const tzOffset = d.getTimezoneOffset() * 60000; // offset in ms
            const local = new Date(d.getTime() - tzOffset);
            return local.toISOString().slice(0, 16);
        };
            setAppointmentEditData({
                scheduledTime: toLocalInput(record.scheduledTime),
                notes: record.notes ?? record.note ?? '',
                serviceId: record.service?.id ?? record.serviceId ?? null,
                dentistId: record.dentistId ?? null,
            });
    };

    const closeAppointmentEditor = () => {
        setEditingAppointmentId(null);
        setAppointmentEditData(null);
    };

    const handleAppointmentFieldChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        if (!appointmentEditData) return;
        const { name, value } = e.target;
        setAppointmentEditData({ ...appointmentEditData, [name]: value });
    };

    const saveAppointmentChanges = async (id: number) => {
        if (!appointmentEditData) return;
        setActionLoading(true);
        setError('');
        try {
            // convert datetime-local back to ISO
            const scheduledLocal = appointmentEditData.scheduledTime;
            let scheduledIso: string | undefined = undefined;
            if (scheduledLocal) {
                // scheduledLocal is like '2025-09-15T10:00'
                const localDate = new Date(scheduledLocal);
                scheduledIso = localDate.toISOString();
            }

            const payload: Record<string, unknown> = {};
            if (scheduledIso) payload.scheduledTime = scheduledIso;
            if (appointmentEditData.notes !== undefined) payload.notes = appointmentEditData.notes;
            if (appointmentEditData.serviceId) payload.service = { id: Number(appointmentEditData.serviceId) };
            // dentist is read-only in UI; do not include dentistId in update payload to avoid accidental changes

            const res = await UserAPI.updateAppointment(id, payload);
            if (res.success) {
                // refresh appointment list (use current user id to avoid extra /me call)
                const historyRes = await UserAPI.getAppointmentHistory({ userId: userMe?.id });
                if (historyRes && historyRes.success) setAppointments(historyRes.data);
                closeAppointmentEditor();
            } else {
                setError(res.message || 'Cập nhật lịch hẹn thất bại.');
            }
        } catch (err) {
            console.error(err);
            setError('Lỗi khi cập nhật lịch hẹn.');
        } finally {
            setActionLoading(false);
        }
    };

    const cancelAppointment = async (id: number, status?: string) => {
        // Only allow cancelling when status is PENDING
        if (status && status !== 'PENDING') return;
        if (!confirm('Bạn có chắc muốn hủy lịch hẹn này?')) return;
        setActionLoading(true);
        setError('');
        try {
            const res = await UserAPI.cancelAppointment(id) as ApiResponse<unknown>;
            if (res && res.success) {
                // optimistic: remove from local list to reflect deletion immediately
                setAppointments(prev => prev.filter(a => a.id !== id));
                toast.success('Hủy lịch hẹn thành công');
            } else {
                const msg = (res && res.message) || 'Hủy lịch hẹn thất bại.';
                setError(msg);
                toast.error(msg);
            }
        } catch (err) {
            console.error(err);
            setError('Lỗi khi hủy lịch hẹn.');
            toast.error('Lỗi khi hủy lịch hẹn.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleEdit = () => {
        setIsEditing(true);
    };

    const handleCancelEdit = () => {
        // Reset form data to original profile data
        setFormData(profile);
        setFormErrors({});
        setIsEditing(false);
    };

    const handleSave = async () => {
        if (!formData) return;
        setIsLoading(true);
        setError('');
        // client-side validation
        const ok = validateForm(formData);
        if (!ok) {
            setIsLoading(false);
            setError('Vui lòng sửa các lỗi trong biểu mẫu trước khi lưu.');
            return;
        }
        try {
            const res = await UserAPI.updateProfile(formData);
            if (res.success) {
                setProfile(res.data);
                setFormData(res.data);
                setIsEditing(false);
            } else {
                setError(res.message || 'Cập nhật thông tin thất bại.');
            }
        } catch (err) {
            console.error(err);
            setError('Lỗi khi cập nhật thông tin.');
        } finally {
            setIsLoading(false);
        }
    };

    // Validation helpers
    const phoneRegex = /^(?:\+84|0)\d{9}$/; // +84xxxxxxxxx or 0xxxxxxxxx (10 digits)
    const validateForm = (data: UserProfile) => {
        const errs: Record<string, string> = {};
        // phone (optional but if present must match VN pattern)
        if (data.phone) {
            const cleaned = String(data.phone).trim();
            if (!phoneRegex.test(cleaned)) errs.phone = 'Số điện thoại không hợp lệ. Ví dụ: 0912345678 hoặc +84912345678';
        }
        // birthDate (optional but if present must be a valid date and reasonable age)
        if (data.birthDate) {
            const d = new Date(data.birthDate);
            if (Number.isNaN(d.getTime())) {
                errs.birthDate = 'Ngày sinh không hợp lệ.';
            } else {
                const age = new Date().getFullYear() - d.getFullYear();
                if (age < 0 || age > 120) errs.birthDate = 'Ngày sinh không hợp lệ.';
            }
        }
        // address (optional but reasonable length)
        if (data.address && String(data.address).trim().length > 0 && String(data.address).trim().length < 3) {
            errs.address = 'Địa chỉ quá ngắn.';
        }
        setFormErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (formData) {
            setFormData({
                ...formData,
                [e.target.name]: e.target.value,
            });
        }
    };
    

    if (isLoading) {
        return (
            <div className="flex flex-col justify-center items-center h-screen bg-gray-100">
                <LoaderCircle className="animate-spin text-blue-500" size={68} />
            </div>
        );
    }

    if (error || !userMe || !profile) {
        return (
            <div className="flex justify-center items-center h-screen bg-gray-100">
                <div className="text-xl font-semibold text-red-500">{error || 'Không tìm thấy dữ liệu người dùng.'}</div>
            </div>
        );
    }

    // Variants cho các animation
    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 },
    };

    const tableRowVariants = {
        hidden: { opacity: 0, x: -20 },
        visible: { opacity: 1, x: 0, transition: { duration: 0.3 } },
        
    };

    return (
        <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
            <div className="max-w-5xl mx-auto space-y-5">
                {/* Top Header */}
                <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-4 shadow-sm flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                        <button
                            onClick={() => window.history.back()}
                            className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 transition flex-shrink-0"
                            aria-label="Quay lại"
                        >
                            <Undo2 className="w-4 h-4" />
                        </button>
                        <div>
                            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Hồ sơ cá nhân</h1>
                            <p className="text-xs sm:text-sm text-slate-500">Quản lý thông tin cá nhân và lịch sử đặt hẹn của bạn</p>
                        </div>
                    </div>
                    <div>
                        {isEditing ? (
                            <div className="flex gap-2">
                                <button
                                    onClick={handleCancelEdit}
                                    className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleSave}
                                    className="px-4 py-2 text-xs sm:text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-sm transition"
                                >
                                    Lưu thay đổi
                                </button>
                            </div>
                        ) : (
                            <button
                                onClick={handleEdit}
                                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-sm transition"
                            >
                                <Edit2 className="w-3.5 h-3.5" />
                                Chỉnh sửa
                            </button>
                        )}
                    </div>
                </div>

                {/* Thông tin cá nhân */}
                <motion.div
                    className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8 flex flex-col md:flex-row items-center md:items-start gap-6 sm:gap-8"
                    variants={itemVariants}
                    initial="hidden"
                    animate="visible"
                >
                    <div className="relative flex-shrink-0">
                        <img
                            src={profile.avatarUrl || userMe.avatarUrl || '/images/default-avatar.jpg'}
                            alt="Ảnh đại diện"
                            className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-2 border-slate-100 shadow-sm"
                        />
                        <div className="absolute bottom-1 right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white shadow-sm" title="Đang hoạt động" />
                    </div>

                    <div className="w-full flex-grow">
                        {isEditing ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-slate-600 mb-1">Số điện thoại</label>
                                    <input type="text" name="phone" value={formData?.phone || ''} onChange={handleInputChange}
                                        className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition" placeholder="Nhập số điện thoại" />
                                    {formErrors.phone && <div className="text-xs text-rose-600 mt-1">{formErrors.phone}</div>}
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-600 mb-1">Ngày sinh</label>
                                    <input type="date" name="birthDate" value={formData?.birthDate || ''} onChange={handleInputChange}
                                        className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition" />
                                    {formErrors.birthDate && <div className="text-xs text-rose-600 mt-1">{formErrors.birthDate}</div>}
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-medium text-slate-600 mb-1">Địa chỉ</label>
                                    <input type="text" name="address" value={formData?.address || ''} onChange={handleInputChange}
                                        className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition" placeholder="Nhập địa chỉ của bạn" />
                                    {formErrors.address && <div className="text-xs text-rose-600 mt-1">{formErrors.address}</div>}
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-medium text-slate-600 mb-1.5">Giới tính</label>
                                    <div className="flex items-center gap-2">
                                        {(['male', 'female', 'other'] as const).map((g) => (
                                            <button
                                                key={g}
                                                type="button"
                                                aria-pressed={formData?.gender === g}
                                                onClick={() => formData && setFormData({ ...formData, gender: g })}
                                                className={`px-4 py-1.5 rounded-xl text-xs font-medium transition ${formData?.gender === g ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'}`}
                                            >
                                                {g === 'male' ? 'Nam' : g === 'female' ? 'Nữ' : 'Khác'}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="text-center md:text-left">
                                    <h2 className="text-2xl font-bold text-slate-900">
                                        {userMe.fullName || userMe.username || 'Chưa cập nhật tên'}
                                    </h2>
                                    <p className="text-sm text-slate-500 mt-0.5">{userMe.email || 'Chưa cập nhật email'}</p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                                    <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                                        <div className="text-xs font-medium text-slate-400">Điện thoại</div>
                                        <div className="text-sm font-semibold text-slate-800 mt-0.5 tabular-nums">{profile.phone || userMe.phone || 'Chưa cập nhật'}</div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                                        <div className="text-xs font-medium text-slate-400">Ngày sinh</div>
                                        <div className="text-sm font-semibold text-slate-800 mt-0.5 tabular-nums">{profile.birthDate || userMe.birthDate || 'Chưa cập nhật'}</div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                                        <div className="text-xs font-medium text-slate-400">Giới tính</div>
                                        <div className="text-sm font-semibold text-slate-800 mt-0.5">
                                            {(() => {
                                                const g = (profile.gender || userMe.gender || '').toLowerCase();
                                                if (g === 'male' || g === 'nam') return 'Nam';
                                                if (g === 'female' || g === 'nữ' || g === 'nu') return 'Nữ';
                                                if (g === 'other' || g === 'khác') return 'Khác';
                                                return 'Chưa cập nhật';
                                            })()}
                                        </div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                                        <div className="text-xs font-medium text-slate-400">Địa chỉ</div>
                                        <div className="text-sm font-semibold text-slate-800 mt-0.5 truncate" title={profile.address || userMe.address || ''}>{profile.address || userMe.address || 'Chưa cập nhật'}</div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </motion.div>

                {/* Thông tin tài khoản (3 KPI cards) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Ngày tạo tài khoản</div>
                        <div className="text-lg font-bold text-slate-900 mt-1 tabular-nums">{userMe.createdAt ? new Date(userMe.createdAt).toLocaleDateString('vi-VN') : '-'}</div>
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Cập nhật gần nhất</div>
                        <div className="text-lg font-bold text-slate-900 mt-1 tabular-nums">{userMe.updatedAt ? new Date(userMe.updatedAt).toLocaleDateString('vi-VN') : '-'}</div>
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                        <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">Vai trò</div>
                        <div className="text-lg font-bold text-blue-700 mt-1">{userMe.role || '-'}</div>
                    </div>
                </div>

                {/* Lịch sử đặt hẹn */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h2 className="text-base font-semibold text-slate-900">Lịch sử đặt hẹn</h2>
                        <span className="text-xs font-medium text-slate-500 tabular-nums">{sortedAppointments.length} lịch hẹn</span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                            <thead className="bg-slate-50/90 text-slate-500 text-xs font-semibold uppercase tracking-wider border-b border-slate-200/80">
                                <tr>
                                    <th className="py-3.5 px-4 text-left">Ngày hẹn</th>
                                    <th className="py-3.5 px-4 text-left">Trạng thái</th>
                                    <th className="py-3.5 px-4 text-left">Ghi chú</th>
                                    <th className="py-3.5 px-4 text-left">
                                        <button onClick={() => {
                                            if (sortBy === 'dentist') setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
                                            else { setSortBy('dentist'); setSortDir('asc'); }
                                        }} className="flex items-center gap-1.5 hover:text-slate-800 transition-colors uppercase">
                                            Bác sĩ
                                            {sortBy === 'dentist' && (sortDir === 'asc' ? '▲' : '▼')}
                                        </button>
                                    </th>
                                    <th className="py-3.5 px-4 text-left">Dịch vụ</th>
                                    <th className="py-3.5 px-4 text-right">Hành động</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {sortedAppointments.length === 0 ? (
                                    <tr><td colSpan={6} className="text-center py-10 text-sm text-slate-400">Không có lịch sử đặt hẹn.</td></tr>
                                ) : sortedAppointments.map((record) => (
                                    <React.Fragment key={record.id}>
                                        <motion.tr
                                            className="hover:bg-slate-50/80 transition-colors"
                                            variants={tableRowVariants}
                                        >
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <div className="font-medium text-slate-900 tabular-nums">{new Date(record.scheduledTime).toLocaleString('vi-VN')}</div>
                                                <div className="text-xs text-slate-500">{record.branchName ?? ''}</div>
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                {renderStatusBadge(record.status)}
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-600">
                                                {(() => {
                                                    const fullNote = String(record.note ?? record.notes ?? '');
                                                    return (
                                                        <div className="max-w-[220px] truncate" title={fullNote}>
                                                            {fullNote || '-'}
                                                        </div>
                                                    );
                                                })()}
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-800">
                                                {record.dentistName ?? record.dentistUsername ?? (dentists.find(d => d.id === record.dentistId)?.name) ?? '-'}
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">
                                                {record.serviceName ?? record.service?.name ?? (services.find(s => s.id === record.serviceId)?.name) ?? '-'}
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap text-right">
                                                <div className="flex gap-1 items-center justify-end">
                                                    <button
                                                        aria-label="Chỉnh sửa"
                                                        title={record.status === 'PENDING' ? "Chỉnh sửa" : "Chỉ có thể chỉnh sửa khi trạng thái PENDING"}
                                                        disabled={record.status !== 'PENDING'}
                                                        onClick={() => openAppointmentEditor(record)}
                                                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 disabled:opacity-35 disabled:pointer-events-none transition"
                                                    >
                                                        <Edit2 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        aria-label="Hủy"
                                                        title={record.status === 'PENDING' ? "Hủy lịch hẹn" : "Chỉ có thể hủy khi trạng thái PENDING"}
                                                        disabled={record.status !== 'PENDING'}
                                                        onClick={() => cancelAppointment(record.id, record.status)}
                                                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-35 disabled:pointer-events-none transition"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </motion.tr>

                                        {editingAppointmentId === record.id && appointmentEditData && (
                                            <tr className="bg-slate-50/90">
                                                <td className="px-4 py-4" colSpan={6}>
                                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5 items-end">
                                                        <div>
                                                            <label className="text-xs font-medium text-slate-600 mb-1 block">Ngày & giờ</label>
                                                            <input name="scheduledTime" type="datetime-local" value={appointmentEditData.scheduledTime || ''} onChange={handleAppointmentFieldChange}
                                                                className="w-full border border-slate-200 bg-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
                                                        </div>
                                                        <div>
                                                            <label className="text-xs font-medium text-slate-600 mb-1 block">Dịch vụ</label>
                                                            <select name="serviceId" value={appointmentEditData.serviceId ?? ''} onChange={handleAppointmentFieldChange}
                                                                className="w-full border border-slate-200 bg-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20">
                                                                <option value="">(Giữ nguyên)</option>
                                                                {services.map(s => (
                                                                    <option key={s.id} value={s.id}>{s.name} - {s.price}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="text-xs font-medium text-slate-600 mb-1 block">Nha sĩ</label>
                                                            <input
                                                                type="text"
                                                                value={(appointmentEditData?.dentistId != null && dentists.find(d => d.id === Number(appointmentEditData.dentistId))?.name) || record.dentistUsername || ''}
                                                                disabled
                                                                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-100 text-slate-500 cursor-not-allowed"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="text-xs font-medium text-slate-600 mb-1 block">Ghi chú</label>
                                                            <input name="notes" type="text" value={appointmentEditData.notes || ''} onChange={handleAppointmentFieldChange}
                                                                className="w-full border border-slate-200 bg-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
                                                        </div>
                                                    </div>
                                                    <div className="mt-3.5 flex gap-2 justify-end">
                                                        <button
                                                            onClick={closeAppointmentEditor}
                                                            disabled={actionLoading}
                                                            className="px-4 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition disabled:opacity-50">
                                                            Hủy
                                                        </button>
                                                        <button
                                                            onClick={() => saveAppointmentChanges(record.id)}
                                                            disabled={actionLoading}
                                                            className="px-4 py-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-sm transition disabled:opacity-50">
                                                            {actionLoading ? 'Đang lưu...' : 'Lưu thay đổi'}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;

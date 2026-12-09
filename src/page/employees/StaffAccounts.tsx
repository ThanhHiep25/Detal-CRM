import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Trash2, Ban, ChevronLeft, ChevronRight, UserPen, ShieldCheck } from "lucide-react";
import { UserAPI } from "../../services/user";
import { AuthAPI } from "../../services/auth";
import RoleAPI, { type RoleItem } from '../../services/role';
import type { ApiResponse, UserProfile } from "../../services/user";
import { FaFileCsv, FaLock, FaEye, FaEyeSlash } from "react-icons/fa";
import { Avatar, CircularProgress } from "@mui/material";

type AccountStatus = "ACTIVATE" | "DEACTIVATED" | "BLOCKED";

type Role = string;

type Account = {
  id: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: Role;
  status: AccountStatus;
  enabled?: boolean;
  profileId?: number;
  createdAt: string; // ISO
  avatar?: string;
};

// Loại bỏ 'any' bằng cách định nghĩa các kiểu cụ thể
type EditableAccount = Omit<Account, "id" | "createdAt" | "status" | "role"> & {
  id: number;
  _file?: File;
  name: string;
  email: string;
  role?: Role;
};

type EditingErrors = {
  [K in keyof EditableAccount]?: string;
};

// ---------------- Config ----------------
const PAGE_SIZE = 12;


// ---------------- Helpers ----------------
function downloadCSV(rows: Record<string, unknown>[], filename = "export.csv") {
  if (!rows.length) {
    toast.info("Không có dữ liệu để xuất.");
    return;
  }
  const keys = Object.keys(rows[0]);
  const csv = [keys.join(","), ...rows.map(r => keys.map(k => `"${String(r[k] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
}

// Cải tiến: validateAccount nhận EditableAccount hoặc Partial<Account>
// Regex: Tên chỉ cho phép chữ cái (bao gồm tiếng Việt) và khoảng trắng
const NAME_REGEX = /^[\p{L}\s]+$/u;
// Regex: SĐT bắt đầu bằng 0 và có đúng 10 chữ số
const PHONE_REGEX = /^0\d{9}$/;

function validateAccount(a: Partial<EditableAccount>): EditingErrors {
  const errors: EditingErrors = {};
  if (!a.name || !String(a.name).trim()) {
    errors.name = "Tên không được để trống";
  } else if (!NAME_REGEX.test(String(a.name).trim())) {
    errors.name = "Tên không được chứa ký tự đặc biệt hoặc số";
  }
  if (!a.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(a.email))) errors.email = "Email không hợp lệ";
  if (a.phone && !PHONE_REGEX.test(String(a.phone))) errors.phone = "SĐT phải bắt đầu bằng 0 và có đúng 10 số";
  return errors;
}

// Upload stub (replace with real Cloudinary upload or API)
async function uploadAvatarStub(file: File): Promise<string> {
  await new Promise(r => setTimeout(r, 600));
  return URL.createObjectURL(file);
}

// ---------------- Component ----------------
export default function StaffAccountsAdmin() {
  // data
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // UI
  const [view, setView] = useState<"cards" | "table">("cards");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | AccountStatus>("");
  const [roleFilter, setRoleFilter] = useState<"" | string>("");
  const [page, setPage] = useState(1);
  const [roles, setRoles] = useState<RoleItem[]>([]);

  // selection + bulk
  const [selected, setSelected] = useState<Record<number, boolean>>({});

  // edit modal
  const [editing, setEditing] = useState<EditableAccount | null>(null);
  const [editingErrors, setEditingErrors] = useState<EditingErrors>({});
  const [passwordInput, setPasswordInput] = useState<{ newPassword: string; confirm: string }>({ newPassword: '', confirm: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{ title: string; message: string; confirmLabel?: string; isDanger?: boolean; onConfirm: () => void } | null>(null);
  const [isAdmin] = useState<boolean>(true); // toggle to demo role-based controls

  // load from API (extracted so we can re-use after updates)
  const loadAccounts = async () => {
    setLoading(true);
    try {
      const res = await UserAPI.getUsers();
      if (res && res.success && Array.isArray(res.data)) {
        const mapped: Account[] = (res.data as unknown[]).map((u) => {
          const uu = u as Record<string, unknown>;
          const profile = uu['profile'] as Record<string, unknown> | undefined;
          const enabled = !!uu['enabled'];
          const roleFromEntity = (uu['roleEntity'] && (uu['roleEntity'] as Record<string, unknown>)['name']) ? String((uu['roleEntity'] as Record<string, unknown>)['name']) : undefined;
          return {
            id: Number(uu['id'] ?? 0),
            name: String(uu['fullName'] ?? uu['username'] ?? uu['email'] ?? ''),
            email: String(uu['email'] ?? ''),
            phone: (profile && profile['phone']) ? String(profile['phone']) : (uu['phone'] ? String(uu['phone']) : undefined),
            address: profile && profile['address'] ? String(profile['address']) : undefined,
            role: roleFromEntity ?? String(uu['role'] ?? 'user'),
            status: enabled ? 'ACTIVATE' : 'DEACTIVATED',
            enabled,
            profileId: profile && typeof profile['id'] === 'number' ? (profile['id'] as number) : undefined,
            createdAt: String(uu['createdAt'] ?? new Date().toISOString()),
            avatar: String(uu['avatarUrl'] ?? (profile && profile['avatarUrl']) ?? '') || undefined
          } as Account;
        });
        setAccounts(mapped);
      } else {
        toast.error(res?.message || 'Không lấy được danh sách người dùng');
      }

      // load roles after accounts are available (best-effort)
      try {
        const rres = await RoleAPI.getRoles();
        if (rres && rres.success) setRoles(rres.data || []);
      } catch (err) {
        console.warn('Failed to load roles', err);
      }
    } catch (err) {
      console.error(err);
      toast.error('Lỗi mạng hoặc hệ thống');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAccounts(); }, []);

  // derived
  const filtered = useMemo(() => {
    return accounts.filter(a => {
      const bySearch = a.name.toLowerCase().includes(search.toLowerCase()) || a.email.toLowerCase().includes(search.toLowerCase());
      const byStatus = statusFilter ? a.status === statusFilter : true;
      const byRole = roleFilter ? a.role === roleFilter : true;
      return bySearch && byStatus && byRole;
    });
  }, [accounts, search, statusFilter, roleFilter]);

  // derive role options: prefer roles from API, fallback to values found on accounts
  const roleOptions = useMemo(() => {
    if (roles && roles.length > 0) return roles.map(r => String(r.name));
    return Array.from(new Set(accounts.map(a => String(a.role || '')))).filter(Boolean);
  }, [roles, accounts]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = useMemo(() => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filtered, page]);

  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [totalPages, page]);

  // selection helpers
  const toggleSelect = (id: number) => setSelected(s => ({ ...s, [id]: !s[id] }));
  const selectAllPage = (on: boolean) => {
    const slice = pageItems.reduce<Record<number, boolean>>((acc, it) => ({ ...acc, [it.id]: on }), {});
    setSelected(prev => ({ ...prev, ...slice }));
  };

  // actions
  const openEdit = (acct: Account) => {
    setEditing({ ...acct });
    setEditingErrors({});
    setPasswordInput({ newPassword: '', confirm: '' });
    setShowPassword(false);
  };
  const closeEdit = () => { setEditing(null); setEditingErrors({}); setPasswordInput({ newPassword: '', confirm: '' }); setShowPassword(false); };



  const saveEditing = async () => {
    if (!editing || editing.id == null) return;
    const errors = validateAccount(editing);
    if (Object.keys(errors).length) { setEditingErrors(errors); toast.error("Có lỗi dữ liệu"); return; }

    try {
      // upload if has file
      const file = editing._file;
      let avatarUrl = editing.avatar;
      if (file) avatarUrl = await uploadAvatarStub(file);

      // find profileId for this user
      const acct = accounts.find(a => a.id === editing.id);
      const profileId = acct?.profileId;

      // build profile payload
      const profilePayload: Record<string, unknown> = {};
      if (typeof profileId === 'number') profilePayload.id = profileId;
      if (editing.phone) profilePayload.phone = editing.phone;
      if (editing.address) profilePayload.address = editing.address;
      if (avatarUrl) profilePayload.avatarUrl = avatarUrl;

      // user-level payload (name/email/role). Include roleEntity (id + name) when available to match backend shape.
      const userPayload: Record<string, unknown> = { fullName: editing.name, email: editing.email, role: editing.role };
      const matchedRole = roles.find(r => String(r.name) === String(editing.role));
      if (matchedRole) {
        userPayload.roleEntity = { id: matchedRole.id, name: matchedRole.name };
      }

      if (profileId) {
        const res = (await UserAPI.updateProfile(profilePayload)) as ApiResponse<UserProfile>;
          if (res && res.success) {
            const pdata = res.data as UserProfile;
            // merge profile changes locally (temporary)
            setAccounts(prev => prev.map(a => a.id === editing.id ? {
              ...a,
              name: editing.name ?? a.name,
              email: editing.email ?? a.email,
              phone: pdata.phone ?? (editing.phone ?? a.phone),
              address: pdata.address ?? (editing.address ?? a.address),
              avatar: avatarUrl ?? a.avatar
            } : a));

            // persist user-level fields
            try {
              const ures = await UserAPI.updateUser(editing.id, userPayload);
              if (ures && ures.success && ures.data) {
                const ud = ures.data as unknown as Record<string, unknown>;
                const roleName = ud.role ?? (ud.roleEntity && (ud.roleEntity as Record<string, unknown>).name) ?? editing.role;
                setAccounts(prev => prev.map(a => a.id === editing.id ? ({ ...a, role: String(roleName ?? a.role), name: String(ud.fullName ?? editing.name ?? a.name), email: String(ud.email ?? editing.email ?? a.email) }) as Account : a));
              }
            } catch (err) {
              console.warn('updateUser failed', err);
              toast.warn('Cập nhật vai trò/thuộc tính người dùng thất bại');
            }

            toast.success("Lưu thành công");
            closeEdit();
            // refresh only the updated user from server
            try {
              const fres = await UserAPI.getUserById(editing.id);
              if (fres && fres.success && fres.data) {
                const mapped = mapUserToAccount(fres.data as unknown as Record<string, unknown>);
                setAccounts(prev => prev.map(a => a.id === editing.id ? mapped : a));
              }
            } catch (err) {
              console.warn('Failed to refresh user after save', err);
            }
          } else {
            toast.error(res?.message || "Cập nhật hồ sơ thất bại");
          }
      } else {
        // no profile id -> update user resource and local fallback
        try {
          const ures = await UserAPI.updateUser(editing.id, userPayload);
          if (ures && ures.success && ures.data) {
            const ud = ures.data as unknown as Record<string, unknown>;
            const roleName = ud.role ?? (ud.roleEntity && (ud.roleEntity as Record<string, unknown>).name) ?? editing.role;
            setAccounts(prev => prev.map(a => a.id === editing.id ? ({ ...a, role: String(roleName ?? a.role), name: String(ud.fullName ?? editing.name ?? a.name), email: String(ud.email ?? editing.email ?? a.email), avatar: avatarUrl ?? a.avatar }) as Account : a));
            toast.success('Lưu thành công');
            closeEdit();
            // refresh only the updated user
            try {
              const fres = await UserAPI.getUserById(editing.id);
              if (fres && fres.success && fres.data) {
                const mapped = mapUserToAccount(fres.data as unknown as Record<string, unknown>);
                setAccounts(prev => prev.map(a => a.id === editing.id ? mapped : a));
              }
            } catch (err) {
              console.warn('Failed to refresh user after save', err);
            }
          } else {
            // fallback local update
            setAccounts(prev => prev.map(a => a.id === editing.id ? { ...a, name: editing.name ?? a.name, email: editing.email ?? a.email, phone: editing.phone ?? a.phone, address: editing.address ?? a.address, avatar: avatarUrl ?? a.avatar, role: editing.role ?? a.role } : a));
            toast.info('Cập nhật cục bộ; user chưa tồn tại hoàn chỉnh trên server.');
            closeEdit();
            // attempt to refresh the single user — harmless if server has no new data
            try {
              const fres = await UserAPI.getUserById(editing.id);
              if (fres && fres.success && fres.data) {
                const mapped = mapUserToAccount(fres.data as unknown as Record<string, unknown>);
                setAccounts(prev => prev.map(a => a.id === editing.id ? mapped : a));
              }
            } catch (err) {
              console.warn('Failed to refresh user after local update', err);
            }
          }
        } catch (err) {
          console.error(err);
          toast.error('Lưu thất bại');
        }
      }
    } catch (err) {
      console.error(err); toast.error("Lưu thất bại");
    }
  };

  const toggleStatus = async (id: number) => {
    const acct = accounts.find(a => a.id === id);
    if (!acct) return;
    // determine new enabled state
    const newEnabled = !acct.enabled;
    try {
      const res = await UserAPI.updateUserEnabled(id, newEnabled);
      if (res && res.success) {
        setAccounts(prev => prev.map(a => a.id === id ? { ...a, enabled: newEnabled, status: newEnabled ? 'ACTIVATE' : 'DEACTIVATED' } : a));
        toast.success('Cập nhật trạng thái thành công');
      } else {
        const msg = String(res?.message ?? '');
        if (msg.includes("Column 'email' cannot be null") || msg.includes("email') cannot be null") || (msg.toLowerCase().includes('email') && msg.toLowerCase().includes('null'))) {
          toast.error('Cập nhật thất bại: email bị null trên server. Vui lòng kiểm tra thông tin user.');
        } else {
          toast.error(res?.message || 'Cập nhật trạng thái thất bại');
        }
      }
    } catch (err) {
      console.error(err);
      toast.error('Lỗi hệ thống. Không thể cập nhật trạng thái');
    }
  };

  const blockAccount = (id: number) => {
    if (!isAdmin) { toast.error("Không có quyền"); return; }
    setAccounts(prev => prev.map(a => a.id === id ? { ...a, status: "BLOCKED" } : a));
    toast.success("Khóa tài khoản");
  };

  const deleteAccount = (id: number) => {
    if (!isAdmin) { toast.error("Không có quyền"); return; }
    setConfirmAction({
      title: "Xác nhận xóa tài khoản",
      message: "Bạn có chắc muốn xóa tài khoản này? Hành động này không thể hoàn tác.",
      confirmLabel: "Xóa",
      isDanger: true,
      onConfirm: () => {
        setAccounts(prev => prev.filter(a => a.id !== id));
        toast.success("Đã xóa");
      }
    });
  };

  // reset password for a specific account via admin endpoint
  const resetPassword = async () => {
    if (!editing) return;
    const np = passwordInput.newPassword.trim();
    const cf = passwordInput.confirm.trim();
    
    // Validation checks
    if (!np) { toast.error('Vui lòng nhập mật khẩu mới'); return; }
    if (np.length < 8) { toast.error('Mật khẩu phải có ít nhất 8 ký tự'); return; }
    
    // Regex validation: at least one uppercase letter
    if (!/[A-Z]/.test(np)) {
      toast.error('Mật khẩu phải có ít nhất một chữ cái viết hoa');
      return;
    }
    
    // Regex validation: at least one number
    if (!/[0-9]/.test(np)) {
      toast.error('Mật khẩu phải có ít nhất một chữ số');
      return;
    }
    
    // Regex validation: at least one special character
    if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(np)) {
      toast.error('Mật khẩu phải có ít nhất một ký tự đặc biệt (!@#$%^&*...)');
      return;
    }
    
    if (np !== cf) { toast.error('Xác nhận mật khẩu không khớp'); return; }
    
    try {
      const res = await AuthAPI.adminResetPassword({ usernameOrEmail: editing.email, newPassword: np });
      if (res && res.success) {
        toast.success('Đổi mật khẩu thành công. Người dùng sẽ cần đăng nhập lại.');
        setPasswordInput({ newPassword: '', confirm: '' });
      } else {
        toast.error(res?.message || 'Đổi mật khẩu thất bại');
      }
    } catch (err) {
      console.error(err);
      toast.error('Lỗi hệ thống khi đổi mật khẩu');
    }
  };

  // bulk
  const bulkDeleteSelected = () => {
    const ids = Object.keys(selected).filter(k => selected[Number(k)]).map(k => Number(k));
    if (!ids.length) { toast.info("Chưa chọn bản ghi"); return; }
    setConfirmAction({
      title: "Xác nhận xóa hàng loạt",
      message: `Bạn có chắc muốn xóa ${ids.length} tài khoản đã chọn?`,
      confirmLabel: "Xóa",
      isDanger: true,
      onConfirm: () => {
        setAccounts(prev => prev.filter(a => !ids.includes(a.id)));
        setSelected({});
        toast.success("Xóa hàng loạt thành công");
      }
    });
  };

  const bulkExportSelected = () => {
    const ids = Object.keys(selected).filter(k => selected[Number(k)]).map(k => Number(k));
    const rows = accounts.filter(a => ids.includes(a.id)).map(a => ({ id: a.id, name: a.name, email: a.email, role: a.role, status: a.status }));
    downloadCSV(rows, "selected_accounts.csv");
  };

  // export visible
  const exportVisible = () => {
    const rows = filtered.map(a => ({ id: a.id, name: a.name, email: a.email, role: a.role, status: a.status }));
    downloadCSV(rows, "accounts_visible.csv");
  };

  if (loading) return <div className="w-full h-[80vh] flex items-center justify-center">
    <CircularProgress />
  </div>;
  return (
    <div className="w-full space-y-5">
      <div className="w-full space-y-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 flex-shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
                Quản lý tài khoản <span className="text-sm font-normal text-slate-500 tabular-nums">({accounts.length})</span>
              </h1>
              <p className="text-slate-500 text-sm mt-0.5">Phân quyền, kiểm soát trạng thái hoạt động và xuất danh sách tài khoản</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setView(v => v === "cards" ? "table" : "cards")} className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-sm font-medium transition">
              {view === "cards" ? "Chuyển bảng" : "Chuyển thẻ"}
            </button>
            <button onClick={exportVisible} className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-medium flex items-center gap-2 shadow-sm">
              <FaFileCsv /> Xuất danh sách
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              className="border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-700 w-full focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
              placeholder="Tìm tên hoặc email..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
            />
            <select
              className="border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value as AccountStatus | ""); setPage(1); }}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="ACTIVATE">Hoạt động</option>
              <option value="DEACTIVATED">Ngừng</option>
              <option value="BLOCKED">Bị khóa</option>
            </select>
            <select
              className="border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
              value={roleFilter}
              onChange={e => { setRoleFilter(e.target.value as string | ""); setPage(1); }}
            >
              <option value="">Tất cả vai trò</option>
              {roleOptions.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <div className="flex flex-wrap gap-2 justify-end items-center">
              {(search || statusFilter || roleFilter) && (
                <button
                  onClick={() => { setSearch(""); setStatusFilter(""); setRoleFilter(""); setPage(1); }}
                  className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
                >
                  Đặt lại
                </button>
              )}
              <button onClick={() => selectAllPage(true)} className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/70 rounded-xl transition">Chọn trang</button>
              <button onClick={() => selectAllPage(false)} className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition">Bỏ chọn</button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 justify-between items-center mt-3.5 pt-3 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-500">
              Hiển thị <span className="text-slate-700 font-semibold tabular-nums">{pageItems.length}</span> / <span className="tabular-nums">{filtered.length}</span> tài khoản
            </div>
            <div className="flex gap-2">
              <button onClick={bulkExportSelected} className="px-3.5 py-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-sm transition">Xuất chọn</button>
              <button onClick={bulkDeleteSelected} className="px-3.5 py-1.5 text-xs font-medium bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 rounded-xl transition">Xóa chọn</button>
            </div>
          </div>
        </div>

        {/* Main view */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-4 sm:p-5">
          {view === "cards" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {pageItems.map(a => (
                <div
                  key={a.id}
                  className={`rounded-2xl border p-4 transition-all hover:shadow-md ${selected[a.id] ? 'border-blue-300 bg-blue-50/40 ring-2 ring-blue-500/10' : 'border-slate-200/80 bg-white hover:border-slate-300/80'}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-full bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center font-semibold uppercase flex-shrink-0">
                      {a.name?.[0] ?? 'U'}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-slate-900 truncate">{a.name}</div>
                          <div className="text-xs text-slate-500 truncate">{a.email}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-medium bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full">
                          {a.role}
                        </span>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${a.status === 'ACTIVATE' ? 'bg-emerald-50 text-emerald-700' : a.status === 'BLOCKED' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${a.status === 'ACTIVATE' ? 'bg-emerald-500' : a.status === 'BLOCKED' ? 'bg-rose-500' : 'bg-amber-500'}`} />
                          {a.status === 'ACTIVATE' ? 'Hoạt động' : a.status === 'BLOCKED' ? 'Bị khóa' : 'Tạm ngừng'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 cursor-pointer select-none">
                      <input type="checkbox" className="rounded border-slate-300 text-blue-600 focus:ring-blue-500/20" checked={!!selected[a.id]} onChange={() => toggleSelect(a.id)} />
                      Chọn
                    </label>
                    <div className="flex gap-1 items-center">
                      <button title="Chỉnh sửa" onClick={() => openEdit(a)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"><UserPen className="w-4 h-4" /></button>
                      {isAdmin && <button onClick={() => blockAccount(a.id)} title="Khóa tài khoản" className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"><Ban className="w-4 h-4" /></button>}

                      <label className="inline-flex items-center cursor-pointer select-none ml-1">
                        <input
                          type="checkbox"
                          aria-label={a.enabled ? 'Đang hoạt động' : 'Đã ngừng hoạt động'}
                          checked={!!a.enabled}
                          onChange={() => {
                            if (a.enabled) {
                              setConfirmAction({
                                title: "Ngừng hoạt động tài khoản",
                                message: `Xác nhận ngừng hoạt động tài khoản "${a.name}"?`,
                                confirmLabel: "Xác nhận",
                                isDanger: false,
                                onConfirm: () => toggleStatus(a.id)
                              });
                              return;
                            }
                            toggleStatus(a.id);
                          }}
                          className="sr-only"
                        />
                        <span className={`${a.enabled ? 'bg-emerald-500' : 'bg-slate-200'} w-9 h-5 rounded-full relative inline-block transition-colors`}>
                          <span className={`transform transition-transform inline-block w-4 h-4 bg-white rounded-full shadow-sm absolute top-0.5 ${a.enabled ? 'left-4.5' : 'left-0.5'}`} />
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200/80">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50/90 text-slate-500 text-xs font-semibold uppercase tracking-wider border-b border-slate-200/80">
                  <tr>
                    <th className="py-3.5 px-4 text-left"><input type="checkbox" className="rounded border-slate-300" onChange={(e) => selectAllPage(e.target.checked)} /></th>
                    <th className="py-3.5 px-4 text-left">Mã</th>
                    <th className="py-3.5 px-4 text-left">Tài khoản</th>
                    <th className="py-3.5 px-4 text-left">Email</th>
                    <th className="py-3.5 px-4 text-center">Vai trò</th>
                    <th className="py-3.5 px-4 text-center">Trạng thái</th>
                    <th className="py-3.5 px-4 text-left">Ngày tạo</th>
                    <th className="py-3.5 px-4 text-center">Kích hoạt</th>
                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageItems.map(a => (
                    <tr key={a.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4"><input type="checkbox" className="rounded border-slate-300" checked={!!selected[a.id]} onChange={() => toggleSelect(a.id)} /></td>
                      <td className="py-3.5 px-4 text-slate-500 tabular-nums font-medium">#{a.id}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar src={a.name} alt={a.name} />
                          <span className="font-medium text-slate-900">{a.name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{a.email}</td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                          {a.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${a.status === 'ACTIVATE' ? 'bg-emerald-50 text-emerald-700' : a.status === 'BLOCKED' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${a.status === 'ACTIVATE' ? 'bg-emerald-500' : a.status === 'BLOCKED' ? 'bg-rose-500' : 'bg-amber-500'}`} />
                          {a.status === 'ACTIVATE' ? 'Hoạt động' : a.status === 'BLOCKED' ? 'Bị khóa' : 'Tạm ngừng'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 tabular-nums">{new Date(a.createdAt).toLocaleDateString()}</td>
                      <td className="py-3.5 px-4 text-center">
                        <label className="inline-flex items-center cursor-pointer select-none">
                          <input type="checkbox" checked={!!a.enabled} onChange={() => {
                            if (a.enabled) {
                              setConfirmAction({
                                title: "Ngừng hoạt động tài khoản",
                                message: `Xác nhận ngừng hoạt động tài khoản "${a.name}"?`,
                                confirmLabel: "Xác nhận",
                                isDanger: false,
                                onConfirm: () => toggleStatus(a.id)
                              });
                              return;
                            }
                            toggleStatus(a.id);
                          }} className="sr-only" />
                          <span className={`${a.enabled ? 'bg-emerald-500' : 'bg-slate-200'} w-9 h-5 rounded-full relative inline-block transition-colors`}>
                            <span className={`transform transition-transform inline-block w-4 h-4 bg-white rounded-full shadow-sm absolute top-0.5 ${a.enabled ? 'left-4.5' : 'left-0.5'}`} />
                          </span>
                        </label>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button title="Chỉnh sửa" onClick={() => openEdit(a)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"><UserPen className="w-4 h-4" /></button>
                          {isAdmin && <button title="Khóa tài khoản" onClick={() => blockAccount(a.id)} className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"><Ban className="w-4 h-4" /></button>}
                          <button title="Xóa tài khoản" onClick={() => deleteAccount(a.id)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-center gap-2 mt-2">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} className="p-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-600 shadow-sm transition"><ChevronLeft className="w-4 h-4" /></button>
          <div className="px-4 py-1.5 bg-white rounded-xl border border-slate-200 text-sm font-medium text-slate-700 shadow-sm tabular-nums">{page} / {totalPages}</div>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} className="p-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-600 shadow-sm transition"><ChevronRight className="w-4 h-4" /></button>
        </div>
      </div>

      {/* Edit modal */}
      <AnimatePresence>
        {editing && (
          <motion.div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="bg-white rounded-2xl shadow-xl border border-slate-200/80 w-full max-w-lg max-h-[90vh] overflow-y-auto" initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }}>
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur z-10">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
                    <UserPen className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">Chỉnh sửa tài khoản</h3>
                    <p className="text-xs text-slate-500">Cập nhật thông tin và phân quyền người dùng</p>
                  </div>
                </div>
                <button onClick={closeEdit} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition text-lg leading-none" aria-label="Đóng">×</button>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Họ & tên</label>
                    <input
                      className={`w-full border bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition ${editingErrors.name ? 'border-rose-400' : 'border-slate-200'}`}
                      value={editing.name ?? ''}
                      onChange={e => setEditing(prev => ({
                        ...(prev as EditableAccount),
                        name: e.target.value
                      }))}
                    />
                    {editingErrors.name && <div className="text-rose-500 text-xs mt-1">{editingErrors.name}</div>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">SĐT</label>
                    <input
                      className={`w-full border bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition ${editingErrors.phone ? 'border-rose-400' : 'border-slate-200'}`}
                      value={editing.phone ?? ''}
                      onChange={e => setEditing(prev => ({
                        ...(prev as EditableAccount),
                        phone: e.target.value
                      }))}
                    />
                    {editingErrors.phone && <div className="text-rose-500 text-xs mt-1">{editingErrors.phone}</div>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                    <input
                      className={`w-full border bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition ${editingErrors.email ? 'border-rose-400' : 'border-slate-200'}`}
                      value={editing.email ?? ''}
                      onChange={e => setEditing(prev => ({
                        ...(prev as EditableAccount),
                        email: e.target.value
                      }))}
                    />
                    {editingErrors.email && <div className="text-rose-500 text-xs mt-1">{editingErrors.email}</div>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Vai trò</label>
                    <select
                      className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
                      value={editing.role ?? ''}
                      onChange={e => setEditing(prev => ({ ...(prev as EditableAccount), role: e.target.value }))}
                    >
                      <option value="">Chọn vai trò</option>
                      {roleOptions.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4 mt-2 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">Đổi mật khẩu (ADMIN)</label>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <button
                        type="button"
                        className="text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                        onClick={() => setShowPassword(v => !v)}
                      >
                        {showPassword ? <FaEyeSlash /> : <FaEye />} {showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      </button>
                    </div>
                  </div>
                  
                  {/* Password requirements */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-xs text-slate-600 grid grid-cols-2 gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className={passwordInput.newPassword.length >= 6 ? 'text-emerald-600 font-bold' : 'text-slate-400'}>✓</span>
                      <span>Tối thiểu 8 ký tự</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={/[A-Z]/.test(passwordInput.newPassword) ? 'text-emerald-600 font-bold' : 'text-slate-400'}>✓</span>
                      <span>Ít nhất 1 chữ hoa</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={/[0-9]/.test(passwordInput.newPassword) ? 'text-emerald-600 font-bold' : 'text-slate-400'}>✓</span>
                      <span>Ít nhất 1 chữ số</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(passwordInput.newPassword) ? 'text-emerald-600 font-bold' : 'text-slate-400'}>✓</span>
                      <span>1 ký tự đặc biệt</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Mật khẩu mới"
                      className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
                      value={passwordInput.newPassword}
                      onChange={e => setPasswordInput(prev => ({ ...prev, newPassword: e.target.value }))}
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Nhập lại mật khẩu"
                      className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
                      value={passwordInput.confirm}
                      onChange={e => setPasswordInput(prev => ({ ...prev, confirm: e.target.value }))}
                    />
                  </div>
                  <div className="flex justify-end">
                    <button onClick={resetPassword} className="px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 text-xs font-medium rounded-xl flex items-center gap-1.5 transition">
                      <FaLock /> Đổi mật khẩu
                    </button>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex justify-end gap-2.5 rounded-b-2xl">
                <button onClick={closeEdit} className="px-4 py-2 text-sm font-medium text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition">Hủy</button>
                <button onClick={saveEditing} className="px-4 py-2 text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-sm flex items-center gap-2 transition">Lưu thay đổi</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirm action modal */}
      <AnimatePresence>
        {confirmAction && (
          <motion.div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="bg-white rounded-2xl shadow-xl border border-slate-200/80 w-full max-w-sm overflow-hidden" initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }}>
              <div className="px-6 py-4 border-b border-slate-100">
                <h3 className="text-base font-semibold text-slate-900">{confirmAction.title}</h3>
              </div>
              <div className="px-6 py-4 text-sm text-slate-600">
                {confirmAction.message}
              </div>
              <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-100 flex justify-end gap-2">
                <button onClick={() => setConfirmAction(null)} className="px-4 py-1.5 text-sm font-medium text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition">Hủy</button>
                <button
                  onClick={() => { confirmAction.onConfirm(); setConfirmAction(null); }}
                  className={`px-4 py-1.5 text-sm font-medium text-white rounded-xl shadow-sm transition ${confirmAction.isDanger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-slate-900 hover:bg-slate-800'}`}
                >
                  {confirmAction.confirmLabel || 'Xác nhận'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Map a raw user object returned by UserAPI.getUserById (or list) into local Account shape
function mapUserToAccount(uu: Record<string, unknown>): Account {
  const profile = uu['profile'] as Record<string, unknown> | undefined;
  const enabled = !!uu['enabled'];
  const roleFromEntity = (uu['roleEntity'] && (uu['roleEntity'] as Record<string, unknown>)['name']) ? String((uu['roleEntity'] as Record<string, unknown>)['name']) : undefined;
  return {
    id: Number(uu['id'] ?? 0),
    name: String(uu['fullName'] ?? uu['username'] ?? uu['email'] ?? ''),
    email: String(uu['email'] ?? ''),
    phone: (profile && profile['phone']) ? String(profile['phone']) : (uu['phone'] ? String(uu['phone']) : undefined),
    address: profile && profile['address'] ? String(profile['address']) : undefined,
    role: roleFromEntity ?? String(uu['role'] ?? 'user'),
    status: enabled ? 'ACTIVATE' : 'DEACTIVATED',
    enabled,
    profileId: profile && typeof profile['id'] === 'number' ? (profile['id'] as number) : undefined,
    createdAt: String(uu['createdAt'] ?? new Date().toISOString()),
    avatar: String(uu['avatarUrl'] ?? (profile && profile['avatarUrl']) ?? '') || undefined
  } as Account;
}
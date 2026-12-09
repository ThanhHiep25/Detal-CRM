import  { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions, Button as MUIButton, Typography, Box, CircularProgress } from '@mui/material';
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { FaFileCsv, FaEdit, FaTrash, FaUserAlt, FaColumns, FaSync } from "react-icons/fa";
import { DentistAPI, Dentist } from "../../services/dentist";
import { DepartmentAPI, Department } from "../../services/departments";
import { BranchAPI, Branch } from "../../services/branches";
import { ChevronLeftIcon, ChevronRightIcon, Users, Plus, Mail, Phone, Building2, UserPen, X } from "lucide-react";

/* ---------------- Types ---------------- */
type Position = { positionId: number; positionName: string };
type Staff = {
  staffId: number;
  name: string;
  email: string;
  phone: string;
  address?: string;
  position?: Position;
  departmentId?: number;
  departmentName?: string;
  branchIds?: number[];
  branchNames?: string[];
  active?: boolean;
  status: "ACTIVATE" | "DEACTIVATED";
  startDate?: string;
  imageUrl?: string;
};

// Loại bỏ 'any' bằng cách định nghĩa các kiểu cụ thể
type StaffUpdatePayload = Partial<Omit<Staff, 'position'>> & {
  position?: Position | null; // Chức vụ có thể null hoặc undefined khi chỉnh sửa
};

type EditingErrors = {
  [K in keyof Staff]?: string;
};

/* ---------------- Config ---------------- */
const PAGE_SIZE = 12;
const STORAGE_COLS_KEY = "employee_visible_columns_v1";

/* ---------------- Mock data ---------------- */
// Xóa mock data, sẽ lấy từ API

/* ---------------- Helpers ---------------- */
const defaultVisibleCols = {
  staffId: true,
  name: true,
  email: true,
  phone: true,
  position: true,
  department: true,
  branches: false,
  status: true,
  address: false,
  startDate: false,
};

const downloadCSV = (rows: Array<Record<string, string | number | boolean | undefined>>, filename = "employees.csv") => {
  if (!rows || rows.length === 0) {
    toast.info("Không có dữ liệu để xuất.");
    return;
  }
  const keys = Object.keys(rows[0]);
  const csv = [
    keys.join(","),
    ...rows.map(r =>
      keys
        .map(k => `"${String(r[k] ?? "").replace(/"/g, '""')}"`)
        .join(",")
    )
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
};

const validateField = (name: string, value: string) => {
  const v = String(value ?? "").trim();
  switch (name) {
    case "phone":
      if (!v) return "Vui lòng nhập số điện thoại.";
      // SĐT phải bắt đầu bằng 0 và có đúng 10 chữ số
      if (!/^0\d{9}$/.test(v)) return "SĐT phải bắt đầu bằng 0 và có đúng 10 số.";
      return "";
    case "email":
      if (!v) return "Vui lòng nhập email.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Email không hợp lệ.";
      return "";
    case "address":
      // Địa chỉ là tùy chọn -> không bắt buộc
      return "";
    default:
      return "";
  }
};

/* ---------------- Component ---------------- */
export default function EmployeeList() {
  // State cho dropdown cột
  const [showColsDropdown, setShowColsDropdown] = useState(false);

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const dropdown = document.getElementById('cols-dropdown');
      if (showColsDropdown && dropdown && !dropdown.contains(e.target as Node)) {
        setShowColsDropdown(false);
      }
    };
    if (showColsDropdown) {
      document.addEventListener('mousedown', handleClick);
    }
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showColsDropdown]);
  // data + configs
  const [employees, setEmployees] = useState<Staff[]>([]);
  const [specializationFilter, setSpecializationFilter] = useState<string>("");
  const [branchFilter, setBranchFilter] = useState<string>("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("");
  // positions list removed: specialization is edited by free text input now
  const [loading, setLoading] = useState<boolean>(true);
  const [departmentsList, setDepartmentsList] = useState<Department[]>([]);
  const [branchesList, setBranchesList] = useState<Branch[]>([]);
  // map dentistId -> userId to send in update payload
  const [dentistUserIds, setDentistUserIds] = useState<Record<number, number>>({});

  // UI states
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "ACTIVATE" | "DEACTIVATED">("");
  const [page, setPage] = useState(1);
  const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_COLS_KEY);
      return raw ? JSON.parse(raw) : defaultVisibleCols;
    } catch {
      return defaultVisibleCols;
    }
  });

  // edit states per staffId
  const [editMode, setEditMode] = useState<Record<number, boolean>>({});
  const [editingRows, setEditingRows] = useState<Record<number, StaffUpdatePayload>>({});
  const [editingErrors, setEditingErrors] = useState<Record<number, EditingErrors>>({});

  /* ---------- Init load (replace this with API calls) ---------- */
  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await DentistAPI.getDentists();
      if (res.success && Array.isArray(res.data)) {
        const uniqueSpecs = Array.from(new Set(res.data.map(d => d.specialization)));
        const positionsList = uniqueSpecs.map((spec, idx) => ({ positionId: idx + 1, positionName: spec }));

        const staffList: Staff[] = res.data.map((d: Dentist) => ({
          staffId: d.id,
          name: d.name,
          email: d.email,
          phone: d.phone,
          address: '',
          position: { positionId: positionsList.find(p => p.positionName === d.specialization)?.positionId ?? 0, positionName: d.specialization },
          departmentId: d.departmentId,
          departmentName: d.departmentName,
          branchIds: d.branchIds ?? [],
          branchNames: d.branchNames ?? [],
          active: d.active,
          status: d.active ? "ACTIVATE" : "DEACTIVATED",
          startDate: '',
          imageUrl: '',
        }));
        setEmployees(staffList);
        const idMap: Record<number, number> = {};
        for (const d of res.data) {
          idMap[d.id] = d.userId;
        }
        setDentistUserIds(idMap);
      } else {
        setEmployees([]);
        toast.error(res.message || "Không lấy được danh sách nhân viên");
      }
    } catch {
      setEmployees([]);
      toast.error("Lỗi hệ thống hoặc mạng!");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadEmployees(); }, [loadEmployees]);

  // load departments & branches for edit controls
  // load departments & branches for edit controls
  useEffect(() => {
    const mounted = true;
    DepartmentAPI.getDepartments()
      .then(res => {
        if (!mounted) return;
        if (res.success && Array.isArray(res.data)) setDepartmentsList(res.data);
        else setDepartmentsList([]);
      })
      .catch(() => { if (mounted) setDepartmentsList([]); });
    BranchAPI.getBranches()
      .then(res => {
        if (!mounted) return;
        if (res.success && Array.isArray(res.data)) setBranchesList(res.data);
        else setBranchesList([]);
      })
      .catch(() => { if (mounted) setBranchesList([]); });
  }, []);

  // pending delete timers & storage for undo
  const pendingDeleteTimersRef = useRef<Record<number, number>>({});
  const pendingDeletedEmployeesRef = useRef<Record<number, Staff>>({});

  // confirm dialog generic
  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; title: string; content: string; onConfirm?: () => void }>({ open: false, title: '', content: '' });

  // cleanup pending timers on unmount
  useEffect(() => {
    return () => {
      Object.values(pendingDeleteTimersRef.current).forEach(tid => clearTimeout(tid));
      pendingDeleteTimersRef.current = {};
      pendingDeletedEmployeesRef.current = {};
    };
  }, []);

  /* persist cols */
  useEffect(() => {
    localStorage.setItem(STORAGE_COLS_KEY, JSON.stringify(visibleCols));
  }, [visibleCols]);

  /* ---------- Derived lists ---------- */
  const specializationOptions = useMemo(() => {
    const set = new Set<string>();
    employees.forEach(e => {
      const sp = (e.position?.positionName || '').trim();
      if (sp) set.add(sp);
    });
    return Array.from(set);
  }, [employees]);

  const filtered = useMemo(() => {
    return employees.filter(e => {
      const q = search.trim().toLowerCase();
      const matchSearch = !q || e.name.toLowerCase().includes(q) || (e.email || '').toLowerCase().includes(q) || (e.phone || '').includes(q);
      const matchStatus = statusFilter ? e.status === statusFilter : true;
      const matchSpec = specializationFilter ? (e.position?.positionName || '') === specializationFilter : true;
      const matchBranch = branchFilter ? (e.branchIds || []).includes(Number(branchFilter)) : true;
      const matchDept = departmentFilter ? e.departmentId === Number(departmentFilter) : true;
      return matchSearch && matchStatus && matchSpec && matchBranch && matchDept;
    });
  }, [employees, search, statusFilter, specializationFilter, branchFilter, departmentFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [totalPages, page]);


  /* ---------- Pagination ---------- */
  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  /* ---------- Editing handlers ---------- */
  const startEdit = (staffId: number) => {
    const emp = employees.find(e => e.staffId === staffId);
    if (!emp) return;
    setEditMode(m => ({ ...m, [staffId]: true }));
    setEditingRows(r => ({ ...r, [staffId]: { ...emp } }));
    setEditingErrors(prev => ({ ...prev, [staffId]: {} }));
  };


  // Hủy chỉnh sửa
  const cancelEdit = (staffId: number) => {
    setEditMode(m => {
      const copy = { ...m }; delete copy[staffId]; return copy;
    });
    setEditingRows(r => {
      const copy = { ...r }; delete copy[staffId]; return copy;
    });
    setEditingErrors(r => {
      const copy = { ...r }; delete copy[staffId]; return copy;
    });

  };

  // Cập nhật giá trị khi chỉnh sửa
  const onEditChange = (staffId: number, field: keyof StaffUpdatePayload, value: unknown) => {
    setEditingRows(prev => ({ ...prev, [staffId]: { ...(prev[staffId] || {}), [field]: value } }));
    setEditingErrors(prev => ({ ...prev, [staffId]: { ...(prev[staffId] || {}), [field]: "" } }));
  };


  // Validate khi blur khỏi input
  const onEditBlur = (staffId: number, field: keyof Staff) => {
    const val = (editingRows[staffId] ? editingRows[staffId][field] : employees.find(e => e.staffId === staffId)?.[field]) ?? "";
    const err = validateField(String(field), String(val));
    setEditingErrors(prev => ({ ...prev, [staffId]: { ...(prev[staffId] || {}), [field]: err } }));
  };


  // stub upload function — replace with real upload (e.g., Cloudinary) as needed
  const uploadImageStub = async (file: File): Promise<string> => {
    await new Promise(r => setTimeout(r, 600));
    return URL.createObjectURL(file);
  };


  // Lưu thay đổi
  const saveEdit = async (staffId: number) => {
    const emp = employees.find(e => e.staffId === staffId);
    if (!emp) return;
    const edits = editingRows[staffId] || {};

    // Validate tất cả các trường bắt buộc trước khi lưu
  // Chỉ validate các trường bắt buộc theo API
  const fieldsToValidate: (keyof Staff)[] = ["name", "phone", "email"];
    const errs: EditingErrors = {};
    let valid = true;
    for (const f of fieldsToValidate) {
      const val = (edits[f] ?? emp[f] ?? "") as string;
      const err = validateField(String(f), String(val));
      if (err) { errs[f] = err; valid = false; }
    }
    if (!edits.position && !emp.position) { errs.position = "Chọn chức vụ."; valid = false; }

    setEditingErrors(prev => ({ ...prev, [staffId]: errs }));
    if (!valid) { toast.error("Vui lòng sửa lỗi trước khi lưu."); return; }

    if (!window.confirm("Bạn có chắc chắn muốn lưu thay đổi?")) return;

    // Call update API
    try {
      const updated: Staff = {
        ...emp,
        ...edits,
        position: edits.position === null ? undefined : (edits.position ?? emp.position),
        active: edits.active ?? emp.active
      };

      const userId = dentistUserIds[staffId];
      if (!userId) {
        toast.error("Thiếu userId để cập nhật. Tải lại trang và thử lại.");
        return;
      }

      const payload = {
        name: updated.name,
        userId,
        specialization: updated.position?.positionName ?? "",
        email: updated.email,
        phone: updated.phone,
        active: updated.active ?? (updated.status === "ACTIVATE"),
        bio: "",
        departmentId: updated.departmentId ?? undefined,
        branchIds: updated.branchIds ?? []
      };
      const res = await DentistAPI.updateDentist(staffId, payload);
      if (res.success) {
        if ("imageFile" in edits && edits.imageFile instanceof File) {
          const file = edits.imageFile as File;
          const url = await uploadImageStub(file);
          updated.imageUrl = url;
        }
  // ensure readable names are set from lookups
  updated.departmentName = departmentsList.find(d => d.id === updated.departmentId)?.name ?? updated.departmentName;
  updated.branchNames = (updated.branchIds ?? []).map(id => branchesList.find(b => b.id === id)?.name ?? String(id));
  // sync status string with boolean active
  updated.status = updated.active ? "ACTIVATE" : "DEACTIVATED";
  setEmployees(prev => prev.map(p => p.staffId === staffId ? updated : p));
        cancelEdit(staffId);
        toast.success("Lưu thông tin nhân viên thành công!");
      } else {
        toast.error(res.message || "Cập nhật thất bại");
      }
    } catch (err) {
      console.error(err);
      toast.error("Lưu thất bại, thử lại.");
    }
  };

  /* ---------- Activate / Deactivate / Delete (mock with state updates) ---------- */
  const toggleDeactivate = (staffId: number) => {
    const emp = employees.find(e => e.staffId === staffId);
    if (!emp) return;
    setConfirmDialog({
      open: true,
      title: emp.status === 'ACTIVATE' ? 'Ngưng làm việc' : 'Kích hoạt',
      content: emp.status === 'ACTIVATE' ? 'Ngưng làm việc nhân viên này?' : 'Kích hoạt nhân viên này?',
      onConfirm: async () => {
        setConfirmDialog(d => ({ ...d, open: false }));
        const userId = dentistUserIds[staffId];
        if (!userId) {
          toast.error("Thiếu userId để cập nhật trạng thái. Tải lại trang và thử lại.");
          return;
        }
        const newActive = emp.status === 'ACTIVATE' ? false : true;
        const payload = {
          name: emp.name,
          userId,
          specialization: emp.position?.positionName ?? "",
          email: emp.email,
          phone: emp.phone,
          active: newActive,
          bio: "",
          departmentId: emp.departmentId ?? undefined,
          branchIds: emp.branchIds ?? []
        };
        try {
          const res = await DentistAPI.updateDentist(staffId, payload);
          if (res.success) {
            setEmployees(prev => prev.map(e => e.staffId === staffId ? { ...e, active: newActive, status: newActive ? 'ACTIVATE' : 'DEACTIVATED' } : e));
            toast.success('Cập nhật trạng thái thành công!');
          } else {
            toast.error(res.message || 'Cập nhật trạng thái thất bại');
          }
        } catch (err) {
          console.error(err);
          toast.error('Lỗi hệ thống hoặc mạng');
        }
      }
    });
  };


  // Xóa nhân viên
  const deleteEmployee = async (staffId: number) => {
    const emp = employees.find(e => e.staffId === staffId);
    if (!emp) return;
    setConfirmDialog({
      open: true,
      title: 'Xác nhận xóa',
      content: `Bạn có chắc chắn muốn xóa nhân viên ${emp.name}?`,
      onConfirm: () => {
        setConfirmDialog(d => ({ ...d, open: false }));
        // schedule delete with undo
        scheduleDelete(staffId);
      }
    });
  };

  function scheduleDelete(staffId: number) {
    const emp = employees.find(e => e.staffId === staffId);
    if (!emp) return;
    // remove from UI immediately
    setEmployees(prev => prev.filter(e => e.staffId !== staffId));
    pendingDeletedEmployeesRef.current[staffId] = emp;

    const timeoutMs = 8000;
    const tid = window.setTimeout(async () => {
      delete pendingDeleteTimersRef.current[staffId];
      try {
        const res = await DentistAPI.deleteDentist(staffId);
        delete pendingDeletedEmployeesRef.current[staffId];
        if (res.success) {
          toast.success('Xóa nhân viên thành công!');
        } else {
          // restore on failure
          const stored = pendingDeletedEmployeesRef.current[staffId];
          if (stored) setEmployees(prev => [stored, ...prev]);
          toast.error(res.message || 'Xóa thất bại');
        }
      } catch (err) {
        const stored = pendingDeletedEmployeesRef.current[staffId];
        if (stored) setEmployees(prev => [stored, ...prev]);
        delete pendingDeletedEmployeesRef.current[staffId];
        console.error(err);
        toast.error('Lỗi hệ thống khi xóa');
      }
    }, timeoutMs) as unknown as number;
    pendingDeleteTimersRef.current[staffId] = tid;

    const toastId = toast(
      () => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <span>Đã xóa {emp.name}</span>
          <MUIButton
            variant="text"
            size="small"
            onClick={async () => {
              // cancel scheduled delete and restore
              const t = pendingDeleteTimersRef.current[staffId];
              if (t) { clearTimeout(t); delete pendingDeleteTimersRef.current[staffId]; }
              const stored = pendingDeletedEmployeesRef.current[staffId];
              if (stored) {
                setEmployees(prev => [stored, ...prev]);
                delete pendingDeletedEmployeesRef.current[staffId];
                toast.info('Hoàn tác xóa thành công');
                // attempt server recreate if API supports it
                try {
                  type DentistCreateFn = (payload: unknown) => Promise<unknown>;
                  const createFn = (DentistAPI as unknown as { createDentist?: DentistCreateFn }).createDentist;
                  if (typeof createFn === 'function') {
                    await createFn({ name: stored.name, email: stored.email, phone: stored.phone, specialization: stored.position?.positionName ?? '', departmentId: stored.departmentId, branchIds: stored.branchIds ?? [] });
                  }
                } catch (e) {
                  console.warn('Recreate after undo failed or not supported', e);
                }
              }
              toast.dismiss(toastId);
            }}
          >
            Hoàn tác
          </MUIButton>
        </Box>
      ),
      { autoClose: timeoutMs }
    );
  }

  /* ---------- Export CSV ---------- */
  const exportVisibleCSV = () => {
    const rows: Array<Record<string, string | number | boolean | undefined>> = filtered.map(e => {
      const row: Record<string, string | number | boolean | undefined> = {};
      if (visibleCols.staffId) row.staffId = e.staffId;
      if (visibleCols.name) row.name = e.name;
      if (visibleCols.email) row.email = e.email;
      if (visibleCols.phone) row.phone = e.phone;
      if (visibleCols.position) row.position = e.position?.positionName ?? "";
      if (visibleCols.department) row.department = e.departmentName ?? "";
      if (visibleCols.branches) row.branches = (e.branchNames ?? []).join(', ');
      if (visibleCols.status) row.status = e.status;
      if (visibleCols.startDate) row.startDate = e.startDate ?? "";
      if (visibleCols.address) row.address = e.address ?? "";
      return row;
    });
    downloadCSV(rows, "employees_visible.csv");
  };

  /* ---------- UI ---------- */
  if (loading) {
    return (
      <div className="w-full h-[80vh] flex items-center justify-center">
        <CircularProgress />
      </div>
    );
  }

  return (
    <div className="w-full space-y-5">

      {/* Generic confirm dialog used to replace window.confirm */}
      <Dialog open={confirmDialog.open} onClose={() => setConfirmDialog(d => ({ ...d, open: false }))}>
        <DialogTitle>{confirmDialog.title}</DialogTitle>
        <DialogContent>
          <Typography>{confirmDialog.content}</Typography>
        </DialogContent>
        <DialogActions>
          <MUIButton onClick={() => setConfirmDialog(d => ({ ...d, open: false }))}>Hủy</MUIButton>
          <MUIButton variant="contained" color="error" onClick={() => { confirmDialog.onConfirm?.(); }}>{'Xác nhận'}</MUIButton>
        </DialogActions>
      </Dialog>

      <div className="w-full space-y-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 flex-shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
                Danh sách nhân viên <span className="text-sm font-normal text-slate-500 tabular-nums">({employees.length})</span>
              </h1>
              <p className="text-slate-500 text-sm mt-0.5">Xem nhanh trạng thái, bộ phận và chi nhánh làm việc</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setViewMode(v => v === "cards" ? "table" : "cards")}
              className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-sm font-medium transition flex items-center gap-2"
              title="Chuyển view"
            >
              <FaColumns className="text-slate-500" /> {viewMode === "cards" ? "Chuyển bảng" : "Chuyển thẻ"}
            </button>
            <button
              onClick={exportVisibleCSV}
              className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-sm font-medium flex items-center gap-2"
              title="Xuất CSV"
            >
              <FaFileCsv className="text-slate-500" /> Xuất CSV
            </button>
            <button
              onClick={() => loadEmployees()}
              disabled={loading}
              className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-sm font-medium flex items-center gap-2"
              title="Tải lại danh sách"
            >
              <FaSync className="text-slate-500" /> Tải lại
            </button>
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('app:navigate', { detail: { page: 'themNV' } }))}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-medium flex items-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4" /> Thêm nhân viên
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Tìm theo tên, email, SĐT..."
              className="flex-1 min-w-[200px] border border-slate-200 rounded-xl px-3.5 py-2 text-sm bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            />
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as "" | "ACTIVATE" | "DEACTIVATED"); setPage(1); }}
              className="border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="ACTIVATE">Đang làm việc</option>
              <option value="DEACTIVATED">Tạm nghỉ</option>
            </select>
            <select
              value={specializationFilter}
              onChange={(e) => { setSpecializationFilter(e.target.value); setPage(1); }}
              className="border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            >
              <option value="">Tất cả chức vụ</option>
              {specializationOptions.map(sp => (
                <option key={sp} value={sp}>{sp}</option>
              ))}
            </select>
            <select
              value={departmentFilter}
              onChange={(e) => { setDepartmentFilter(e.target.value); setPage(1); }}
              className="border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            >
              <option value="">Tất cả bộ phận</option>
              {departmentsList.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <select
              value={branchFilter}
              onChange={(e) => { setBranchFilter(e.target.value); setPage(1); }}
              className="border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            >
              <option value="">Tất cả chi nhánh</option>
              {branchesList.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>

            <div className="relative">
              <button
                className="px-3 py-2 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-xl text-sm flex items-center gap-2 text-slate-700"
                onClick={() => setShowColsDropdown((v) => !v)}
                type="button"
              >
                <FaColumns className="text-slate-500" /> Cột hiển thị ▾
              </button>
              {showColsDropdown && (
                <div id="cols-dropdown" className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-20">
                  {Object.keys(visibleCols).map(k => (
                    <label key={k} className="flex items-center gap-2 mb-2">
                      <input type="checkbox" checked={visibleCols[k]} onChange={() => setVisibleCols(prev => ({ ...prev, [k]: !prev[k] }))} />
                      <span className="capitalize text-sm">{k}</span>
                    </label>
                  ))}
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => setVisibleCols(Object.fromEntries(Object.keys(visibleCols).map(k => [k, true])))} className="px-2 py-1 bg-slate-900 text-white rounded-lg text-xs">Hiện tất cả</button>
                    <button onClick={() => setVisibleCols(Object.fromEntries(Object.keys(visibleCols).map(k => [k, false])))} className="px-2 py-1 bg-slate-100 rounded-lg text-xs">Ẩn tất cả</button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => { setSearch(''); setStatusFilter(''); setSpecializationFilter(''); setBranchFilter(''); setDepartmentFilter(''); setPage(1); }}
              className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-sm"
            >
              Đặt lại
            </button>
          </div>
          <div className="text-xs text-slate-500">Hiển thị <strong className="text-slate-700 tabular-nums">{paginated.length}</strong> / <strong className="text-slate-700 tabular-nums">{filtered.length}</strong> nhân sự</div>
        </div>

        {/* view */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          {viewMode === "cards" ? (
            <>
              {paginated.length === 0 ? (
                <div className="text-center text-gray-500 py-12">Không tìm thấy nhân viên.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {paginated.map(emp => (
                      <motion.div key={emp.staffId} whileHover={{ y: -2 }} className="rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-all bg-white flex flex-col justify-between">
                        <div className="flex flex-col w-full">
                          <div className="w-full space-y-3">
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-full bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center font-semibold text-base flex-shrink-0">
                                {(emp.name || 'N').trim().split(' ').pop()?.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <h3 className="font-semibold text-slate-900 text-sm truncate">{emp.name}</h3>
                                {visibleCols.position && (
                                  <p className="text-xs text-blue-600 font-medium truncate">{emp.position?.positionName || 'Nhân viên'}</p>
                                )}
                              </div>
                            </div>

                            <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-600">
                              {visibleCols.email && (
                                <div className="flex items-center gap-2 truncate">
                                  <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                  <span className="truncate">{emp.email || '-'}</span>
                                </div>
                              )}
                              {visibleCols.phone && (
                                <div className="flex items-center gap-2 tabular-nums">
                                  <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                  <span>{emp.phone || '-'}</span>
                                </div>
                              )}
                              {(emp.branchNames && emp.branchNames.length > 0) && (
                                <div className="flex items-center gap-2 truncate">
                                  <Building2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                  <span className="truncate">{emp.branchNames.join(', ')}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-100 w-full flex items-center justify-between">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${emp.status === "ACTIVATE" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-slate-100 text-slate-600 border border-slate-200"}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${emp.status === "ACTIVATE" ? "bg-emerald-500" : "bg-slate-400"}`} />
                              {emp.status === "ACTIVATE" ? "Đang làm việc" : "Tạm nghỉ"}
                            </span>

                            <div className="flex items-center gap-1">
                              <button title="Sửa" onClick={() => startEdit(emp.staffId)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><FaEdit className="w-3.5 h-3.5" /></button>
                              <button title={emp.status === "ACTIVATE" ? "Ngừng" : "Kích hoạt"} onClick={() => toggleDeactivate(emp.staffId)} className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"><FaUserAlt className="w-3.5 h-3.5" /></button>
                              <button title="Xóa" onClick={() => deleteEmployee(emp.staffId)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"><FaTrash className="w-3.5 h-3.5" /></button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                  ))}
                </div>
              )}
            </>
          ) : (
            // Table view
            <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
              <table className="min-w-full text-sm border-collapse">
                <thead className="bg-slate-50/90 text-slate-500 border-b border-slate-200/80">
                  <tr>
                    {visibleCols.staffId && <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider">Mã</th>}
                    {visibleCols.name && <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider">Họ & Tên</th>}
                    {visibleCols.email && <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider">Email</th>}
                    {visibleCols.phone && <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider">SĐT</th>}
                    {visibleCols.position && <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider">Chức vụ</th>}
                    {visibleCols.department && <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider">Bộ phận</th>}
                    {visibleCols.branches && <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider">Chi nhánh</th>}
                    {visibleCols.startDate && <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider">Ngày vào</th>}
                    {visibleCols.address && <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider">Địa chỉ</th>}
                    {visibleCols.status && <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider">Trạng thái</th>}
                    <th className="py-3 px-4 text-right text-xs font-semibold uppercase tracking-wider">Xử lý</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginated.map(emp => (
                    <tr key={emp.staffId} className="hover:bg-slate-50/80 transition-colors">
                      {visibleCols.staffId && <td className="py-3.5 px-4 text-slate-500 tabular-nums">#{emp.staffId}</td>}
                      {visibleCols.name && (
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-full bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center text-xs font-semibold flex-shrink-0">
                              {(emp.name || 'N').trim().split(' ').pop()?.charAt(0).toUpperCase()}
                            </span>
                            <span className="font-medium text-slate-900 whitespace-nowrap">{emp.name}</span>
                          </div>
                        </td>
                      )}
                      {visibleCols.email && <td className="py-3.5 px-4 text-slate-600">{emp.email}</td>}
                      {visibleCols.phone && <td className="py-3.5 px-4 text-slate-700 tabular-nums whitespace-nowrap">{emp.phone}</td>}
                      {visibleCols.position && (
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {emp.position?.positionName ? (
                            <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                              {emp.position.positionName}
                            </span>
                          ) : '-'}
                        </td>
                      )}
                      {visibleCols.department && <td className="py-3.5 px-4 text-slate-600">{emp.departmentName ?? '-'}</td>}
                      {visibleCols.branches && <td className="py-3.5 px-4 text-slate-600">{(emp.branchNames ?? []).join(', ') || '-'}</td>}
                      {visibleCols.startDate && <td className="py-3.5 px-4 text-slate-500 tabular-nums whitespace-nowrap">{emp.startDate || '-'}</td>}
                      {visibleCols.address && <td className="py-3.5 px-4 text-slate-500 max-w-[200px] truncate">{emp.address || '-'}</td>}
                      {visibleCols.status && (
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${emp.status === "ACTIVATE" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-slate-100 text-slate-600 border border-slate-200"}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${emp.status === "ACTIVATE" ? "bg-emerald-500" : "bg-slate-400"}`} />
                            {emp.status === "ACTIVATE" ? "Đang làm việc" : "Tạm nghỉ"}
                          </span>
                        </td>
                      )}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button title="Sửa" onClick={() => startEdit(emp.staffId)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><FaEdit className="w-3.5 h-3.5" /></button>
                          <button title={emp.status === "ACTIVATE" ? "Ngừng" : "Kích hoạt"} onClick={() => toggleDeactivate(emp.staffId)} className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors">{emp.status === "ACTIVATE" ? "Ngừng" : "Kích hoạt"}</button>
                          <button title="Xóa" onClick={() => deleteEmployee(emp.staffId)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"><FaTrash className="w-3.5 h-3.5" /></button>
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
        <div className="flex items-center justify-center gap-2">
          <button className="p-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-600 shadow-sm transition" onClick={() => setPage(p => Math.max(1, p - 1))}><ChevronLeftIcon className="h-4 w-4" /></button>
          <span className="px-4 py-1.5 bg-white rounded-xl border border-slate-200 text-sm font-medium text-slate-700 shadow-sm tabular-nums">Trang {page} / {totalPages}</span>
          <button className="p-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-600 shadow-sm transition" onClick={() => setPage(p => Math.min(totalPages, p + 1))}><ChevronRightIcon className="h-4 w-4" /></button>
        </div>
      </div>

      {/* Edit Employee Modal (shared by Card & Table views) */}
      <AnimatePresence>
        {(() => {
          const activeIdStr = Object.keys(editMode).find(k => editMode[Number(k)]);
          if (!activeIdStr) return null;
          const activeId = Number(activeIdStr);
          const emp = employees.find(e => e.staffId === activeId);
          if (!emp) return null;
          const editingStaff = editingRows[activeId];
          const errors = editingErrors[activeId];

          return (
            <motion.div
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className="bg-white rounded-2xl shadow-xl border border-slate-200/80 w-full max-w-lg max-h-[90vh] overflow-y-auto"
                initial={{ scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.96, opacity: 0 }}
              >
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur z-10">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
                      <UserPen className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">Chỉnh sửa nhân viên</h3>
                      <p className="text-xs text-slate-500">Mã nhân viên #{emp.staffId}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => cancelEdit(activeId)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                    aria-label="Đóng"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Họ & tên</label>
                      <input
                        className={`w-full border bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition ${errors?.name ? 'border-rose-400' : 'border-slate-200'}`}
                        value={editingStaff?.name ?? emp.name}
                        onChange={e => onEditChange(activeId, "name", e.target.value)}
                        onBlur={() => onEditBlur(activeId, "name")}
                      />
                      {errors?.name && <div className="text-rose-500 text-xs mt-1">{errors.name}</div>}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Số điện thoại</label>
                      <input
                        className={`w-full border bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition ${errors?.phone ? 'border-rose-400' : 'border-slate-200'}`}
                        value={editingStaff?.phone ?? emp.phone}
                        onChange={e => onEditChange(activeId, "phone", e.target.value)}
                        onBlur={() => onEditBlur(activeId, "phone")}
                      />
                      {errors?.phone && <div className="text-rose-500 text-xs mt-1">{errors.phone}</div>}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                      <input
                        className={`w-full border bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition ${errors?.email ? 'border-rose-400' : 'border-slate-200'}`}
                        value={editingStaff?.email ?? emp.email}
                        onChange={e => onEditChange(activeId, "email", e.target.value)}
                        onBlur={() => onEditBlur(activeId, "email")}
                      />
                      {errors?.email && <div className="text-rose-500 text-xs mt-1">{errors.email}</div>}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Chuyên môn / Chức vụ</label>
                      <input
                        className={`w-full border bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition ${errors?.position ? 'border-rose-400' : 'border-slate-200'}`}
                        value={editingStaff?.position?.positionName ?? emp.position?.positionName ?? ""}
                        onChange={e => onEditChange(activeId, "position", { positionId: editingStaff?.position?.positionId ?? emp.position?.positionId ?? 0, positionName: e.target.value })}
                        onBlur={() => onEditBlur(activeId, "position")}
                        placeholder="Nhập chuyên môn / chức vụ"
                      />
                      {errors?.position && <div className="text-rose-500 text-xs mt-1">{errors.position}</div>}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Bộ phận</label>
                    <select
                      className={`w-full border bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition ${errors?.departmentId ? 'border-rose-400' : 'border-slate-200'}`}
                      value={String(editingStaff?.departmentId ?? emp.departmentId ?? "")}
                      onChange={e => onEditChange(activeId, "departmentId", e.target.value === "" ? undefined : Number(e.target.value))}
                    >
                      <option value="">Chọn bộ phận</option>
                      {departmentsList.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                    {errors?.departmentId && <div className="text-rose-500 text-xs mt-1">{errors.departmentId}</div>}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">Chi nhánh làm việc</label>
                    <div className="flex flex-wrap gap-2 mb-2.5">
                      {(editingStaff?.branchIds ?? emp.branchIds ?? []).length === 0 ? (
                        <span className="text-xs text-slate-400 italic">Chưa gán chi nhánh</span>
                      ) : (
                        (editingStaff?.branchIds ?? emp.branchIds ?? []).map(id => {
                          const name = branchesList.find(b => b.id === id)?.name ?? String(id);
                          return (
                            <span key={id} className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 border border-blue-100 rounded-full text-xs font-medium">
                              <span>{name}</span>
                              <button
                                type="button"
                                className="text-blue-500 hover:text-rose-600 font-bold leading-none"
                                onClick={() => {
                                  const vals = (editingStaff?.branchIds ?? emp.branchIds ?? []).filter(x => x !== id);
                                  onEditChange(activeId, "branchIds", vals);
                                }}
                              >
                                ×
                              </button>
                            </span>
                          );
                        })
                      )}
                    </div>
                    <select
                      className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
                      defaultValue=""
                      onChange={e => {
                        const v = Number(e.target.value);
                        if (!Number.isNaN(v) && v > 0) {
                          const vals = Array.from(new Set([...(editingStaff?.branchIds ?? emp.branchIds ?? []), v]));
                          onEditChange(activeId, "branchIds", vals);
                        }
                        (e.target as HTMLSelectElement).selectedIndex = 0;
                      }}
                    >
                      <option value="">+ Thêm chi nhánh</option>
                      {branchesList.map(b => (
                        <option key={b.id} value={b.id} disabled={(editingStaff?.branchIds ?? emp.branchIds ?? []).includes(b.id)}>{b.name}</option>
                      ))}
                    </select>
                    {errors?.branchIds && <div className="text-rose-500 text-xs mt-1">{errors.branchIds}</div>}
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex justify-end gap-2.5 rounded-b-2xl">
                  <button
                    onClick={() => cancelEdit(activeId)}
                    className="px-4 py-2 text-sm font-medium text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition"
                  >
                    Hủy
                  </button>
                  <button
                    onClick={() => saveEdit(activeId)}
                    className="px-4 py-2 text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-sm transition"
                  >
                    Lưu thay đổi
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}

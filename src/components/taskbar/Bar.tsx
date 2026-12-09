import { AuthAPI, clearAuthTokens } from "@/services/auth";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import AuthModal from "../auth/AuthForms";
import { motion, AnimatePresence } from "framer-motion";
import { CircleUser, LogOut, Settings2, ChevronDown, Menu, Search, CornerDownLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import DentalInfoAPI from "@/services/dentalinfo";
import { DEMO_MODE } from "@/configs/demoConfig";
// import LanguageSwitcher from "../languageSwitcher/LanguageSwitcher";

interface User {
  name: string;
  avatarUrl: string;
}

const Bar: React.FC = () => {

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showQuickSearch, setShowQuickSearch] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [clinicName, setClinicName] = useState<string>('Nha Khoa');
  const profileDropdownTimerRef = useRef<number | null>(null);
  const { t } = useTranslation();
  const router = useNavigate();

  const quickNavItems: Array<{ label: string; group: string; page?: string; route?: string; roles?: string[] }> = [
    { label: 'Trang chủ / Tổng quan', group: 'Hệ thống', page: 'home' },
    { label: 'Thống kê dịch vụ', group: 'Thống kê', page: 'dichvutk', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
    { label: 'Thống kê tài chính', group: 'Thống kê', page: 'tktc', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
    { label: 'Hiệu suất nhân viên', group: 'Thống kê', page: 'hsnv', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
    { label: 'Danh sách dịch vụ', group: 'Dịch vụ', page: 'serviceDental' },
    { label: 'Đặt lịch hẹn', group: 'Lịch hẹn', page: 'themLH', roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_RECEPTIONIST'] },
    { label: 'Lịch hẹn trong ngày', group: 'Lịch hẹn', page: 'lichTrongNgay', roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_RECEPTIONIST'] },
    { label: 'Lịch hẹn theo bác sĩ', group: 'Lịch hẹn', page: 'lichTheoBacSi', roles: ['ROLE_DENTIST', 'ROLE_ADMIN', 'ROLE_MANAGER'] },
    { label: 'Danh sách lịch hẹn', group: 'Lịch hẹn', page: 'danhsachLH', roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_RECEPTIONIST'] },
    { label: 'Danh sách lịch tư vấn', group: 'Lịch hẹn', page: 'lichTuVan', roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_RECEPTIONIST'] },
    { label: 'Danh sách khách hàng', group: 'Khách hàng', page: 'danhsachKH', roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_RECEPTIONIST'] },
    { label: 'Thêm khách hàng mới', group: 'Khách hàng', page: 'themKH', roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_RECEPTIONIST'] },
    { label: 'Người giới thiệu', group: 'Khách hàng', page: 'nguoigt', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
    { label: 'Danh sách nhân viên', group: 'Nhân viên', page: 'danhsachNV', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
    { label: 'Thêm nhân viên mới', group: 'Nhân viên', page: 'themNV', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
    { label: 'Danh sách tài khoản', group: 'Nhân viên', page: 'danhsachTaiKhoanNV', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
    { label: 'Phân công nhân viên', group: 'Nhân viên', page: 'phancongNV', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
    { label: 'Lịch làm việc', group: 'Nhân viên', page: 'lichNV', roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_DENTIST'] },
    { label: 'Đơn thuốc', group: 'Đơn thuốc', page: 'prescription', roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_DENTIST', 'ROLE_RECEPTIONIST'] },
    { label: 'Quản lý đơn thuốc', group: 'Đơn thuốc', page: 'prescriptionlist', roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_DENTIST', 'ROLE_RECEPTIONIST'] },
    { label: 'Danh sách đơn thuốc mẫu', group: 'Đơn thuốc', page: 'prescriptionsample', roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_DENTIST'] },
    { label: 'Danh sách thuốc', group: 'Kho & Thuốc', page: 'drugs', roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_DENTIST', 'ROLE_RECEPTIONIST'] },
    { label: 'Thanh toán tổng hợp', group: 'Thanh toán', page: 'paymentlist', roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_RECEPTIONIST'] },
    { label: 'Quản lý mã giảm giá', group: 'Khuyến mãi', page: 'danhsachThe', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
    { label: 'Danh sách chi nhánh', group: 'Hệ thống', page: 'branchs', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
    { label: 'Danh sách nhà cung cấp', group: 'Kho & Thuốc', page: 'supplier', roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
    { label: 'Cài đặt hệ thống', group: 'Hệ thống', route: '/settings' },
    { label: 'Thông tin phòng khám', group: 'Hệ thống', route: '/dental-info', roles: ['ROLE_ADMIN'] },
  ];

  const filteredQuickNav = quickNavItems.filter(item => {
    if (item.roles && (!role || !item.roles.includes(role))) return false;
    const q = quickQuery.trim().toLowerCase();
    if (!q) return true;
    return item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q);
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowQuickSearch(prev => !prev);
      } else if (e.key === 'Escape') {
        setShowQuickSearch(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleQuickJump = (item: { page?: string; route?: string }) => {
    setShowQuickSearch(false);
    setQuickQuery('');
    if (item.route) {
      router(item.route);
    } else if (item.page) {
      localStorage.setItem('currentPage', item.page);
      if (window.location.pathname !== '/') {
        router('/');
      }
      window.dispatchEvent(new CustomEvent('app:navigate', { detail: { page: item.page } }));
    }
  };


  // Lấy dữ liệu người dùng từ localStorage khi component được mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('user');
      if (stored) {
        const userData = JSON.parse(stored);
        setUser(
          {
            name: userData.username || userData.name || "User",
            avatarUrl: userData.avatar_url || userData.avatarUrl || '/images/default-avatar.jpg'
          }
        )
        setRole(userData.role || null);
        setIsLoggedIn(true);
      }
    } catch (err) {
      console.error("Error parsing user data from localStorage:", err);
      toast.error("Dữ liệu người dùng không hợp lệ.",
        {
          position: "top-right",
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
          progress: undefined,
          theme: "light",
        }
      );
    }
  }, [])

  // Lắng nghe sự kiện thay đổi localStorage để cập nhật trạng thái đăng nhập
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'user') {
        try {
          const stored = e.newValue;
          if (stored) {
            const userData = JSON.parse(stored);
            setUser(
              {
                name: userData.username || userData.name || "User",
                avatarUrl: userData.avatar_url || userData.avatarUrl || '/images/default-avatar.jpg'
              }
            )
            setRole(userData.role || null);
            setIsLoggedIn(true);
          } else {
            setUser(null);
            setRole(null);
            setIsLoggedIn(false);
          }
        } catch (err) {
          console.error("Error parsing user data from localStorage:", err);
        }
      }
    }
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
    }
  }, [])

  // Lấy tên phòng khám từ API
  useEffect(() => {
    const fetchClinicName = async () => {
      try {
        const response = await DentalInfoAPI.getAll();
        if (response.success && response.data && response.data.length > 0) {
          // Lấy tên của phòng khám đầu tiên hoặc phòng khám hoạt động
          const activeClinic = response.data.find(clinic => clinic.active) || response.data[0];
          if (activeClinic && activeClinic.name) {
            setClinicName(activeClinic.name);
          }
        }
      } catch (err) {
        console.error("Error fetching clinic name:", err);
      }
    };
    
    fetchClinicName();
  }, [])


  const handleAuthSuccess = (userObj: { username?: string; email?: string; role?: string; avatar_url?: string;[k: string]: unknown }) => {
    // Use the standardized format directly from AuthForms, don't convert to legacy format
    const standardizedUser = {
      username: userObj.username || '',
      email: userObj.email || '',
      role: userObj.role || 'USER',
      avatar_url: userObj.avatar_url || '/images/default-avatar.jpg'
    };

    // Update local state for Menu display
    setUser({
      name: standardizedUser.username,
      avatarUrl: standardizedUser.avatar_url
    });
    setRole(standardizedUser.role || null);
    setIsLoggedIn(true);
    try { localStorage.setItem('user', JSON.stringify(userObj)); } catch {
      toast.error("Lỗi lưu dữ liệu người dùng.", {
        position: "top-right",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "light",
      });
    }
    setShowAuthModal(false);
  };


  const handleLogout = async () => {
    setIsLoggedIn(false);
    setUser(null);
    setRole(null);
    // reload the page to reset state
    try { await AuthAPI.clearCookies(); } catch {
      // Ignore errors during cookie clearing
    }
    try {
      // Optionally call backend to invalidate session
      const refreshToken = localStorage.getItem('refreshToken') || '';
      if (refreshToken) {
        try { await AuthAPI.logout({ refreshToken }); } catch {
          // Ignore errors during logout
        }
      }
      // Call backend to clear cookies
    } catch {
      toast.error(t('logoutFailed'), {
        position: "top-right",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "light",
      });
    }
    clearAuthTokens();
    window.location.reload();
    localStorage.removeItem('currentPage');
  };

  const handleMouseEnterProfile = () => {
    if (profileDropdownTimerRef.current) {
      window.clearTimeout(profileDropdownTimerRef.current);
      profileDropdownTimerRef.current = null;
    }
    setShowProfileDropdown(true);
  };

  const handleMouseLeaveProfile = () => {
    profileDropdownTimerRef.current = window.setTimeout(() => setShowProfileDropdown(false), 200) as unknown as number;
  };


  return (
    <>
    <header className="h-14 flex justify-between items-center bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm text-gray-900 dark:text-white px-4 md:px-6 border-b border-gray-200/80 dark:border-gray-800">
      {/* Brand */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('app:toggle-menu'))}
          aria-label="Mở menu"
          className="md:hidden p-1.5 -ml-1 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-cyan-950/60 dark:to-blue-950/60 border border-cyan-100 dark:border-cyan-800/40 flex items-center justify-center p-1.5 flex-shrink-0">
          <img src="/tooth.png" alt="Tooth" className="w-full h-full object-contain" />
        </div>
        <div className="min-w-0">
          <h1 className="text-sm md:text-base font-bold tracking-tight leading-tight truncate bg-clip-text text-transparent bg-gradient-to-r from-cyan-600 to-blue-600 dark:from-cyan-400 dark:to-blue-400">
            {clinicName === 'Nha Khoa' ? 'Nha Khoa CRM' : clinicName}
          </h1>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-tight truncate hidden sm:block">
            Hệ thống quản lý phòng khám
          </p>
        </div>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => setShowQuickSearch(true)}
          className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/80 hover:bg-slate-200/70 dark:bg-gray-800 dark:hover:bg-gray-700 border border-slate-200/80 dark:border-gray-700 text-xs text-slate-500 dark:text-gray-300 transition cursor-pointer"
          title="Tìm kiếm nhanh trang (Ctrl + K)"
        >
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <span>Tìm nhanh...</span>
          <kbd className="px-1.5 py-0.5 text-[10px] font-semibold bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-600 rounded text-slate-400">
            Ctrl K
          </kbd>
        </button>

        <button
          type="button"
          onClick={() => setShowQuickSearch(true)}
          className="md:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-gray-800 transition"
          aria-label="Tìm kiếm nhanh"
        >
          <Search className="w-4 h-4" />
        </button>

        {DEMO_MODE && (
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Demo
          </span>
        )}

        {isLoggedIn ? (
          <div className="relative" onMouseEnter={handleMouseEnterProfile} onMouseLeave={handleMouseLeaveProfile}>
            <button
              type="button"
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200/70 dark:border-gray-700/70 transition-colors cursor-pointer"
            >
              <img
                src={user?.avatarUrl || '/images/default-avatar.jpg'}
                alt="User Avatar"
                className="rounded-full object-cover w-7 h-7 ring-2 ring-blue-500/25"
              />
              <span className="hidden sm:block text-sm font-medium text-gray-700 dark:text-gray-200 max-w-[120px] truncate">
                {user?.name || "User"}
              </span>
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </button>
            <AnimatePresence>
              {showProfileDropdown && (
                <motion.div
                  className="absolute top-full right-0 mt-1.5 bg-white dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700 shadow-lg rounded-xl p-1.5 w-56 z-50 flex flex-col"
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.12 }}
                >
                  <div className="px-3 py-2">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 truncate">
                      {user?.name || "User"}
                    </p>
                    {role && (
                      <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400 mt-0.5 truncate">
                        {role.replace('ROLE_', '')}
                      </p>
                    )}
                  </div>
                  <div className="h-px bg-gray-100 dark:bg-gray-700 my-1" />
                  <button onClick={() => { router('/profile'); setShowProfileDropdown(false); }} className="w-full flex items-center text-left text-sm text-gray-700 dark:text-gray-200 py-2 px-3 hover:bg-gray-100 dark:hover:bg-gray-700/70 rounded-lg transition-colors">
                    <CircleUser className="w-4 h-4 mr-2.5 text-gray-400" /> {t('profile') || 'Profile'}
                  </button>
                  <button onClick={() => { router('/settings'); setShowProfileDropdown(false); }} className="w-full flex items-center text-left text-sm text-gray-700 dark:text-gray-200 py-2 px-3 hover:bg-gray-100 dark:hover:bg-gray-700/70 rounded-lg transition-colors">
                    <Settings2 className="w-4 h-4 mr-2.5 text-gray-400" /> {t('settings') || 'Settings'}
                  </button>
                  {role === 'DENTIST' && (
                    <button onClick={() => { router('/pages/dentist/appointments'); setShowProfileDropdown(false); }} className="w-full flex items-center text-left text-sm text-gray-700 dark:text-gray-200 py-2 px-3 hover:bg-gray-100 dark:hover:bg-gray-700/70 rounded-lg transition-colors">
                      {t('my_appointments') || 'My Appointments'}
                    </button>
                  )}
                  <div className="h-px bg-gray-100 dark:bg-gray-700 my-1" />
                  <button onClick={handleLogout} className="w-full flex items-center text-left text-sm text-red-600 dark:text-red-400 py-2 px-3 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors">
                    <LogOut className="w-4 h-4 mr-2.5" /> {t('logout') || 'Logout'}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <motion.button onClick={() => setShowAuthModal(true)} whileTap={{ scale: 0.96 }}
            className="text-sm font-semibold text-white py-1.5 px-4 rounded-full bg-blue-600 hover:bg-blue-700 shadow-sm transition-colors">
            {t('login')}
          </motion.button>
        )}
      </div>
    </header>

      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} onSuccess={handleAuthSuccess} />

      {/* Quick Search / Command Palette (Ctrl + K) */}
      <AnimatePresence>
        {showQuickSearch && (
          <motion.div
            className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-sm flex items-start justify-center pt-[12vh] p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowQuickSearch(false)}
          >
            <motion.div
              className="w-full max-w-lg bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-slate-200/80 dark:border-gray-700 overflow-hidden"
              initial={{ scale: 0.96, opacity: 0, y: -8 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: -8 }}
              transition={{ duration: 0.14 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-100 dark:border-gray-800">
                <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <input
                  autoFocus
                  type="text"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && filteredQuickNav.length > 0) {
                      handleQuickJump(filteredQuickNav[0]);
                    }
                  }}
                  placeholder="Gõ tên chức năng hoặc trang để mở nhanh..."
                  className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowQuickSearch(false)}
                  className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-gray-800 text-slate-500"
                >
                  ESC
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto p-2 space-y-0.5">
                {filteredQuickNav.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">Không tìm thấy trang phù hợp</div>
                ) : (
                  filteredQuickNav.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleQuickJump(item)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left hover:bg-blue-50/70 dark:hover:bg-gray-800 transition group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-gray-400 flex-shrink-0">
                          {item.group}
                        </span>
                        <span className="text-sm font-medium text-slate-800 dark:text-gray-200 group-hover:text-blue-700 truncate">
                          {item.label}
                        </span>
                      </div>
                      <CornerDownLeft className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-500 flex-shrink-0" />
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Bar;

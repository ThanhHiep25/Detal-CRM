import { useEffect, useState } from "react";
import { Sun, Moon, ChevronLeft, Building2, Settings, Globe, Palette, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

interface UserData {
  username?: string;
  email?: string;
  role?: string;
  avatar_url?: string;
}

const SettingsDetail: React.FC = () => {

  // Quản lý ngôn ngữ (có thể mở rộng trong tương lai)
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const [hasMounted, setHasMounted] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);

  // Quản lý trạng thái theme (light/dark)
  const [theme, setTheme] = useState<"light" | "dark">(
    localStorage.getItem("theme") === "dark" ? "dark" : "light"
  );

  // Khi theme thay đổi -> cập nhật class của <html> và lưu vào localStorage
  useEffect(() => {

    setHasMounted(true);
    const savedLanguage = localStorage.getItem('language');
    if (savedLanguage && savedLanguage !== i18n.language) {
      i18n.changeLanguage(savedLanguage);
    }

    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("theme", theme);
  }, [theme, i18n]);

  // Lấy role của người dùng từ localStorage
  useEffect(() => {
    try {
      const userData = localStorage.getItem('user');
      if (userData) {
        const user: UserData = JSON.parse(userData);
        setUserRole(user.role || null);
      }
    } catch (err) {
      console.error("Error reading user role:", err);
    }
  }, []);

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
    localStorage.setItem('language', lng);
  };

  const isAdmin = userRole === 'ROLE_ADMIN';

  if (!hasMounted) {
    return (
      <div className="flex gap-2">
        <button
          className={`text-sm font-bold p-2 rounded-md bg-blue-500 text-white`}
        >
          VI
        </button>
        <button
          className={`text-sm font-bold p-2 rounded-md bg-gray-200 text-gray-800`}
        >
          EN
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-4 sm:p-6">
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Header */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-2xl px-6 py-5 shadow-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <button
              onClick={() => window.history.back()}
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 transition flex-shrink-0"
              aria-label="Quay lại"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-400 flex-shrink-0">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">Cài đặt hệ thống</h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Tùy chỉnh ngôn ngữ, giao diện và cấu hình phòng khám</p>
            </div>
          </div>
        </div>

        {/* Settings Card */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-2xl shadow-sm divide-y divide-slate-100 dark:divide-slate-700">
          {/* Ngôn ngữ */}
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Ngôn ngữ hiển thị</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Chọn ngôn ngữ sử dụng trên toàn hệ thống</p>
              </div>
            </div>
            <select
              value={i18n.language}
              onChange={(e) => changeLanguage(e.target.value)}
              className="border border-slate-200 dark:border-slate-600 bg-slate-50/70 dark:bg-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 sm:w-48 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
            >
              <option value="vi">Tiếng Việt</option>
              <option value="en">English</option>
            </select>
          </div>

          {/* Chế độ */}
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                <Palette className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Giao diện</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Chuyển đổi giữa chế độ sáng và tối</p>
              </div>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-700 border border-slate-200/80 dark:border-slate-600 self-start sm:self-auto">
              <button
                type="button"
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${theme === "light"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                  }`}
                onClick={() => setTheme("light")}
              >
                <Sun className="w-3.5 h-3.5" />
                Sáng
              </button>

              <button
                type="button"
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${theme === "dark"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                  }`}
                onClick={() => setTheme("dark")}
              >
                <Moon className="w-3.5 h-3.5" />
                Tối
              </button>
            </div>
          </div>

          {/* Quản lý thông tin phòng khám - Chỉ hiển thị cho Admin */}
          {isAdmin && (
            <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Thông tin phòng khám</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Thiết lập tên phòng khám, mã cơ sở và địa chỉ hiển thị trên hóa đơn</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/dental-info')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium shadow-sm transition self-start sm:self-auto"
              >
                Quản lý phòng khám
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Thông báo nếu không phải admin */}
        {!isAdmin && userRole && (
          <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-900/20">
            <p className="text-sm text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <span className="text-base">🔒</span>
              Bạn không có quyền truy cập vào chức năng quản lý phòng khám. Chỉ quản trị viên mới có thể truy cập.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsDetail;

import React, { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Box, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { Users, Award, TrendingUp, Wallet, RotateCcw } from 'lucide-react';

interface StaffPerformance {
  id: number;
  name: string;
  role: 'Nha sĩ' | 'Phụ tá' | 'Lễ tân' | 'Quản lý';
  kpi: number;
  progress: number;
  appointments: number;
  revenue: number;
}

const ALL_STAFF: StaffPerformance[] = [
  { id: 1, name: 'BS. Nguyễn Minh Hoàng', role: 'Nha sĩ', kpi: 94, progress: 96, appointments: 74, revenue: 48500000 },
  { id: 2, name: 'BS. Trần Thảo Vy', role: 'Nha sĩ', kpi: 92, progress: 95, appointments: 76, revenue: 52300000 },
  { id: 3, name: 'BS. Lê Quốc Bảo', role: 'Nha sĩ', kpi: 89, progress: 91, appointments: 59, revenue: 61200000 },
  { id: 4, name: 'Phạm Ngọc Hân', role: 'Quản lý', kpi: 96, progress: 98, appointments: 42, revenue: 18000000 },
  { id: 5, name: 'Nguyễn Thu Trang', role: 'Phụ tá', kpi: 86, progress: 90, appointments: 88, revenue: 12500000 },
  { id: 6, name: 'Đỗ Minh Khang', role: 'Lễ tân', kpi: 84, progress: 88, appointments: 112, revenue: 9400000 },
];

const TREND_BY_PERIOD = {
  month: [
    { name: 'Tuần 1', KPI: 84, TienDo: 88 },
    { name: 'Tuần 2', KPI: 87, TienDo: 90 },
    { name: 'Tuần 3', KPI: 90, TienDo: 93 },
    { name: 'Tuần 4', KPI: 92, TienDo: 95 },
  ],
  quarter: [
    { name: 'Tháng 10', KPI: 83, TienDo: 86 },
    { name: 'Tháng 11', KPI: 88, TienDo: 91 },
    { name: 'Tháng 12', KPI: 91, TienDo: 94 },
  ],
  year: [
    { name: 'Quý 1', KPI: 79, TienDo: 82 },
    { name: 'Quý 2', KPI: 84, TienDo: 87 },
    { name: 'Quý 3', KPI: 88, TienDo: 91 },
    { name: 'Quý 4', KPI: 92, TienDo: 95 },
  ],
};

const ROLE_COLORS = ['#3b82f6', '#0d9488', '#6366f1', '#f59e0b'];

const HieuSuatNV: React.FC = () => {
  const [period, setPeriod] = useState<'month' | 'quarter' | 'year'>('month');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'kpi' | 'progress' | 'revenue' | 'name'>('kpi');
  const [trendStyle, setTrendStyle] = useState<'area' | 'bar'>('area');

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_STAFF
      .filter((s) => (!q || s.name.toLowerCase().includes(q)) && (roleFilter === 'ALL' || s.role === roleFilter))
      .sort((a, b) => {
        if (sortBy === 'progress') return b.progress - a.progress;
        if (sortBy === 'revenue') return b.revenue - a.revenue;
        if (sortBy === 'name') return a.name.localeCompare(b.name, 'vi');
        return b.kpi - a.kpi;
      });
  }, [search, roleFilter, sortBy]);

  const roleDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredStaff.forEach((s) => {
      counts[s.role] = (counts[s.role] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [filteredStaff]);

  const avgKpi = useMemo(() => {
    if (!filteredStaff.length) return 0;
    return filteredStaff.reduce((sum, s) => sum + s.kpi, 0) / filteredStaff.length;
  }, [filteredStaff]);

  const avgProgress = useMemo(() => {
    if (!filteredStaff.length) return 0;
    return filteredStaff.reduce((sum, s) => sum + s.progress, 0) / filteredStaff.length;
  }, [filteredStaff]);

  const totalRevenue = useMemo(() => {
    return filteredStaff.reduce((sum, s) => sum + s.revenue, 0);
  }, [filteredStaff]);

  const trendData = TREND_BY_PERIOD[period];

  const handleReset = () => {
    setPeriod('month');
    setSearch('');
    setRoleFilter('ALL');
    setSortBy('kpi');
  };

  return (
    <div className="w-full space-y-5">
      {/* Header */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Hiệu suất nhân viên</h1>
            <p className="text-slate-500 text-sm mt-0.5">Theo dõi phân bố vai trò, chỉ số KPI và tiến độ công việc</p>
          </div>
        </div>
      </div>

      {/* Bộ lọc nâng cao */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mr-1.5">Kỳ:</span>
            {([
              { id: 'month', label: 'Tháng này' },
              { id: 'quarter', label: 'Quý này' },
              { id: 'year', label: 'Năm nay' },
            ] as const).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  period === p.id ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Đặt lại
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm tên nhân viên..."
            className="flex-1 min-w-[200px] border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-700 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition-colors"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25"
          >
            <option value="ALL">Tất cả vai trò</option>
            <option value="Nha sĩ">Nha sĩ</option>
            <option value="Quản lý">Quản lý</option>
            <option value="Phụ tá">Phụ tá</option>
            <option value="Lễ tân">Lễ tân</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'kpi' | 'progress' | 'revenue' | 'name')}
            className="border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25"
          >
            <option value="kpi">Sắp xếp: KPI cao nhất</option>
            <option value="progress">Sắp xếp: Tiến độ cao nhất</option>
            <option value="revenue">Sắp xếp: Doanh thu cao nhất</option>
            <option value="name">Sắp xếp: Tên (A-Z)</option>
          </select>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Tổng nhân sự</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{filteredStaff.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">KPI trung bình</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{avgKpi.toFixed(1)}%</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Tiến độ hoàn thành</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{avgProgress.toFixed(1)}%</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Doanh thu đóng góp</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{totalRevenue.toLocaleString('vi-VN')} đ</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* KPI & Progress Trend */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Xu hướng KPI & Tiến độ</h2>
              <p className="text-xs text-slate-500 mt-0.5">So sánh chỉ tiêu KPI và tiến độ thực tế theo kỳ</p>
            </div>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setTrendStyle('area')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  trendStyle === 'area' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Miền
              </button>
              <button
                type="button"
                onClick={() => setTrendStyle('bar')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  trendStyle === 'bar' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Cột
              </button>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={270}>
            {trendStyle === 'area' ? (
              <AreaChart data={trendData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="kpiGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="progressGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis domain={[60, 100]} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} unit="%" />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area type="monotone" dataKey="KPI" stroke="#3b82f6" strokeWidth={2.5} fill="url(#kpiGrad)" name="KPI (%)" />
                <Area type="monotone" dataKey="TienDo" stroke="#0d9488" strokeWidth={2.5} fill="url(#progressGrad)" name="Tiến độ (%)" />
              </AreaChart>
            ) : (
              <BarChart data={trendData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} unit="%" />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="KPI" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={36} name="KPI (%)" />
                <Bar dataKey="TienDo" fill="#0d9488" radius={[6, 6, 0, 0]} maxBarSize={36} name="Tiến độ (%)" />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Role Distribution Donut */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 mb-0.5">Phân bố vai trò nhân viên</h2>
            <p className="text-xs text-slate-500 mb-3">Tỉ lệ cơ cấu theo vị trí công việc đang lọc</p>
          </div>
          <div className="w-full h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={roleDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={92}
                  paddingAngle={4}
                  cornerRadius={6}
                >
                  {roleDistribution.map((_, idx) => (
                    <Cell key={`role-${idx}`} fill={ROLE_COLORS[idx % ROLE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-4 pt-2 border-t border-slate-100">
            {roleDistribution.map((item, idx) => (
              <div key={item.name} className="flex items-center gap-2 text-xs text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: ROLE_COLORS[idx % ROLE_COLORS.length] }} />
                <span className="font-medium text-slate-700">{item.name}:</span>
                <span className="tabular-nums">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bảng chi tiết */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Chi tiết hiệu suất nhân viên</h2>
            <p className="text-xs text-slate-500 mt-0.5">Bảng tổng hợp kết quả đánh giá từng nhân sự</p>
          </div>
          <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
            {filteredStaff.length} nhân sự
          </span>
        </div>
        <Box className="overflow-x-auto">
          <Table size="small">
            <TableHead>
              <TableRow className="bg-slate-50/80">
                <TableCell className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3">Tên nhân viên</TableCell>
                <TableCell className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3">Chức vụ</TableCell>
                <TableCell className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3">Lượt phục vụ</TableCell>
                <TableCell className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3">Doanh thu</TableCell>
                <TableCell className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3">KPI</TableCell>
                <TableCell className="text-xs font-semibold uppercase tracking-wider text-slate-500 py-3">Tiến độ</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredStaff.map((row) => (
                <TableRow key={row.id} hover className="hover:bg-slate-50/70">
                  <TableCell className="font-medium text-slate-800 py-3">{row.name}</TableCell>
                  <TableCell className="text-slate-600 py-3">{row.role}</TableCell>
                  <TableCell className="text-slate-700 py-3 tabular-nums">{row.appointments}</TableCell>
                  <TableCell className="text-slate-700 py-3 tabular-nums">{row.revenue.toLocaleString('vi-VN')} đ</TableCell>
                  <TableCell className="py-3">
                    <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100 tabular-nums">
                      {row.kpi}%
                    </span>
                  </TableCell>
                  <TableCell className="py-3">
                    <div className="flex items-center gap-2 min-w-[110px]">
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-teal-500 rounded-full" style={{ width: `${row.progress}%` }} />
                      </div>
                      <span className="text-xs font-medium text-emerald-700 tabular-nums">{row.progress}%</span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredStaff.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-sm text-slate-400">
                    Không tìm thấy nhân viên phù hợp với bộ lọc
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>
      </div>
    </div>
  );
};

export default HieuSuatNV;

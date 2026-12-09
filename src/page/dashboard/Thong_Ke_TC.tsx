import React, { useState, useEffect } from 'react';
import { Wallet, Receipt, Sparkles, Download } from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import html2canvas from 'html2canvas';

interface RevenueData {
  date: string;
  revenue: number;
}

interface Transaction {
  id: string;
  dateTime: string; // YYYY-MM-DD HH:mm
  customer: string;
  service: string;
  amount: number;
  status: 'paid' | 'refunded' | 'pending';
}

const sampleMonthlyData: RevenueData[] = [
  { date: '2024-01', revenue: 10000000 },
  { date: '2024-02', revenue: 15000000 },
  { date: '2024-03', revenue: 12500000 },
  { date: '2024-04', revenue: 20000000 },
  { date: '2024-05', revenue: 18000000 },
  { date: '2024-06', revenue: 25000000 },
];

const ThongKeTC: React.FC = () => {
  const [data, setData] = useState<RevenueData[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<'month' | 'quarter' | 'year'>('month');
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<RevenueData | null>(null);
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);

  // Fake transaction lists per month (for drill-down display)
  const fakeTransactionsByMonth: Record<string, Transaction[]> = {
    '2024-01': [
      { id: 'T-2401-01', dateTime: '2024-01-03 09:12', customer: 'Nguyễn Văn A', service: 'Cạo vôi răng', amount: 200000, status: 'paid' },
      { id: 'T-2401-02', dateTime: '2024-01-05 11:30', customer: 'Trần Thị B', service: 'Trám răng', amount: 350000, status: 'paid' },
      { id: 'T-2401-03', dateTime: '2024-01-12 14:00', customer: 'Lê Thị C', service: 'Tẩy trắng', amount: 2500000, status: 'paid' },
    ],
    '2024-02': [
      { id: 'T-2402-01', dateTime: '2024-02-02 10:00', customer: 'Phạm D', service: 'Nhổ răng khôn', amount: 900000, status: 'paid' },
      { id: 'T-2402-02', dateTime: '2024-02-15 13:45', customer: 'Hoàng E', service: 'Cấy Implant', amount: 12000000, status: 'paid' },
      { id: 'T-2402-03', dateTime: '2024-02-20 09:30', customer: 'Vũ F', service: 'Trám răng', amount: 300000, status: 'refunded' },
    ],
    '2024-03': [
      { id: 'T-2403-01', dateTime: '2024-03-04 08:50', customer: 'Đỗ G', service: 'Lấy tủy', amount: 800000, status: 'paid' },
      { id: 'T-2403-02', dateTime: '2024-03-10 15:00', customer: 'Bùi H', service: 'Trám răng', amount: 350000, status: 'paid' },
    ],
    '2024-04': [
      { id: 'T-2404-01', dateTime: '2024-04-01 09:00', customer: 'Nguyễn I', service: 'Niềng răng', amount: 50000000, status: 'pending' },
      { id: 'T-2404-02', dateTime: '2024-04-11 10:30', customer: 'Lê J', service: 'Tẩy trắng', amount: 3200000, status: 'paid' },
    ],
    '2024-05': [
      { id: 'T-2405-01', dateTime: '2024-05-02 11:00', customer: 'Trần K', service: 'Cạo vôi răng', amount: 150000, status: 'paid' },
      { id: 'T-2405-02', dateTime: '2024-05-18 14:20', customer: 'Phan L', service: 'Trám răng', amount: 300000, status: 'paid' },
    ],
    '2024-06': [
      { id: 'T-2406-01', dateTime: '2024-06-05 09:30', customer: 'Hoàng M', service: 'Cấy Implant', amount: 10000000, status: 'paid' },
      { id: 'T-2406-02', dateTime: '2024-06-20 16:00', customer: 'Võ N', service: 'Bọc sứ', amount: 4500000, status: 'paid' },
    ],
  };

  const getTransactionsForMonth = (monthKey?: string) => {
    if (!monthKey) return [] as Transaction[];
    return fakeTransactionsByMonth[monthKey] || [];
  };

  useEffect(() => {
    setLoading(true);
    setTimeout(() => {
      setData(sampleMonthlyData);
      setLoading(false);
    }, 800);
  }, [selectedPeriod]);

  const totalRevenue = data.reduce((sum, d) => sum + d.revenue, 0);
  const prevTotal = totalRevenue * 0.85;
  const growth = prevTotal ? ((totalRevenue - prevTotal) / prevTotal) * 100 : 0;

  const handleDownloadChart = async () => {
    const chartElement = document.getElementById('revenue-chart');
    if (!chartElement) return;
    const canvas = await html2canvas(chartElement);
    const link = document.createElement('a');
    link.download = 'revenue-chart.png';
    link.href = canvas.toDataURL();
    link.click();
  };

  const exportTransactionsCSV = (txs: Transaction[]) => {
    if (!txs || txs.length === 0) return;
    const headers = ['ID', 'Ngày giờ', 'Khách hàng', 'Dịch vụ', 'Số tiền', 'Trạng thái'];
    const rows = txs.map(t => [t.id, t.dateTime, t.customer, t.service, t.amount, t.status]);
    const csv = [headers, ...rows].map(r => r.map(String).map(s => '"' + s.replace(/"/g, '""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions-${selectedItem?.date || 'export'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh]">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-5">
      {/* Header */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 flex-shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Thống kê tài chính</h1>
            <p className="text-slate-500 text-sm mt-0.5">Tổng quan doanh thu, giao dịch và xu hướng tăng trưởng</p>
          </div>
        </div>
        <button
          onClick={handleDownloadChart}
          className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors shadow-sm"
        >
          <Download className="w-4 h-4" />
          Tải biểu đồ
        </button>
      </div>

      {/* Bộ lọc */}
      <div className="bg-white px-5 py-3.5 rounded-2xl shadow-sm border border-slate-200/80 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex flex-wrap gap-4 items-center">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value as 'month' | 'quarter' | 'year')}
            className="border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-700 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors"
          >
            <option value="month">Theo Tháng</option>
            <option value="quarter">Theo Quý</option>
            <option value="year">Theo Năm</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={compareMode}
              onChange={(e) => setCompareMode(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            So sánh với kỳ trước
          </label>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500 font-medium">Tổng doanh thu</p>
            <p className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">{totalRevenue.toLocaleString()} VND</p>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium mt-2 ${growth >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
              {growth >= 0 ? '+' : ''}{growth.toFixed(2)}% so với kỳ trước
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500 font-medium">Số giao dịch</p>
            <p className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">550</p>
            <p className="text-xs mt-2 text-slate-500">Giao dịch trong kỳ</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center flex-shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500 font-medium">Dịch vụ bán chạy</p>
            <p className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">3</p>
            <p className="text-xs mt-2 text-slate-500">Nhóm dịch vụ nổi bật</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Biểu đồ doanh thu */}
        <div id="revenue-chart" className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Biểu đồ doanh thu</h2>
          <p className="text-xs text-slate-500 mb-4">Nhấn vào cột để xem chi tiết giao dịch</p>
          <ResponsiveContainer width="100%" height={270}>
            <BarChart data={data} onClick={(e) => setSelectedItem(e.activePayload?.[0]?.payload || null)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
              <Tooltip
                formatter={(value) => value.toLocaleString() + ' VND'}
                contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="revenue" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Hiện tại" />
              {compareMode && <Bar dataKey="prevRevenue" fill="#0d9488" radius={[6, 6, 0, 0]} name="Kỳ trước" />}
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Biểu đồ đường */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Xu hướng doanh thu</h2>
          <p className="text-xs text-slate-500 mb-4">Biến động doanh thu qua các kỳ</p>
          <ResponsiveContainer width="100%" height={270}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
              <Tooltip
                formatter={(value) => value.toLocaleString() + ' VND'}
                contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Line type="monotone" dataKey="revenue" stroke="#0d9488" strokeWidth={2.5} dot={{ r: 4, fill: '#0d9488' }} name="Doanh thu" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bảng chi tiết */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80 overflow-x-auto">
        <h2 className="text-base font-semibold text-slate-900 mb-1">Bảng chi tiết</h2>
        <p className="text-xs text-slate-500 mb-4">Nhấn vào một dòng để xem danh sách giao dịch trong kỳ</p>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50/80 text-slate-500 border-b border-slate-200/70">
              <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider">Kỳ</th>
              <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider">Doanh thu</th>
              <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider">Tỉ lệ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.map((row, i) => (
              <tr key={i} className="cursor-pointer hover:bg-slate-50/80 transition-colors" onClick={() => setSelectedItem(row)}>
                <td className="py-3 px-4 font-medium text-slate-800">{row.date}</td>
                <td className="py-3 px-4 text-slate-700 tabular-nums">{row.revenue.toLocaleString()} VND</td>
                <td className="py-3 px-4">
                  <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100 tabular-nums">
                    {((row.revenue / totalRevenue) * 100).toFixed(2)}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal chi tiết drill-down */}
      {selectedItem && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] flex items-start md:items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xl border border-slate-200/80 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold">Chi tiết {selectedItem.date}</h3>
                <p className="text-sm text-gray-600">Tổng doanh thu: <span className="font-semibold">{selectedItem.revenue.toLocaleString()} VND</span></p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => exportTransactionsCSV(getTransactionsForMonth(selectedItem.date))} className="bg-green-600 text-white px-3 py-1 rounded">Xuất CSV</button>
                <button onClick={() => setSelectedItem(null)} className="bg-gray-200 px-3 py-1 rounded">Đóng</button>
              </div>
            </div>

            {/* Transactions table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="p-2 text-left">ID</th>
                    <th className="p-2 text-left">Ngày giờ</th>
                    <th className="p-2 text-left">Khách</th>
                    <th className="p-2 text-left">Dịch vụ</th>
                    <th className="p-2 text-right">Số tiền</th>
                    <th className="p-2 text-left">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {getTransactionsForMonth(selectedItem.date).map((tx) => (
                    <React.Fragment key={tx.id}>
                      <tr className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => setExpandedTxId(expandedTxId === tx.id ? null : tx.id)}>
                        <td className="p-2">{tx.id}</td>
                        <td className="p-2">{tx.dateTime}</td>
                        <td className="p-2">{tx.customer}</td>
                        <td className="p-2">{tx.service}</td>
                        <td className="p-2 text-right">{tx.amount.toLocaleString()} VND</td>
                        <td className="p-2">{tx.status === 'paid' ? <span className="text-green-600 font-medium">Thanh toán</span> : tx.status === 'refunded' ? <span className="text-red-600 font-medium">Hoàn tiền</span> : <span className="text-yellow-600 font-medium">Đang chờ</span>}</td>
                      </tr>
                      {expandedTxId === tx.id && (
                        <tr className="bg-gray-50">
                          <td colSpan={6} className="p-3 text-sm text-gray-700">
                            <div><strong>Chi tiết giao dịch:</strong></div>
                            <div>Mã: {tx.id}</div>
                            <div>Thời gian: {tx.dateTime}</div>
                            <div>Khách hàng: {tx.customer}</div>
                            <div>Dịch vụ: {tx.service}</div>
                            <div>Số tiền: {tx.amount.toLocaleString()} VND</div>
                            <div>Trạng thái: {tx.status}</div>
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
      )}
    </div>
  );
};

export default ThongKeTC;
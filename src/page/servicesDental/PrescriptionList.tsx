import { useEffect, useState, useRef } from 'react';
import {
  Box,
  Typography,
  Stack,
  TextField,
  Button,
  CircularProgress,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Divider,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,

  useTheme,
  useMediaQuery,
} from '@mui/material';
import Autocomplete from '@mui/material/Autocomplete';
import AddIcon from '@mui/icons-material/Add';
import { DataGrid, GridColDef, GridRowSelectionModel } from '@mui/x-data-grid';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import PrintIcon from '@mui/icons-material/Print';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import { ClipboardCheck, Download, Printer, Trash2 } from 'lucide-react';
import PrescriptionAPI, { type Prescription } from '../../services/prescription';
import DrugAPI, { type DrugItem } from '../../services/drugs';
import ExcelJS from 'exceljs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { toast } from 'react-toastify';

export default function PrescriptionListPage() {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('sm'));
  const isSm = useMediaQuery(theme.breakpoints.down('md'));
  const [loading, setLoading] = useState(false);
  const [loadingDrugs, setLoadingDrugs] = useState(false);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [drugsList, setDrugsList] = useState<DrugItem[]>([]);
  const [filterDateFrom, setFilterDateFrom] = useState<Date | null>(null);
  const [filterDateTo, setFilterDateTo] = useState<Date | null>(null);
  const [filterDoctor, setFilterDoctor] = useState<string>('');
  const [selectionModel, setSelectionModel] = useState<GridRowSelectionModel>([]);
  const [searchText, setSearchText] = useState('');

  // shared loader used across actions
  const loadData = async () => {
    setLoading(true);
    try {
      const pRes = await PrescriptionAPI.getAll();
      if (pRes && pRes.success) setPrescriptions(pRes.data || []);
      else {
        setPrescriptions([]);
        toast.error(pRes?.message || 'Không tải được danh sách đơn');
      }
    } catch {
      toast.error('Lỗi khi tải dữ liệu');
      setPrescriptions([]);
    } finally {
      setLoading(false);
    }
  };

  const loadDrugs = async () => {
    setLoadingDrugs(true);
    try {
      const dRes = await DrugAPI.getDrugs();
      if (dRes && dRes.success) setDrugsList(dRes.data || []);
      else setDrugsList([]);
    } catch {
      setDrugsList([]);
    } finally {
      setLoadingDrugs(false);
    }
  };

  useEffect(() => { void loadData(); void loadDrugs(); }, []);

  // watch container size changes (e.g. sidebar collapse/expand) and trigger a window
  // resize event so DataGrid can recompute column widths. Debounced to avoid churn.
  const containerRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | null = null;
    if (typeof ResizeObserver === 'undefined') return undefined;
    const el = containerRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => {
      if (t) clearTimeout(t);
      t = setTimeout(() => { window.dispatchEvent(new Event('resize')); }, 120);
    });
    ro.observe(el);
    return () => { ro.disconnect(); if (t) clearTimeout(t); };
    // intentionally run once on mount; containerRef is mutable and not a valid dep
  }, []);

  const filtered = prescriptions.filter(p => {
    if (!searchText) return true;
    const q = searchText.trim().toLowerCase();
    // Hỗ trợ cả nested patient/doctor objects và flat fields
    const patientName = p.patient?.fullName || p.patient?.username || p.patientName || '';
    const doctorName = p.doctor?.name || p.doctorName || '';
    return (
      String(p.id).includes(q) ||
      patientName.toLowerCase().includes(q) ||
      doctorName.toLowerCase().includes(q) ||
      (p.discountCode || '').toLowerCase().includes(q)
    );
  });

  const doctorOptions = Array.from(
    new Set(
      prescriptions
        .map(p => (p.doctor?.name || p.doctorName || '').trim())
        .filter(Boolean)
    )
  );

  // apply doctor & date range filter (by createdAt date) if set, then sort newest first
  const filteredWithDate = filtered
    .filter(p => {
      if (filterDoctor) {
        const dName = (p.doctor?.name || p.doctorName || '').trim();
        if (dName !== filterDoctor) return false;
      }
      if (!filterDateFrom && !filterDateTo) return true;
      if (!p.createdAt) return false;
      const d = new Date(p.createdAt);
      if (filterDateFrom) {
        const from = new Date(filterDateFrom);
        from.setHours(0, 0, 0, 0);
        if (d < from) return false;
      }
      if (filterDateTo) {
        const to = new Date(filterDateTo);
        to.setHours(23, 59, 59, 999);
        if (d > to) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (tb !== ta) return tb - ta; // newest first
      // tie-breaker by id desc if dates are equal or missing
      return (Number(b.id) || 0) - (Number(a.id) || 0);
    });

  // appointment filter removed — using date picker instead

  type GridRow = {
    id: number;
    patient: string;
    doctorName: string;
    totalFormatted: string;
    discountLabel: string;
    finalAmountFormatted: string;
    createdAtStr: string;
  };

  const rows: GridRow[] = filteredWithDate.map(p => ({
    id: p.id,
    // Lấy từ nested patient/doctor objects, fallback sang flat fields
    patient: p.patient?.fullName || p.patient?.username || p.patientName || '',
    doctorName: p.doctor?.name || p.doctorName || '',
    totalFormatted: `${(p.totalAmount ?? 0).toLocaleString('vi-VN')} đ`,
    discountLabel: p.discountPercent != null ? `${p.discountPercent}%` : (p.discountAmount && p.discountAmount > 0 ? `${p.discountAmount.toLocaleString('vi-VN')} đ` : '-'),
    finalAmountFormatted: `${(p.finalAmount ?? 0).toLocaleString('vi-VN')} đ`,
    createdAtStr: p.createdAt ? new Date(p.createdAt).toLocaleString() : ''
  }));

  // UI state for dialogs/actions
  const [viewOpen, setViewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);
  const [selected, setSelected] = useState<Prescription | null>(null);
  const [originalSelected, setOriginalSelected] = useState<Prescription | null>(null);
  const [drugToAdd, setDrugToAdd] = useState<DrugItem | null>(null);

  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingXlsx, setExportingXlsx] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Detect if prescription has changes
  const hasChanges = selected && originalSelected ? 
    JSON.stringify(selected) !== JSON.stringify(originalSelected) 
    : false;

  const printInvoice = (pres: Prescription) => {
    const html = buildWrappedInvoiceHtml(pres);
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(html);
    win.document.close();
    setTimeout(() => { win.print(); }, 500);
  };



  const exportInvoicePdf = async (pres: Prescription) => {
    setExportingPdf(true);
    let container: HTMLDivElement | null = null;
    try {
      container = document.createElement('div');
      container.style.padding = '12px';
      // use the content-only HTML for the container (html2pdf will render the node)
      container.innerHTML = buildInvoiceContentHtml(pres);
      document.body.appendChild(container);

      // dynamic import html2pdf
      const html2pdfModule = (await import('html2pdf.js')).default ?? (await import('html2pdf.js'));
      const opt = {
        margin: [6, 6, 6, 6],
        filename: `invoice_${pres.id || 'unknown'}.pdf`,
        html2canvas: { scale: 2.2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };
      // call html2pdf
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (html2pdfModule() as any).set(opt).from(container).save();
    } catch (err) {
      console.error(err);
      toast.error('Lỗi khi xuất PDF');
    } finally {
      setExportingPdf(false);
      if (container && container.parentNode) container.parentNode.removeChild(container);
    }
  };



  // Actions


  const handleExportXlsx = async () => {
    try {
      const selectedIds = selectionModel && selectionModel.length ? selectionModel.map(Number) : [];
      const selectedRows = selectedIds.length ? rows.filter(r => selectedIds.includes(r.id)) : rows;
      if (!selectedRows.length) { toast.info('Không có dữ liệu để xuất'); return; }

      setExportingXlsx(true);

      const headerCols = [
        { key: 'id', label: 'ID' },
        { key: 'patient', label: 'Bệnh nhân' },
        { key: 'doctorName', label: 'Bác sĩ' },
        { key: 'totalFormatted', label: 'Tổng' },
        { key: 'discountLabel', label: 'Giảm' },
        { key: 'finalAmountFormatted', label: 'Thanh toán' },
        { key: 'createdAtStr', label: 'Ngày' }
      ];

      const now = new Date();
      const exportedAt = now.toISOString().replace('T', ' ').slice(0, 19);
      const reportTitle = 'BÁO CÁO: DANH SÁCH ĐƠN THUỐC';

      const selectedPrescriptions = selectedIds.length ? selectedIds.map(id => prescriptions.find(p => p.id === Number(id))).filter(Boolean) as Prescription[] : filteredWithDate;
      const totalCount = selectedPrescriptions.length;
      const totalFinalAmount = selectedPrescriptions.reduce((s, p) => s + (p.finalAmount ?? 0), 0);

      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Prescriptions');

      sheet.columns = headerCols.map(h => ({ header: h.label, key: h.key, width: 24 }));

      const lastCol = headerCols.length;
      sheet.mergeCells(1, 1, 1, lastCol);
      const titleCell = sheet.getCell('A1');
      titleCell.value = reportTitle;
      titleCell.font = { name: 'Arial', size: 14, bold: true };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' } as Partial<ExcelJS.Alignment>;

      const companyName = 'NHAKHOA CRM';
      sheet.getCell('A2').value = 'Đơn vị';
      sheet.getCell('B2').value = companyName;
      sheet.getCell('A3').value = 'Thời gian xuất';
      sheet.getCell('B3').value = exportedAt;
      sheet.getCell('A4').value = 'Bộ lọc';
      sheet.getCell('B4').value = searchText || (filterDoctor ? filterDoctor : 'Tất cả');
      sheet.getCell('A5').value = 'Số lượng bản ghi';
      sheet.getCell('B5').value = totalCount;
      sheet.getCell('A6').value = 'Tổng thanh toán (đ)';
      sheet.getCell('B6').value = totalFinalAmount;

      const headerRowNumber = 8;
      const headerRow = sheet.getRow(headerRowNumber);
      headerCols.forEach((h, idx) => {
        const cell = headerRow.getCell(idx + 1);
        cell.value = h.label;
        cell.font = { bold: true, name: 'Arial', size: 11 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E1F2' } } as ExcelJS.Fill;
        cell.alignment = { horizontal: 'center', vertical: 'middle' } as Partial<ExcelJS.Alignment>;
        cell.border = {
          top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' }
        } as Partial<ExcelJS.Borders>;
      });
      headerRow.height = 20;

      sheet.views = [{ state: 'frozen', ySplit: headerRowNumber }];

      let rowIndex = headerRowNumber + 1;
      selectedRows.forEach((r, idx) => {
        const rec = r as Record<string, unknown>;
        const row = sheet.getRow(rowIndex);
        headerCols.forEach((h, ci) => {
          const val = rec[h.key] as string | number | null | undefined;
          const cell = row.getCell(ci + 1);
          cell.value = (val ?? '') as string | number;
          if (h.key === 'patient' || h.key === 'doctorName') cell.alignment = { wrapText: true, vertical: 'top' } as Partial<ExcelJS.Alignment>;
        });
        const isAlt = idx % 2 === 1;
        row.eachCell({ includeEmpty: true }, (cell: ExcelJS.Cell) => {
          if (isAlt) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F9FC' } } as ExcelJS.Fill;
          cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } } as Partial<ExcelJS.Borders>;
        });
        row.commit();
        rowIndex++;
      });

      sheet.autoFilter = {
        from: { row: headerRowNumber, column: 1 },
        to: { row: headerRowNumber, column: lastCol }
      };

      const buf = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `prescriptions-${(new Date()).toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      toast.success('Đã xuất file Excel');
    } catch (err) {
      console.error('exportXlsx error', err);
      toast.error('Lỗi khi xuất Excel. Vui lòng cài `exceljs` và thử lại.');
    } finally {
      setExportingXlsx(false);
    }
  };

  const handleBulkDelete = () => {
    if (!selectionModel || selectionModel.length === 0) {
      toast.info('Chọn ít nhất một đơn để xóa');
      return;
    }
    setBulkDeleteConfirmOpen(true);
  };

  const confirmBulkDelete = async () => {
    if (!selectionModel || selectionModel.length === 0) {
      setBulkDeleteConfirmOpen(false);
      return;
    }
    try {
      setLoading(true);
      await Promise.all(selectionModel.map(id => PrescriptionAPI.delete(Number(id))));
      toast.success('Đã xóa');
      setSelectionModel([]);
      setBulkDeleteConfirmOpen(false);
      void loadData();
    } catch {
      toast.error('Lỗi khi xóa');
    } finally {
      setLoading(false);
    }
  };

  const handlePrintSelected = () => {
    const selectedIds = selectionModel && selectionModel.length ? selectionModel.map(Number) : [];
    const selectedPres = selectedIds.length ? selectedIds.map(id => prescriptions.find(p => p.id === Number(id))).filter(Boolean) as Prescription[] : (prescriptions.length ? [prescriptions[0]] : []);
    if (!selectedPres.length) {
      toast.info('Không có đơn để in');
      return;
    }
    const combined = selectedPres.map(p => buildInvoiceContentHtml(p)).join('<div style="page-break-after: always;"></div>');
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(buildWrappedHtml(combined));
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); }, 500);
  };

  const escapeHtml = (s: unknown) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  // Helper to build invoice inner content (used for printing, PDF export)
  const buildInvoiceContentHtml = (pres: Prescription) => {
    const rowsHtml = (pres.drugs || []).map(d => {
      // Dùng drugPrice từ response API (snapshot giá)
      const unit = Number(d.drugPrice ?? 0);
      const qty = d.quantity ?? 1;
      const line = Number(d.lineTotal ?? unit * qty);
      return `<tr><td style="padding:8px;border-bottom:1px solid #eee">${escapeHtml(d.drugName)}${d.note ? ` — ${escapeHtml(d.note)}` : ''}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:center">${qty}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right">${unit.toLocaleString('vi-VN')} đ</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right">${line.toLocaleString('vi-VN')} đ</td></tr>`;
    }).join('');

    const subtotal = pres.totalAmount ?? 0;
    const discountLabel = pres.discountPercent != null ? `${pres.discountPercent}%` : (pres.discountAmount && pres.discountAmount > 0 ? `${pres.discountAmount.toLocaleString('vi-VN')} đ` : '0');
    const total = pres.finalAmount ?? subtotal - (pres.discountAmount ?? 0);
    const patientContact = (pres as unknown as { patientPhone?: string }).patientPhone || pres.patientEmail || '';

    return `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial; color:#111; max-width:800px; margin:0 auto;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px">
          <div>
            <div style="display:flex;align-items:center;">
             <img src="/tooth.png" style="width:30px; height:30px; margin-right:4px"/>
            <p style="font-weight:700;font-size:24px">Nha Khoa Hoàng Bình</p>
            </div>
            <div style="font-weight:700;font-size:18px;margin-top:4px">Phòng khám / Nhà thuốc</div>
            <div style="font-size:12px;color:#444">Địa chỉ: 123, Vạn Kiếp, Thành phố Hồ Chí Minh</div>
            <div style="font-size:12px;color:#444">SĐT: 0123456789</div>
          </div>
          <div style="text-align:right">
            <div style="font-weight:700">Hóa đơn: #${escapeHtml(pres.id)}</div>
            <div style="font-size:12px;color:#444">Ngày: ${pres.createdAt ? escapeHtml(new Date(pres.createdAt).toLocaleString()) : ''}</div>
          </div>
        </div>
        <hr style="border:none;border-bottom:1px solid #ddd;margin:8px 0"/>

        <div style="display:flex;justify-content:space-between;margin-bottom:12px">
          <div>
            <div style="font-size:13px;font-weight:600">Bệnh nhân</div>
            <div style="font-size:13px">${escapeHtml(pres.patient?.fullName || pres.patient?.username || pres.patientName || '')}</div>
            <div style="font-size:12px;color:#555">${escapeHtml(patientContact)}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:13px;font-weight:600">Bác sĩ</div>
            <div style="font-size:13px">${escapeHtml(pres.doctor?.name || pres.doctorName || '')}</div>
          </div>
        </div>

        <table style="width:100%;border-collapse:collapse;margin-top:6px">
          <thead>
            <tr>
              <th style="text-align:left;padding:8px;border-bottom:2px solid #ddd">Sản phẩm</th>
              <th style="text-align:center;padding:8px;border-bottom:2px solid #ddd;width:64px">SL</th>
              <th style="text-align:right;padding:8px;border-bottom:2px solid #ddd;width:120px">Đơn giá</th>
              <th style="text-align:right;padding:8px;border-bottom:2px solid #ddd;width:140px">Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div style="display:flex;justify-content:flex-end;margin-top:12px">
          <div style="width:320px">
            <div style="display:flex;justify-content:space-between;padding:6px 0"><div>Tổng</div><div>${(subtotal).toLocaleString('vi-VN')} đ</div></div>
            <div style="display:flex;justify-content:space-between;padding:6px 0"><div>Giảm</div><div>${escapeHtml(discountLabel)}</div></div>
            <div style="display:flex;justify-content:space-between;padding:6px 0;font-weight:700;font-size:1.05em"><div>Thanh toán</div><div>${(total).toLocaleString('vi-VN')} đ</div></div>
          </div>
        </div>

        <div style="margin-top:12px"><strong>Ghi chú:</strong> ${escapeHtml(pres.note || '-')}</div>

        <div style="margin-top:28px; display:flex; justify-content:space-between; align-items:flex-end;">
          <div style="width:48%; text-align:left">
            <div style="font-size:13px;color:#444">Bệnh nhân:</div>
            <div style="font-style:italic;color:#666;margin-bottom:6px">(Chữ ký xác nhận)</div>
            <div style="height:60px"></div>
            <div style="border-top:1px solid #000; display:inline-block; padding-top:6px">${escapeHtml(pres.patient?.fullName || pres.patient?.username || pres.patientName || '')}</div>
          </div>
          <div style="width:48%; text-align:right">
            <div style="font-size:13px;color:#444">Bác sĩ kê đơn / điều trị</div>
            <div style="font-style:italic;color:#666;margin-bottom:6px">(Chữ ký xác nhận)</div>
            <div style="height:60px"></div>
            <div style="border-top:1px solid #000; display:inline-block; padding-top:6px">${escapeHtml(pres.doctor?.name || pres.doctorName || '')}</div>
          </div>
        </div>
      </div>
    `;
  };

  const buildWrappedHtml = (content: string) => `<!doctype html><html><head><meta charset="utf-8"><title>Hóa đơn</title><style>@page{size: A4; margin:12mm;} body{margin:0;padding:12px;background:#fff;color:#111}</style></head><body>${content}</body></html>`;

  const buildWrappedInvoiceHtml = (pres: Prescription) => buildWrappedHtml(buildInvoiceContentHtml(pres));

  const totalRevenue = prescriptions.reduce((s, p) => s + (p.finalAmount ?? 0), 0);

  return (
    <div className="w-full space-y-5">

      {/* Header Section */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Danh sách đơn thuốc</h1>
            <p className="text-slate-500 text-sm mt-0.5">Tra cứu, in ấn, xuất Excel và quản lý đơn thuốc đã kê</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportXlsx}
            disabled={exportingXlsx}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-sm font-medium transition"
          >
            {exportingXlsx ? <CircularProgress size={16} /> : <Download className="w-4 h-4 text-slate-500" />}
            Xuất Excel
          </button>
          <button
            type="button"
            onClick={handlePrintSelected}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-medium shadow-sm transition"
          >
            <Printer className="w-4 h-4" />
            In đơn
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Tổng đơn thuốc</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{prescriptions.length}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">Tổng giá trị đơn</div>
          <div className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">{totalRevenue.toLocaleString('vi-VN')} đ</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Kết quả hiển thị</div>
          <div className="text-2xl font-bold text-slate-700 mt-1 tabular-nums">{filteredWithDate.length}</div>
        </div>
      </div>

      {/* Filter & DataGrid Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
            <input
              type="text"
              placeholder="Tìm theo bệnh nhân, bác sĩ, mã đơn..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-700 w-full sm:w-60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
            />
            <select
              value={filterDoctor}
              onChange={(e) => setFilterDoctor(e.target.value)}
              className="border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
            >
              <option value="">Tất cả bác sĩ</option>
              {doctorOptions.map(doc => (
                <option key={doc} value={doc}>{doc}</option>
              ))}
            </select>
            <div className="w-full sm:w-40">
              <LocalizationProvider dateAdapter={AdapterDateFns}>
                <DatePicker
                  label="Từ ngày"
                  value={filterDateFrom}
                  onChange={(newValue) => setFilterDateFrom(newValue ? new Date(newValue.valueOf()) : null)}
                  slotProps={{ textField: { size: 'small', fullWidth: true } }}
                />
              </LocalizationProvider>
            </div>
            <div className="w-full sm:w-40">
              <LocalizationProvider dateAdapter={AdapterDateFns}>
                <DatePicker
                  label="Đến ngày"
                  value={filterDateTo}
                  onChange={(newValue) => setFilterDateTo(newValue ? new Date(newValue.valueOf()) : null)}
                  slotProps={{ textField: { size: 'small', fullWidth: true } }}
                />
              </LocalizationProvider>
            </div>
            {(filterDateFrom || filterDateTo || filterDoctor || searchText) && (
              <button
                type="button"
                onClick={() => { setFilterDateFrom(null); setFilterDateTo(null); setFilterDoctor(''); setSearchText(''); }}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
              >
                Đặt lại
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleBulkDelete}
            disabled={!selectionModel || selectionModel.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 hover:bg-rose-100 disabled:opacity-45 disabled:pointer-events-none text-rose-600 border border-rose-200/80 rounded-xl text-xs font-medium transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Xóa chọn {selectionModel.length > 0 ? `(${selectionModel.length})` : ''}
          </button>
        </div>

        {loading ? (
          <Box sx={{ p: 6, display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>
        ) : (
          <Box sx={{ minHeight: 0, maxWidth: '100%' }} ref={containerRef}>
            {(() => {
              const commonCols: GridColDef[] = [
                {
                  field: 'id',
                  headerName: 'Mã',
                  width: 90,
                  renderCell: (params) => <span className="text-slate-500 font-medium tabular-nums">#{params.value}</span>
                },
                {
                  field: 'patient',
                  headerName: 'Bệnh nhân',
                  flex: 1,
                  minWidth: 160,
                  renderCell: (params) => <span className="font-medium text-slate-900">{params.value || '-'}</span>
                },
              ];

              const tabletCols: GridColDef[] = [
                { field: 'doctorName', headerName: 'Bác sĩ', width: 180 },
                {
                  field: 'finalAmountFormatted',
                  headerName: 'Thanh toán',
                  width: 140,
                  renderCell: (params) => <span className="font-semibold text-blue-600 tabular-nums">{params.value}</span>
                },
              ];

              const desktopCols: GridColDef[] = [
                { field: 'doctorName', headerName: 'Bác sĩ', width: 190 },
                {
                  field: 'totalFormatted',
                  headerName: 'Tổng',
                  width: 130,
                  renderCell: (params) => <span className="tabular-nums text-slate-600">{params.value}</span>
                },
                {
                  field: 'discountLabel',
                  headerName: 'Giảm',
                  width: 120,
                  renderCell: (params) => <span className="tabular-nums text-emerald-600 font-medium">{params.value}</span>
                },
                {
                  field: 'finalAmountFormatted',
                  headerName: 'Thanh toán',
                  width: 145,
                  renderCell: (params) => <span className="font-semibold text-slate-900 tabular-nums">{params.value}</span>
                },
                {
                  field: 'createdAtStr',
                  headerName: 'Ngày tạo',
                  width: 175,
                  renderCell: (params) => <span className="text-xs text-slate-500 tabular-nums">{params.value}</span>
                },
              ];

              const actionCol: GridColDef = {
                field: 'actions', headerName: 'Thao tác', width: 130, sortable: false, filterable: false, align: 'right', headerAlign: 'right',
                renderCell: (params) => {
                  const id = params.row.id as number;
                  const pres = prescriptions.find(p => p.id === id) || null;
                  return (
                    <div className="flex items-center justify-end gap-0.5">
                      <IconButton size="small" onClick={() => {
                        const copy = pres ? JSON.parse(JSON.stringify(pres)) : null;
                        setSelected(copy);
                        setViewOpen(true);
                      }} title="Xem chi tiết">
                        <VisibilityIcon fontSize="small" className="text-slate-400 hover:text-slate-700" />
                      </IconButton>
                      <IconButton size="small" onClick={() => {
                        const copy = pres ? JSON.parse(JSON.stringify(pres)) : null;
                        setSelected(copy);
                        setOriginalSelected(copy);
                        setEditOpen(true);
                      }} title="Chỉnh sửa">
                        <EditIcon fontSize="small" className="text-slate-400 hover:text-blue-600" />
                      </IconButton>
                      <IconButton size="small" onClick={() => {
                        const copy = pres ? JSON.parse(JSON.stringify(pres)) : null;
                        setSelected(copy);
                        setDeleteConfirmOpen(true);
                      }} title="Xóa">
                        <DeleteIcon fontSize="small" className="text-slate-400 hover:text-rose-600" />
                      </IconButton>
                    </div>
                  );
                }
              };

              let cols: GridColDef[] = [];
              if (isXs) cols = [...commonCols, { field: 'finalAmountFormatted', headerName: 'Thanh toán', width: 130 }, actionCol];
              else if (isSm) cols = [...commonCols, ...tabletCols, actionCol];
              else cols = [...commonCols, ...desktopCols, actionCol];

              return (
                <DataGrid<GridRow>
                  rows={rows}
                  getRowId={(r: GridRow) => r.id}
                  columns={cols}
                  initialState={{ pagination: { paginationModel: { pageSize: 10, page: 0 } } }}
                  pageSizeOptions={[5, 10, 25, 50]}
                  checkboxSelection
                  rowSelectionModel={selectionModel}
                  onRowSelectionModelChange={(newModel: GridRowSelectionModel) => setSelectionModel(newModel)}
                  disableRowSelectionOnClick
                  rowHeight={isXs ? 52 : 56}
                  loading={loading}
                  autoHeight
                  sx={{
                    width: '100%',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    fontFamily: 'inherit',
                    '& .MuiDataGrid-columnHeaders': {
                      backgroundColor: '#f8fafc',
                      color: '#475569',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #e2e8f0',
                    },
                    '& .MuiDataGrid-cell': {
                      borderBottom: '1px solid #f1f5f9',
                      display: 'flex',
                      alignItems: 'center',
                    },
                    '& .MuiDataGrid-row:hover': {
                      backgroundColor: '#f8fafc',
                    },
                    '& .MuiDataGrid-footerContainer': {
                      borderTop: '1px solid #e2e8f0',
                    },
                  }}
                />
              );
            })()}
          </Box>
        )}
      </div>

      {/* View dialog */}
      <Dialog open={viewOpen} onClose={() => setViewOpen(false)} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0' } }}>
        <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Chi tiết đơn thuốc</DialogTitle>
        <DialogContent dividers sx={{ borderColor: '#f1f5f9' }}>
          {selected ? (
            <Box className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-slate-100">
                <div>
                  <div className="text-base font-bold text-slate-900">Phòng khám / Nhà thuốc</div>
                  <div className="text-xs text-slate-500 mt-0.5">Địa chỉ: 123, Vạn Kiếp, Thành phố Hồ Chí Minh • SĐT: 0123456789</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-blue-600 tabular-nums">Hóa đơn #{selected.id}</div>
                  <div className="text-xs text-slate-500 tabular-nums">{selected.createdAt ? new Date(selected.createdAt).toLocaleString('vi-VN') : ''}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50/80 border border-slate-200/70 rounded-xl p-3.5">
                <div>
                  <div className="text-xs font-medium text-slate-400">Bệnh nhân</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">{selected.patient?.fullName || selected.patient?.username || selected.patientName || '-'}</div>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  <div className="text-xs text-slate-500">{selected.patient?.email || (selected as any).patientPhone || selected.patientEmail || ''}</div>
                </div>
                <div className="sm:text-right">
                  <div className="text-xs font-medium text-slate-400">Bác sĩ</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">{selected.doctor?.name || selected.doctorName || '-'}</div>
                </div>
              </div>

              <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#f8fafc' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, color: '#475569' }}>Sản phẩm / Thuốc</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 600, color: '#475569' }}>SL</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, color: '#475569' }}>Đơn giá</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, color: '#475569' }}>Thành tiền</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(selected.drugs || []).map(d => {
                      const unit = Number(d.drugPrice ?? 0);
                      const qty = d.quantity ?? 1;
                      const line = Number(d.lineTotal ?? unit * qty);
                      return (
                        <TableRow key={d.id}>
                          <TableCell>{d.drugName}{d.note ? ` — ${d.note}` : ''}</TableCell>
                          <TableCell align="center">{qty}</TableCell>
                          <TableCell align="right">{unit.toLocaleString('vi-VN')} đ</TableCell>
                          <TableCell align="right">{line.toLocaleString('vi-VN')} đ</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className="flex flex-col sm:flex-row justify-between gap-4 pt-1">
                <div className="text-sm text-slate-600">
                  <strong className="text-slate-800">Ghi chú:</strong> {selected.note || '-'}
                </div>
                <div className="w-full sm:w-64 bg-slate-50/80 border border-slate-200/70 rounded-xl p-3 space-y-1 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Tổng:</span>
                    <span className="tabular-nums font-medium">{(selected.totalAmount ?? 0).toLocaleString('vi-VN')} đ</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Giảm:</span>
                    <span className="tabular-nums text-emerald-600 font-medium">{selected.discountPercent != null ? `${selected.discountPercent}%` : ((selected.discountAmount ?? 0) > 0 ? `${(selected.discountAmount ?? 0).toLocaleString('vi-VN')} đ` : '-')}</span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                    <span>Thanh toán:</span>
                    <span className="tabular-nums text-blue-600">{(selected.finalAmount ?? 0).toLocaleString('vi-VN')} đ</span>
                  </div>
                </div>
              </div>
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
          <Button
            startIcon={<PrintIcon />}
            onClick={() => selected && printInvoice(selected)}
            disabled={exportingPdf}
            sx={{ textTransform: 'none', color: '#475569' }}
          >
            In
          </Button>
          <Button
            startIcon={<PictureAsPdfIcon />}
            disabled={exportingPdf}
            onClick={() => selected && exportInvoicePdf(selected)}
            variant="contained"
            sx={{ textTransform: 'none', borderRadius: 2, bgcolor: '#0f172a', '&:hover': { bgcolor: '#1e293b' } }}
          >
            {exportingPdf ? <CircularProgress size={18} color="inherit" /> : 'Xuất PDF'}
          </Button>
          <Button onClick={() => { setViewOpen(false); }} variant="outlined" sx={{ textTransform: 'none', borderRadius: 2 }}>Đóng</Button>
        </DialogActions>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0' } }}>
        <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Chỉnh sửa đơn thuốc</DialogTitle>
        <DialogContent dividers sx={{ borderColor: '#f1f5f9' }}>
          {selected ? (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {/* Display read-only patient/doctor info */}
              <Box sx={{ p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" sx={{ color: '#666' }}>Bệnh nhân</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {selected.patient?.fullName || selected.patient?.username || selected.patientName || '-'}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" sx={{ color: '#666' }}>Bác sĩ</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {selected.doctor?.name || selected.doctorName || '-'}
                    </Typography>
                  </Grid>
                </Grid>
              </Box>

              <div>
                <Typography variant="subtitle2">Danh sách thuốc</Typography>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Tên</TableCell>
                      <TableCell align="center">SL</TableCell>
                      <TableCell align="right">Đơn giá</TableCell>
                      <TableCell align="right">Thành tiền</TableCell>
                      <TableCell></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(selected.drugs || []).map(d => {
                      // Dùng drugPrice từ response API (snapshot giá)
                      const unit = Number(d.drugPrice ?? 0);
                      const qty = d.quantity ?? 1;
                      const line = unit * qty;
                      return (
                        <TableRow key={d.drugId}>
                          <TableCell>{d.drugName}</TableCell>
                          <TableCell align="center">
                            <TextField
                              size="small"
                              type="number"
                              inputProps={{ min: 0 }}
                              value={d.quantity ?? 1}
                              onChange={(e) => {
                                const v = e.target.value === '' ? 0 : Number(e.target.value);
                                const newDrugs = (selected.drugs || []).map(dd => dd === d ? { ...dd, quantity: v } : dd);
                                const updated = { ...selected, drugs: newDrugs } as Prescription;
                                // recalc totals
                                const subtotal = newDrugs.reduce((s, it) => {
                                const u = Number(it.drugPrice ?? 0);
                                  return s + (u * (it.quantity ?? 0));
                                }, 0);
                                const final = updated.discountPercent != null ? Math.round(subtotal * (1 - (updated.discountPercent ?? 0) / 100)) : subtotal - (updated.discountAmount ?? 0);
                                updated.totalAmount = subtotal;
                                updated.finalAmount = final;
                                setSelected(updated);
                              }}
                            />
                          </TableCell>
                          <TableCell align="right">{unit.toLocaleString('vi-VN')} đ</TableCell>
                          <TableCell align="right">{line.toLocaleString('vi-VN')} đ</TableCell>
                          <TableCell align="right">
                            <IconButton size="small" color="error" onClick={() => {
                              const newDrugs = (selected.drugs || []).filter(dd => dd !== d);
                              const updated = { ...selected, drugs: newDrugs } as Prescription;
                              const subtotal = newDrugs.reduce((s, it) => {
                                const u = Number(it.drugPrice ?? 0);
                                return s + (u * (it.quantity ?? 0));
                              }, 0);
                              const final = updated.discountPercent != null ? Math.round(subtotal * (1 - (updated.discountPercent ?? 0) / 100)) : subtotal - (updated.discountAmount ?? 0);
                              updated.totalAmount = subtotal;
                              updated.finalAmount = final;
                              setSelected(updated);
                            }}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Autocomplete to add drug from API */}
              <Stack direction="row" spacing={1} sx={{ mt: 1 }} alignItems="center">
                <Box sx={{ flex: 1 }}>
                  <Autocomplete
                    size="small"
                    options={drugsList}
                    getOptionLabel={(opt) => {
                      if (!opt || typeof opt === 'string') return '';
                      return `${opt.name || ''} (${opt.price?.toLocaleString('vi-VN') ?? '?'} đ)`;
                    }}
                    isOptionEqualToValue={(opt, val) => opt?.id === val?.id}
                    value={drugToAdd}
                    onChange={(_, v) => setDrugToAdd(v || null)}
                    renderInput={(params) => <TextField {...params} label="Chọn thuốc" placeholder="Tìm thuốc..." />}
                  />
                </Box>
                <Button 
                  startIcon={<AddIcon />} 
                  disabled={loadingDrugs}
                  onClick={() => {
                  if (!selected || !drugToAdd || !drugToAdd.name) return;
                  const drugPrice = Number(drugToAdd.price ?? 0);
                  if (drugPrice <= 0) {
                    toast.error('Thuốc này chưa có giá trong hệ thống');
                    return;
                  }
                  // check if drug already exists (by name)
                  const exists = (selected.drugs || []).find(d => d.drugName?.toLowerCase() === drugToAdd.name.toLowerCase());
                  let newDrugs;
                  if (exists) {
                    newDrugs = (selected.drugs || []).map(d => 
                      d.drugName?.toLowerCase() === drugToAdd.name.toLowerCase() 
                        ? { ...d, quantity: (d.quantity ?? 0) + 1, lineTotal: ((d.quantity ?? 0) + 1) * drugPrice } 
                        : d
                    );
                  } else {
                    newDrugs = [...(selected.drugs || []), { 
                      drugId: drugToAdd.id, 
                      drugName: drugToAdd.name, 
                      quantity: 1, 
                      drugPrice: drugPrice, 
                      lineTotal: drugPrice,
                      priceUnit: drugToAdd.priceUnit || '',
                      note: ''
                    }];
                  }
                  const updated = { ...selected, drugs: newDrugs } as Prescription;
                  // recalc totals
                  const subtotal = newDrugs.reduce((s, it) => {
                    const u = Number(it.drugPrice ?? 0);
                    return s + (u * (it.quantity ?? 0));
                  }, 0);
                  const final = updated.discountPercent != null ? Math.round(subtotal * (1 - (updated.discountPercent ?? 0) / 100)) : subtotal - (updated.discountAmount ?? 0);
                  updated.totalAmount = subtotal;
                  updated.finalAmount = final;
                  setSelected(updated);
                  setDrugToAdd(null);
                }}>Thêm</Button>
              </Stack>

              <TextField label="Ghi chú" multiline minRows={2} value={selected.note ?? ''} onChange={(e) => setSelected({ ...selected, note: e.target.value })} />

            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setEditOpen(false); setOriginalSelected(null); }}>Hủy</Button>
          <Button 
            variant="contained" 
            disabled={!hasChanges || editLoading}
            onClick={async () => {
            if (!selected) return;
            setEditLoading(true);
            try {
              // Use originalSelected as the base to ensure we never lose patient/doctor info
              const original = originalSelected || prescriptions.find(p => p.id === selected.id) || {} as Prescription;
              
              // Explicit merge: keep all original fields, then override only with selected fields
              const payload: Partial<Prescription> = {
                id: selected.id,
                // Preserve patient info - use selected if it has changed, otherwise use original
                patient: selected.patient && Object.keys(selected.patient).length > 0 ? selected.patient : original.patient,
                patientName: selected.patientName || original.patientName,
                // Preserve doctor info - use selected if it has changed, otherwise use original
                doctor: selected.doctor && Object.keys(selected.doctor).length > 0 ? selected.doctor : original.doctor,
                doctorName: selected.doctorName || original.doctorName,
                // Allow editing these fields
                drugs: selected.drugs,
                totalAmount: selected.totalAmount,
                discountAmount: selected.discountAmount,
                discountPercent: selected.discountPercent,
                discountCode: selected.discountCode,
                finalAmount: selected.finalAmount,
                note: selected.note,
                appointmentId: selected.appointmentId || original.appointmentId,
              };
              
              console.debug('Updating prescription payload', { id: selected.id, payload });
              const res = await PrescriptionAPI.update(selected.id, payload);
              console.debug('Prescription update response', res);
              if (res && res.success) {
                toast.success('Cập nhật thành công');
                setEditOpen(false);
                setOriginalSelected(null);
                void loadData();
              } else {
                toast.error(res?.message || 'Cập nhật thất bại');
              }
            } catch (err) {
              console.error(err);
              toast.error('Lỗi khi cập nhật');
            } finally {
              setEditLoading(false);
            }
          }}>
            {editLoading ? <CircularProgress size={18} sx={{ mr: 1 }} /> : null}
            Lưu
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)} PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0', minWidth: 320 } }}>
        <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Xác nhận xóa</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: '#475569' }}>Bạn có chắc muốn xóa đơn thuốc này không?</Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
          <Button onClick={() => setDeleteConfirmOpen(false)} sx={{ textTransform: 'none', color: '#475569' }}>Hủy</Button>
          <Button color="error" variant="contained" disabled={deleteLoading} sx={{ textTransform: 'none', borderRadius: 2 }} onClick={async () => {
            if (!selected) return;
            setDeleteLoading(true);
            try {
              const res = await PrescriptionAPI.delete(selected.id);
              if (res && res.success) {
                toast.success('Đã xóa');
                setDeleteConfirmOpen(false);
                void loadData();
              } else {
                toast.error(res?.message || 'Xóa thất bại');
              }
            } catch {
              toast.error('Lỗi khi xóa');
            } finally {
              setDeleteLoading(false);
            }
          }}>Xóa</Button>
        </DialogActions>
      </Dialog>

      {/* Bulk delete confirm */}
      <Dialog open={bulkDeleteConfirmOpen} onClose={() => setBulkDeleteConfirmOpen(false)} PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0', minWidth: 320 } }}>
        <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Xác nhận xóa hàng loạt</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: '#475569' }}>
            Bạn có chắc muốn xóa <strong>{selectionModel.length}</strong> đơn thuốc đã chọn? Hành động này không thể hoàn tác.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
          <Button onClick={() => setBulkDeleteConfirmOpen(false)} sx={{ textTransform: 'none', color: '#475569' }}>Hủy</Button>
          <Button color="error" variant="contained" disabled={loading} sx={{ textTransform: 'none', borderRadius: 2 }} onClick={confirmBulkDelete}>Xóa</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

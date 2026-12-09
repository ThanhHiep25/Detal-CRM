import { useEffect, useRef, useState } from 'react';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import {
  Box,
  TextField,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Avatar,
  CircularProgress,
  IconButton,
  Popover,
  List,
  ListItemButton,
  ListItemText,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import ListIcon from '@mui/icons-material/List';
import { FileText, Plus, Printer, Download, Save } from 'lucide-react';
import { AppointmentAPI, type AppointmentItem } from '../../services/appointments';
import { DrugAPI, type DrugItem } from '../../services/drugs';
import PrescriptionSampleAPI, { type PrescriptionSample } from '../../services/prescriptionSample';
import PrescriptionAPI, { type Prescription, type PrescriptionDrug } from '../../services/prescription';
import { toast } from 'react-toastify';
// Use local html2pdf bundle (installed via package.json)
import html2pdf from 'html2pdf.js';
import DiscountsAPI, { type Discount } from '../../services/discounts';

export default function PrescriptionPage() {
  const theme = useTheme();
  useMediaQuery(theme.breakpoints.down('sm'));

  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [drugs, setDrugs] = useState<DrugItem[]>([]);

  const [selectedAppointmentId, setSelectedAppointmentId] = useState<number | ''>(() => {
    try {
      const v = localStorage.getItem('prescriptionAppointmentId');
      return v ? Number(v) : '';
    } catch {
      return '';
    }
  });
  const [prescription, setPrescription] = useState<Partial<Prescription>>({
    id: 0,
    appointmentId: 0,
    patientId: 0,
    patientName: '',
    patientEmail: '',
    doctorId: 0,
    doctorUserId: 0,
    doctorName: '',
    doctorEmail: '',
    content: '',
    note: '',
    drugs: []
  });

  const printRef = useRef<HTMLDivElement | null>(null);
  const [addQty, setAddQty] = useState<number>(1);

  const [selectedDrugId, setSelectedDrugId] = useState<number | ''>('');
  const [prices, setPrices] = useState<Record<number, number>>({});
  const [samples, setSamples] = useState<PrescriptionSample[]>([]);
  const [selectedSampleId, setSelectedSampleId] = useState<number | ''>('');
  const [availableDiscounts, setAvailableDiscounts] = useState<Discount[]>([]);
  const [discountsLoading, setDiscountsLoading] = useState(false);
  const [discountAnchorEl, setDiscountAnchorEl] = useState<HTMLElement | null>(null);

  // const selectedDrug = typeof selectedDrugId === 'number' ? drugs.find(d => d.id === selectedDrugId) : undefined;
  useEffect(() => {
    (async () => {
      const ap = await AppointmentAPI.getAll();
      if (ap && ap.success) setAppointments(ap.data || []);
      const drog = await DrugAPI.getDrugs();
      if (drog && drog.success) setDrugs(drog.data || []);
      // load prescription samples for optional apply
      try {
        const sres = await PrescriptionSampleAPI.getSamples();
        if (sres && sres.success) {
          // only keep ACTIVE samples for applying
          setSamples(((sres.data || []) as PrescriptionSample[]).filter((ss: PrescriptionSample) => String(ss.status || '').toUpperCase() === 'ACTIVE'));
        }
      } catch (err) {
        console.warn('Failed to load prescription samples', err);
      }
    })();
  }, []);

  // when drugs load, prefill prices map from drug catalog (if available)
  useEffect(() => {
    if (!drugs || drugs.length === 0) return;
    const map: Record<number, number> = {};
    drugs.forEach(d => {
      if (typeof d.price === 'number' && !Number.isNaN(d.price)) map[d.id] = d.price;
    });
    if (Object.keys(map).length > 0) setPrices(map);
  }, [drugs]);

  useEffect(() => {
    if (!selectedAppointmentId) return;
    const ap = appointments.find(a => a.id === selectedAppointmentId);
    if (ap) {
      setPrescription(p => ({ ...p, appointmentId: ap.id, patientId: ap.customerId || 0, patientName: ap.customerName || ap.customerUsername || '', patientEmail: ap.customerEmail || '', doctorId: ap.dentistId || 0, doctorName: ap.dentistName || '' }));
    }
  }, [selectedAppointmentId, appointments]);

  // Listen for in-app navigation so clicking "Điều trị" anywhere updates the selected appointment
  useEffect(() => {
    const handler = (e: Event) => {
      try {
        const detail = (e as CustomEvent).detail || {};
        if (detail && detail.page === 'prescription') {
          const aid = detail.appointmentId;
          if (aid != null) {
            setSelectedAppointmentId(Number(aid));
          }
        }
      } catch (err) {
        console.warn('app:navigate handler error', err);
      }
    };
    window.addEventListener('app:navigate', handler as EventListener);
    return () => window.removeEventListener('app:navigate', handler as EventListener);
  }, []);

  // compute totals derived from current prescription
  // Ưu tiên lấy từ response (drugPrice, lineTotal), fallback sang prices map nếu đang tạo mới
  const computeTotals = () => {
    const list = (prescription.drugs || []) as PrescriptionDrug[];
    const total = list.reduce((s, it) => {
      // Ưu tiên lineTotal từ response, fallback sang drugPrice * quantity, cuối cùng là prices map
      if (it.lineTotal != null && it.lineTotal > 0) {
        return s + it.lineTotal;
      }
      const unitPrice = it.drugPrice ?? prices[it.drugId || 0] ?? 0;
      return s + (unitPrice * (it.quantity || 0));
    }, 0);
    const discountPercent = prescription.discountPercent ?? 0;
    // Prefer an explicit discountAmount (when present and >0). Otherwise compute from percent.
    const discountAmount = (prescription.discountAmount != null && prescription.discountAmount > 0)
      ? prescription.discountAmount
      : Math.round(total * (discountPercent / 100));
    const finalAmount = Math.max(0, total - (discountAmount || 0));
    return { total, discountAmount, discountPercent, finalAmount };
  };

  // simple mock discount lookup (replace with real API if available)
  // const mockDiscounts: Record<string, { id: number; percent?: number; amount?: number }> = {
  //   'GIAM10': { id: 1, percent: 10 },
  //   'GIAM20': { id: 2, percent: 20 },
  //   'OFF50K': { id: 3, amount: 50000 }
  // };

  // const applyDiscountCode = (code: string) => {
  //   if (!code) return;
  //   const key = code.trim().toUpperCase();
  //   const found = mockDiscounts[key];
  //   if (!found) {
  //     toast.error('Mã giảm giá không hợp lệ');
  //     setPrescription(p => ({ ...p, discountCode: key, discountPercent: undefined, discountAmount: undefined, discountId: 0 }));
  //     return;
  //   }
  //   setPrescription(p => ({ ...p, discountCode: key, discountPercent: found.percent ?? undefined, discountAmount: found.amount ?? undefined, discountId: found.id }));
  //   toast.success('Áp dụng mã giảm giá: ' + key);
  // };

  const addDrugToPrescription = (drugId: number, quantity = 1) => {
    const d = drugs.find(x => x.id === drugId);
    if (!d) return;
    // if drug has price and we haven't set it yet, prefill prices map
    if (typeof d.price === 'number' && (prices[drugId] == null || prices[drugId] === 0)) {
      setPrices(prev => ({ ...prev, [drugId]: d.price || 0 }));
    }
    setPrescription(p => {
      const list = (p.drugs || []) as PrescriptionDrug[];
      const exist = list.find(x => x.drugId === drugId);
      if (exist) {
        exist.quantity = (exist.quantity || 0) + quantity;
        return { ...p, drugs: [...list] };
      }
      const entry: PrescriptionDrug = { drugId, drugName: d.name, quantity, note: '' };
      return { ...p, drugs: [...list, entry] };
    });
  };

  const updateDrugEntry = (idx: number, patch: Partial<PrescriptionDrug>) => {
    setPrescription(p => {
      const list = (p.drugs || []) as PrescriptionDrug[];
      const copy = [...list];
      copy[idx] = { ...copy[idx], ...(patch as PrescriptionDrug) };
      return { ...p, drugs: copy };
    });
  };

  const removeDrug = (idx: number) => {
    setPrescription(p => {
      const list = (p.drugs || []) as PrescriptionDrug[];
      const copy = [...list];
      copy.splice(idx, 1);
      return { ...p, drugs: copy };
    });
    toast.success('Đã xóa thuốc');
  };

  // Build printable HTML body for a prescription
  const escapeHtml = (s: unknown) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const buildPrintBody = (pres: Partial<Prescription>) => {
    const ap = appointments.find(a => a.id === (pres.appointmentId ?? pres.appointment?.id));
    const _apMisc = (ap as unknown) as { customerPhone?: string; customerEmail?: string } | undefined;
    // Lấy thông tin patient từ nested object hoặc flat fields
    const patientName = pres.patient?.fullName || pres.patient?.username || pres.patientName || '';
    const patientContact = _apMisc?.customerPhone || pres.patient?.email || pres.patientEmail || _apMisc?.customerEmail || '';
    // Lấy thông tin doctor từ nested object hoặc flat fields
    const doctorName = pres.doctor?.name || pres.doctorName || '';
    
    const rowsHtml = (pres.drugs || []).map(pd => {
      const name = escapeHtml(pd.drugName || drugs.find(d => d.id === pd.drugId)?.name || pd.drugId || '');
      const qty = pd.quantity || 0;
      // Ưu tiên lấy drugPrice từ response, fallback sang prices map
      const unitPrice = pd.drugPrice ?? prices[pd.drugId || 0] ?? 0;
      // Ưu tiên lấy lineTotal từ response, fallback sang tính toán
      const lineTotal = pd.lineTotal ?? (unitPrice * qty);
      const unit = pd.priceUnit ? ` (${pd.priceUnit})` : '';
      return `
            <tr>
              <td style="padding:8px;border-bottom:1px solid #f0f0f0">${name}${unit}</td>
              <td style="text-align:center;padding:8px;border-bottom:1px solid #f0f0f0">${qty}</td>
              <td style="text-align:right;padding:8px;border-bottom:1px solid #f0f0f0">${new Intl.NumberFormat('vi-VN').format(unitPrice)} đ</td>
              <td style="text-align:right;padding:8px;border-bottom:1px solid #f0f0f0">${new Intl.NumberFormat('vi-VN').format(lineTotal)} đ</td>
            </tr>`;
    }).join('\n');

    // Ưu tiên lấy totalAmount, finalAmount từ response nếu có
    const totals = computeTotals();
    const subtotal = pres.totalAmount ?? totals.total ?? 0;
    const total = pres.finalAmount ?? totals.finalAmount ?? 0;
    const discountAmount = pres.discountAmount ?? totals.discountAmount ?? 0;
    const discountPercent = pres.discountPercent ?? totals.discountPercent ?? 0;
    const discountLabel = (pres.discountAmount != null && pres.discountAmount > 0)
      ? `${Number(pres.discountAmount).toLocaleString('vi-VN')} đ`
      : `${discountPercent}% (${discountAmount.toLocaleString('vi-VN')} đ)`;

    const body = `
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
            <div style="font-size:12px;color:#444">Ngày: ${pres.createdAt ? new Date(pres.createdAt).toLocaleString() : ''}</div>
          </div>
        </div>
        <hr style="border:none;border-bottom:1px solid #ddd;margin:8px 0"/>

        <div style="display:flex;justify-content:space-between;margin-bottom:12px">
          <div>
            <div style="font-size:13px;font-weight:600">Bệnh nhân</div>
            <div style="font-size:13px">${escapeHtml(patientName)}</div>
            <div style="font-size:12px;color:#555">${escapeHtml(patientContact)}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:13px;font-weight:600">Bác sĩ</div>
            <div style="font-size:13px">${escapeHtml(doctorName)}</div>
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
            <div style="display:flex;justify-content:space-between;padding:6px 0"><div>Giảm</div><div>${discountLabel}</div></div>
            <div style="display:flex;justify-content:space-between;padding:6px 0;font-weight:700;font-size:1.05em"><div>Thanh toán</div><div>${(total).toLocaleString('vi-VN')} đ</div></div>
          </div>
        </div>

        <div style="margin-top:12px"><strong>Ghi chú:</strong> ${escapeHtml(pres.note || '-')}</div>

        <div style="margin-top:28px; display:flex; justify-content:space-between; align-items:flex-end;">
          <div style="width:48%; text-align:left">
            <div style="font-size:13px;color:#444">Bệnh nhân:</div>
            <div style="font-style:italic;color:#666;margin-bottom:6px">(Chữ ký xác nhận)</div>
            <div style="height:60px"></div>
            <div style="border-top:1px solid #000; display:inline-block; padding-top:6px">${escapeHtml(patientName || '')}</div>
          </div>
          <div style="width:48%; text-align:right">
            <div style="font-size:13px;color:#444">Bác sĩ kê đơn / điều trị</div>
            <div style="font-style:italic;color:#666;margin-bottom:6px">(Chữ ký xác nhận)</div>
            <div style="height:60px"></div>
            <div style="border-top:1px solid #000; display:inline-block; padding-top:6px">${escapeHtml(doctorName || '')}</div>
          </div>
        </div>
      </div>`;

    return body;
  };

  const handleSave = async () => {
    // basic validation
    if (!selectedAppointmentId) {
      toast.error('Vui lòng chọn lịch hẹn trước khi lưu');
      return;
    }
    if (!prescription.drugs || (prescription.drugs || []).length === 0) {
      toast.error('Đơn thuốc phải có ít nhất 1 thuốc');
      return;
    }
    try {
      // compute totals and attach to payload
      const totals = computeTotals();

      // Build a minimal payload for creation: only include fields that were just added/required
      const createPayload: Partial<Prescription> = {
        appointmentId: Number(selectedAppointmentId),
        patientId: prescription.patientId || 0,
        patientName: prescription.patientName || '',
        doctorId: prescription.doctorId || 0,
        doctorName: prescription.doctorName || '',
        content: prescription.content || '',
        note: prescription.note || '',
        drugs: prescription.drugs || [],
        totalAmount: totals.total,
        discountAmount: totals.discountAmount,
        discountPercent: totals.discountPercent,
        // include selected discount identifiers so server records which discount was applied
        discountId: prescription.discountId ?? undefined,
        discountCode: prescription.discountCode ?? undefined,
        finalAmount: totals.finalAmount,
      };
      // Always create a new prescription when saving from this form.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await PrescriptionAPI.create(createPayload as any);
      if (res && res.success) {
        setPrescription(res.data || createPayload);
        toast.success('Tạo đơn thuốc thành công');
        setSelectedAppointmentId(res.data?.appointmentId || '');
        localStorage.removeItem('prescriptionAppointmentId');
      } else {
        toast.error(res?.message || 'Tạo thất bại');
      }
    } catch (e) {
      toast.error((e as Error).message || 'Lỗi mạng');
    }
  };

  // const handleDelete = async () => {
  //   if (!prescription || !prescription.id) return;
  //   try {
  //     const res = await PrescriptionAPI.delete(prescription.id);
  //     if (res && res.success) {
  //       toast.success('Xóa đơn thuốc thành công');
  //       setPrescription({ id: 0, appointmentId: 0, patientId: 0, patientName: '', doctorId: 0, doctorName: '', drugs: [] });
  //     } else {
  //       toast.error(res.message || 'Xóa thất bại');
  //     }
  //   } catch (e) {
  //     toast.error((e as Error).message || 'Lỗi mạng');
  //   }
  // };
  // Wrap printable content in a full HTML document (similar to PrescriptionList approach)
  const buildWrappedHtml = (content: string) => `<!doctype html><html><head><meta charset="utf-8"><title>Hóa đơn</title><base href="${window.location.origin}"><style>@page{size: A4; margin:12mm;} body{margin:0;padding:12px;background:#fff;color:#111;font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial;}</style></head><body>${content}</body></html>`;

  const buildWrappedInvoiceHtml = (pres: Partial<Prescription>) => buildWrappedHtml(buildPrintBody(pres));

  const printPrescription = () => {
    try {
      const html = buildWrappedInvoiceHtml(prescription);
      const w = window.open('', '_blank');
      if (!w) return; // popup blocked or failed
      // Use simple write/close/print flow that works well in most browsers (used in PrescriptionList)
      w.document.open();
      w.document.write(html);
      w.document.close();
      w.focus();
      // give browser a short moment to render, then call print
      setTimeout(() => { try { w.print(); } catch (e) { console.warn('print failed', e); } }, 500);
    } catch (err) {
      console.warn('printPrescription error', err);
    }
  };

  // Export the prescription area to PDF using html2pdf bundle (loads from CDN when needed)
  const [exportingPdf, setExportingPdf] = useState(false);
  async function exportPrescriptionPdf() {
    const el = printRef.current;
    if (!el) { toast.error('Không có nội dung để xuất'); return; }
    setExportingPdf(true);
    try {
      // Use local html2pdf import; set tighter margins and slightly larger scale
      const filename = `don-thuoc-${(new Date()).toISOString().slice(0,10)}.pdf`;
      // Build temporary container with printable body
      const body = buildPrintBody(prescription);
      const container = document.createElement('div');
      container.style.maxWidth = '800px';
      container.style.margin = '0 auto';
      container.innerHTML = body;
      document.body.appendChild(container);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (html2pdf as any)().set({
        margin: [6, 6, 6, 6],
        filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2.2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      }).from(container).save();
      document.body.removeChild(container);

      toast.success('Đã xuất PDF');
    } catch (err) {
      console.error('exportPrescriptionPdf error', err);
      const msg = err instanceof Error ? err.message : String(err);
      toast.error('Xuất PDF thất bại: ' + msg);
      // fallback: open print dialog so user can Save as PDF
      try {
        toast.info('Thử mở hộp thoại in làm phương án dự phòng');
        printPrescription();
      } catch (e) {
        console.error('Fallback print failed', e);
      }
    } finally {
      setExportingPdf(false);
    }
  }

  // Discounts popover: load available discounts and allow choosing one as a ticket
  const loadAvailableDiscounts = async () => {
    setDiscountsLoading(true);
    try {
      const res = await DiscountsAPI.getAll();
      if (res && res.success) setAvailableDiscounts(res.data || []);
      else setAvailableDiscounts([]);
    } catch (err) {
      console.warn('loadAvailableDiscounts error', err);
      setAvailableDiscounts([]);
    } finally {
      setDiscountsLoading(false);
    }
  };

  const openDiscountList = async (ev: React.MouseEvent<HTMLElement>) => {
    setDiscountAnchorEl(ev.currentTarget);
    // load once
    if (availableDiscounts.length === 0) await loadAvailableDiscounts();
  };

  const closeDiscountList = () => setDiscountAnchorEl(null);

  const selectDiscount = (d: Discount) => {
    // Set only the relevant discount field: percent OR amount. Leave the other undefined
    setPrescription(p => ({
      ...p,
      discountCode: d.code || d.name || '',
      discountPercent: d.percent ?? undefined,
      discountAmount: d.amount ?? undefined,
      discountId: d.id
    }));
    toast.success('Áp dụng mã: ' + (d.code || d.name || ''));
    closeDiscountList();
  };

  return (
    <div className="w-full space-y-5">

      {/* Header Section */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Khởi tạo đơn thuốc</h1>
            <p className="text-slate-500 text-sm mt-0.5">Chọn lịch hẹn, kê đơn thuốc, áp dụng mã giảm giá và xuất bản in PDF</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={printPrescription}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-sm font-medium transition"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            In đơn
          </button>
          <button
            type="button"
            onClick={exportPrescriptionPdf}
            disabled={exportingPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-sm font-medium shadow-sm transition"
          >
            {exportingPdf ? <CircularProgress size={16} color="inherit" /> : <Download className="w-4 h-4" />}
            {exportingPdf ? 'Đang xuất...' : 'Xuất PDF'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Form */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <div>
            <FormControl fullWidth size="small">
              <InputLabel id="appt-select-label">Chọn lịch hẹn</InputLabel>
              <Select labelId="appt-select-label" value={selectedAppointmentId} label="Chọn lịch hẹn" onChange={(e) => setSelectedAppointmentId(Number(e.target.value))}>
                <MenuItem value="">-- Chọn lịch hẹn --</MenuItem>
                {appointments.map(a => (
                  a.status === 'COMPLETED' || a.status === 'CANCELLED' ? null :
                    <MenuItem key={a.id} value={a.id} sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
                      <Avatar sx={{ width: 24, height: 24, mr: 1, fontSize: 12, bgcolor: '#eff6ff', color: '#2563eb' }}>{(a.customerName || a.customerUsername || 'K').charAt(0).toUpperCase()}</Avatar>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{a.customerName || a.customerUsername || a.customerEmail || 'Khách'}</Typography>
                        <Typography variant="caption" color="textSecondary">{a.serviceName || ''} | {new Date(a.scheduledTime || 0).toLocaleString('vi-VN')}</Typography>
                      </Box>
                    </MenuItem>
                ))}
              </Select>
            </FormControl>

            {selectedAppointmentId ? (
              <div className="mt-3 p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-2">
                {(() => {
                  const ap = appointments.find(x => x.id === selectedAppointmentId);
                  if (!ap) return null;
                  return (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Khách hàng</span>
                        {ap.branchName && <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">{ap.branchName}</span>}
                      </div>
                      <div className="text-sm font-semibold text-slate-900">{ap.customerName}</div>
                      {ap.customerEmail && <div className="text-xs text-slate-500">{ap.customerEmail}</div>}
                      <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-xs text-slate-600">
                        <span className="font-medium text-blue-700">{ap.serviceName || 'Khám tổng quát'}</span>
                        <span className="tabular-nums text-slate-500">{new Date(ap.scheduledTime || 0).toLocaleString('vi-VN')}</span>
                      </div>
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="mt-2 text-xs text-slate-400">Vui lòng chọn lịch hẹn để tự động điền thông tin bệnh nhân & bác sĩ</div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tình trạng chẩn đoán</label>
            <textarea
              rows={3}
              placeholder="Nhập tình trạng chẩn đoán..."
              value={prescription.content || ''}
              onChange={(e) => setPrescription({ ...prescription, content: e.target.value })}
              className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
            />
          </div>

          {/* Add Drug & Sample */}
          <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
            <div className="text-xs font-semibold text-slate-700">Thêm thuốc vào đơn</div>
            <div className="flex gap-2 items-center">
              <FormControl size="small" sx={{ flex: 1, bgcolor: 'white', borderRadius: 2 }}>
                <InputLabel id="drug-select-label">Chọn thuốc</InputLabel>
                <Select labelId="drug-select-label" label="Chọn thuốc" value={selectedDrugId} onChange={(e) => setSelectedDrugId(Number(e.target.value) || '')}>
                  <MenuItem value="">-- Chọn --</MenuItem>
                  {drugs.map(d => (
                    <MenuItem key={d.id} value={d.id}>
                      {d.name}{typeof d.price === 'number' ? ` — ${new Intl.NumberFormat('vi-VN').format(d.price)} ${d.priceUnit || 'đ'}` : ''}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <input
                type="number"
                min={1}
                value={addQty}
                onChange={(e) => setAddQty(Math.max(1, Number(e.target.value || 1)))}
                className="w-16 border border-slate-200 bg-white rounded-xl px-2 py-2 text-sm text-center tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />

              <button
                type="button"
                onClick={() => {
                  if (!selectedDrugId) {
                    toast.error('Vui lòng chọn thuốc để thêm');
                    return;
                  }
                  addDrugToPrescription(Number(selectedDrugId), addQty);
                  setSelectedDrugId('');
                }}
                className="inline-flex items-center gap-1 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-medium transition"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm
              </button>
            </div>

            <div className="flex gap-2 items-center pt-1">
              <FormControl size="small" sx={{ flex: 1, bgcolor: 'white', borderRadius: 2 }}>
                <InputLabel id="sample-select-label">Áp dụng mẫu (tuỳ chọn)</InputLabel>
                <Select labelId="sample-select-label" label="Áp dụng mẫu (tuỳ chọn)" value={selectedSampleId} onChange={(e) => setSelectedSampleId(Number(e.target.value) || '')}>
                  <MenuItem value="">-- Không áp dụng --</MenuItem>
                  {samples.map(s => (
                    <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <button
                type="button"
                onClick={async () => {
                  if (!selectedSampleId) { toast.info('Chọn mẫu để áp dụng'); return; }
                  try {
                    const res = await PrescriptionSampleAPI.getSample(Number(selectedSampleId));
                    if (!res || !res.success || !res.data) { toast.error('Không thể tải mẫu'); return; }
                    const s = res.data as PrescriptionSample & { lines?: Array<{ drugId?: number; quantity?: number }> };
                    const lines = (s.lines && s.lines.length > 0) ? s.lines : (s.drugIds || []).map((id: number) => ({ drugId: id, quantity: 1 }));
                    let added = 0;
                    for (const ln of lines) {
                      const id = ln.drugId as number;
                      const qty = ln.quantity ?? 1;
                      if (!id) continue;
                      addDrugToPrescription(id, qty);
                      added += 1;
                    }
                    if (added > 0) toast.success(`Đã áp dụng mẫu (${added} thuốc)`);
                    else toast.info('Mẫu không có thuốc để áp dụng');
                  } catch (err) {
                    console.error('apply sample failed', err);
                    toast.error('Áp dụng mẫu thất bại');
                  }
                }}
                className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-medium transition whitespace-nowrap"
              >
                Áp dụng mẫu
              </button>
            </div>
          </div>

          {/* Drugs in prescription */}
          <div className="border border-slate-200/80 rounded-xl overflow-hidden">
            <div className="px-3.5 py-2.5 bg-slate-50/90 border-b border-slate-200/80 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Thuốc trong đơn</span>
              <span className="text-xs text-slate-500 tabular-nums">{(prescription.drugs || []).length} loại</span>
            </div>
            <div className="overflow-x-auto max-h-[260px]">
              <table className="min-w-full text-xs">
                <thead className="bg-slate-50/60 text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="py-2 px-3 text-left font-semibold">Thuốc</th>
                    <th className="py-2 px-2 text-center font-semibold w-16">SL</th>
                    <th className="py-2 px-2 text-right font-semibold">Thành tiền</th>
                    <th className="py-2 px-2 text-left font-semibold">Ghi chú</th>
                    <th className="py-2 px-2 text-center w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(prescription.drugs || []).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">Chưa có thuốc nào trong đơn</td>
                    </tr>
                  ) : (
                    (prescription.drugs || []).map((pd, idx) => {
                      const unitPrice = pd.drugPrice ?? prices[pd.drugId || 0] ?? 0;
                      const lineTotal = pd.lineTotal ?? (unitPrice * (pd.quantity || 0));
                      return (
                        <tr key={idx} className="hover:bg-slate-50/60">
                          <td className="py-2 px-3 font-medium text-slate-800">{pd.drugName || drugs.find(d => d.id === pd.drugId)?.name || pd.drugId}</td>
                          <td className="py-2 px-2 text-center">
                            <input
                              type="number"
                              min={1}
                              value={pd.quantity ?? 1}
                              onChange={(e) => updateDrugEntry(idx, { quantity: Math.max(1, Number(e.target.value || 1)) })}
                              className="w-12 border border-slate-200 rounded-lg px-1.5 py-1 text-center tabular-nums"
                            />
                          </td>
                          <td className="py-2 px-2 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                            {new Intl.NumberFormat('vi-VN').format(lineTotal)} đ
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              placeholder="Liều dùng..."
                              value={pd.note || ''}
                              onChange={(e) => updateDrugEntry(idx, { note: e.target.value })}
                              className="w-full min-w-[80px] border border-slate-200 rounded-lg px-2 py-1 text-xs"
                            />
                          </td>
                          <td className="py-2 px-2 text-center">
                            <IconButton size="small" onClick={() => removeDrug(idx)} title="Xóa thuốc">
                              <DeleteIcon fontSize="small" className="text-slate-400 hover:text-rose-600" />
                            </IconButton>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals & discounts */}
          {(() => {
            const totals = computeTotals();
            return (
              <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-2.5">
                <div className="flex gap-1.5 items-center">
                  <TextField size="small" label="Mã giảm giá" value={prescription.discountCode ?? ''} onChange={(e) => setPrescription({ ...prescription, discountCode: e.target.value })} sx={{ flex: 1, bgcolor: 'white' }} />
                  <IconButton size="small" onClick={openDiscountList} title="Chọn mã giảm giá" sx={{ border: '1px solid #e2e8f0', borderRadius: 2, bgcolor: 'white' }}>
                    <ListIcon fontSize="small" />
                  </IconButton>
                  <Popover open={Boolean(discountAnchorEl)} anchorEl={discountAnchorEl} onClose={closeDiscountList} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}>
                    <Box sx={{ width: 320, maxHeight: 320, overflow: 'auto' }}>
                      {discountsLoading ? (
                        <Box sx={{ p: 2, display: 'flex', justifyContent: 'center' }}><CircularProgress size={20} /></Box>
                      ) : (
                        <List>
                          {(availableDiscounts && availableDiscounts.length > 0) ? availableDiscounts.map(d => (
                            <ListItemButton key={d.id} onClick={() => selectDiscount(d)}>
                              <ListItemText primary={`${d.code || d.name} ${d.percent ? `- ${d.percent}%` : d.amount ? `- ${new Intl.NumberFormat('vi-VN').format(d.amount)} đ` : ''}`} secondary={d.expiresAt ? `HSD: ${new Date(d.expiresAt).toLocaleDateString('vi-VN')}` : ''} />
                            </ListItemButton>
                          )) : (
                            <ListItemButton disabled>
                              <ListItemText primary="Không có mã giảm giá" />
                            </ListItemButton>
                          )}
                        </List>
                      )}
                    </Box>
                  </Popover>
                </div>

                <div className="pt-2 border-t border-slate-200/70 space-y-1 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Tổng tiền thuốc:</span>
                    <span className="font-medium text-slate-900 tabular-nums">{totals.total.toLocaleString('vi-VN')} đ</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold text-slate-900 pt-1">
                    <span>Thanh toán dự kiến:</span>
                    <span className="text-blue-600 tabular-nums">{totals.finalAmount.toLocaleString('vi-VN')} đ</span>
                  </div>
                </div>
              </div>
            );
          })()}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Ghi chú đơn thuốc</label>
            <textarea
              rows={2}
              placeholder="Lời dặn bác sĩ, tái khám..."
              value={prescription.note || ''}
              onChange={(e) => setPrescription({ ...prescription, note: e.target.value })}
              className="w-full border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
            />
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-medium shadow-sm transition"
          >
            <Save className="w-4 h-4" />
            Lưu đơn thuốc
          </button>
        </div>

        {/* Right: Live Printable Preview */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
          <Box ref={printRef} className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <img src="/tooth.png" alt="logo" className="w-10 h-10 object-contain" />
                <div>
                  <p className="text-xl font-bold text-slate-900">Nha Khoa Hoàng Bình</p>
                  <p className="text-xs text-slate-500">123 Vạn Kiếp, TP. Hồ Chí Minh • SĐT: 0123456789</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">Đơn thuốc</div>
                <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                  Ngày kê: {prescription.createdAt ? new Date(prescription.createdAt).toLocaleString('vi-VN') : new Date().toLocaleString('vi-VN')}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/70 border border-slate-200/70 rounded-xl p-4 text-sm">
              <div className="space-y-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Thông tin bệnh nhân</div>
                <div className="font-semibold text-slate-900">{prescription.patient?.fullName || prescription.patient?.username || prescription.patientName || '-'}</div>
                <div className="text-xs text-slate-500">{prescription.patient?.email || prescription.patientEmail || '-'}</div>
              </div>
              <div className="space-y-1 sm:text-right">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Bác sĩ phụ trách</div>
                <div className="font-semibold text-slate-900">{prescription.doctor?.name || prescription.doctorName || '-'}</div>
                <div className="text-xs text-slate-500 tabular-nums">
                  Lịch hẹn: {prescription.appointment?.scheduledTime
                    ? new Date(prescription.appointment.scheduledTime).toLocaleString('vi-VN')
                    : appointments.find(a => a.id === prescription.appointmentId)?.scheduledTime
                      ? new Date(appointments.find(a => a.id === prescription.appointmentId)?.scheduledTime || 0).toLocaleString('vi-VN')
                      : '-'}
                </div>
              </div>
            </div>

            {prescription.content && (
              <div className="text-sm">
                <span className="font-semibold text-slate-700">Chẩn đoán: </span>
                <span className="text-slate-600 whitespace-pre-wrap">{prescription.content}</span>
              </div>
            )}

            <div className="border border-slate-200/80 rounded-xl overflow-hidden">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50/90 text-slate-500 text-xs font-semibold uppercase tracking-wider border-b border-slate-200/80">
                  <tr>
                    <th className="py-3 px-4 text-left">Thuốc</th>
                    <th className="py-3 px-3 text-right">Đơn giá</th>
                    <th className="py-3 px-3 text-center">SL</th>
                    <th className="py-3 px-4 text-right">Thành tiền</th>
                    <th className="py-3 px-4 text-left">Ghi chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(prescription.drugs || []).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-xs text-slate-400">Chưa có thuốc trong đơn</td>
                    </tr>
                  ) : (
                    (prescription.drugs || []).map((pd, idx) => {
                      const unit = drugs.find(d => d.id === pd.drugId)?.priceUnit || 'đ';
                      const unitPrice = prices[pd.drugId || 0] || 0;
                      const lineTotal = unitPrice * (pd.quantity || 0);
                      return (
                        <tr key={idx}>
                          <td className="py-3 px-4 font-medium text-slate-900">{pd.drugName || drugs.find(d => d.id === pd.drugId)?.name || pd.drugId}</td>
                          <td className="py-3 px-3 text-right text-slate-600 tabular-nums whitespace-nowrap">{new Intl.NumberFormat('vi-VN').format(unitPrice)} {unit}</td>
                          <td className="py-3 px-3 text-center font-medium text-slate-800 tabular-nums">{pd.quantity}</td>
                          <td className="py-3 px-4 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">{lineTotal.toLocaleString('vi-VN')} đ</td>
                          <td className="py-3 px-4 text-slate-500 text-xs">{pd.note || '-'}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col sm:flex-row justify-between gap-4 pt-2">
              <div className="text-sm text-slate-600">
                <span className="font-semibold text-slate-700">Ghi chú: </span>
                {prescription.note || '-'}
              </div>
              {(() => {
                const totals = computeTotals();
                return (
                  <div className="w-full sm:w-64 space-y-1.5 text-sm bg-slate-50/80 border border-slate-200/70 rounded-xl p-3.5">
                    <div className="flex justify-between text-slate-600">
                      <span>Tổng:</span>
                      <span className="tabular-nums font-medium">{totals.total.toLocaleString('vi-VN')} đ</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Giảm ({totals.discountPercent}%):</span>
                      <span className="tabular-nums font-medium text-emerald-600">-{totals.discountAmount?.toLocaleString('vi-VN') || 0} đ</span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-slate-900 pt-1.5 border-t border-slate-200">
                      <span>Thanh toán:</span>
                      <span className="tabular-nums text-blue-600">{totals.finalAmount.toLocaleString('vi-VN')} đ</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          </Box>

          <div className="grid grid-cols-2 gap-6 pt-6 border-t border-slate-100 text-center text-sm">
            <div>
              <p className="font-medium text-slate-700">Bệnh nhân</p>
              <p className="text-xs italic text-slate-400 mt-0.5">(Chữ ký xác nhận)</p>
              <p className="font-semibold text-slate-900 mt-14">{prescription.patient?.fullName || prescription.patient?.username || prescription.patientName || ''}</p>
            </div>
            <div>
              <p className="font-medium text-slate-700">Bác sĩ kê đơn / điều trị</p>
              <p className="text-xs italic text-slate-400 mt-0.5">(Chữ ký xác nhận)</p>
              <p className="font-semibold text-slate-900 mt-14">{prescription.doctor?.name || prescription.doctorName || ''}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

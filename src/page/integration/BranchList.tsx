import  { useEffect, useState } from 'react';
import {
	Box,
	Button,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Grid,
	IconButton,
	TextField,
	Typography,
	MenuItem,
	Select,
	InputLabel,
	FormControl
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { Building2, Plus, Download, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { DataGrid, GridColDef, GridRenderCellParams } from '@mui/x-data-grid';
import { BranchAPI, Branch, BranchStatus } from '../../services/branches';

export default function BranchListPage() {
	const [branches, setBranches] = useState<Branch[]>([]);
	const [loading, setLoading] = useState(false);
	const [open, setOpen] = useState(false);
	const [editing, setEditing] = useState<Partial<Branch> | null>(null);
	const [filterText, setFilterText] = useState('');
	const [filterStatus, setFilterStatus] = useState<'ALL' | string>('ALL');
	const [selectionModel, setSelectionModel] = useState<number[]>([]);
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [confirmIds, setConfirmIds] = useState<number[]>([]);
	const [confirmLoading, setConfirmLoading] = useState(false);

	const load = async () => {
		setLoading(true);
		try {
			const res = await BranchAPI.getBranches();
			if (res && res.success) setBranches(res.data || []);
			else toast.error(res.message || 'Không thể tải danh sách');
		} catch {
			toast.error('Lỗi khi tải danh sách');
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		load();
	}, []);

	const openCreate = () => {
		setEditing({ name: '', code: '', address: '', status: BranchStatus.ACTIVE });
		setOpen(true);
	};

	const openEdit = (b: Branch) => {
		setEditing({ ...b });
		setOpen(true);
	};

	const close = () => {
		setOpen(false);
		setEditing(null);
	};

	const save = async () => {
		if (!editing) return;
		if (!editing.name || editing.name.trim().length === 0) {
			toast.error('Vui lòng nhập tên chi nhánh');
			return;
		}
		try {
			if (editing.id) {
				const res = await BranchAPI.updateBranch(editing.id, editing as Partial<Branch>);
				if (res && res.success) {
					toast.success('Cập nhật thành công');
					await load();
					close();
				} else toast.error(res.message || 'Cập nhật thất bại');
			} else {
				const payload = { ...editing } as Partial<Branch>;
				const res = await BranchAPI.createBranch(payload);
				if (res && res.success) {
					toast.success('Tạo chi nhánh thành công');
					await load();
					close();
				} else toast.error(res.message || 'Tạo thất bại');
			}
		} catch {
			toast.error('Lỗi khi lưu');
		}
	};

	const openDeleteConfirm = (ids: number[]) => {
		setConfirmIds(ids);
		setConfirmOpen(true);
	};

	const doDelete = async (id?: number) => {
		if (!id) return openDeleteConfirm([]);
		openDeleteConfirm([id]);
	};

	const handleConfirmDelete = async () => {
		const idsToDelete = confirmIds.length > 0 ? confirmIds : selectionModel;
		if (idsToDelete.length === 0) {
			setConfirmOpen(false);
			return;
		}
		setConfirmLoading(true);
		try {
			for (const id of idsToDelete) {
				const res = await BranchAPI.deleteBranch(id);
				if (!res || !res.success) {
					toast.error(`Xóa ${id} thất bại: ${res?.message || 'Lỗi'}`);
				}
			}
			toast.success('Xóa hoàn tất');
			setSelectionModel([]);
			await load();
		} catch {
			toast.error('Lỗi khi xóa');
		} finally {
			setConfirmLoading(false);
			setConfirmOpen(false);
			setConfirmIds([]);
		}
	};

	const toggleStatus = async (b: Branch) => {
		const next = b.status === BranchStatus.ACTIVE ? BranchStatus.INACTIVE : BranchStatus.ACTIVE;
		const res = await BranchAPI.updateBranchStatus(b.id, next);
		if (res && res.success) await load();
		else toast.error(res.message || 'Cập nhật trạng thái thất bại');
	};

	const exportCsv = () => {
		const visible = branches.filter(b => {
			const t = filterText.trim().toLowerCase();
			if (t) {
				if (!b.name?.toLowerCase().includes(t) && !(b.code || '').toLowerCase().includes(t)) return false;
			}
			if (filterStatus !== 'ALL' && String(b.status || '').toUpperCase() !== String(filterStatus).toUpperCase()) return false;
			return true;
		});
		const rows = selectionModel.length > 0 ? visible.filter(v => selectionModel.includes(v.id)) : visible;
		if (!rows || rows.length === 0) {
			toast.info('Không có dữ liệu để xuất');
			return;
		}
		const header = ['id', 'code', 'name', 'address', 'status'];
		const lines = [header.join(',')];
		for (const r of rows) {
			const line = [r.id, `"${(r.code || '').replace(/"/g, '""')}"`, `"${(r.name || '').replace(/"/g, '""')}"`, `"${(r.address || '').replace(/"/g, '""')}"`, r.status ?? ''].join(',');
			lines.push(line);
		}
		const csv = lines.join('\n');
		const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `branches-${new Date().toISOString().slice(0, 10)}.csv`;
		document.body.appendChild(a);
		a.click();
		a.remove();
		URL.revokeObjectURL(url);
	};

	const filteredBranches = branches.filter(b => {
		const t = filterText.trim().toLowerCase();
		if (t) {
			if (!b.name?.toLowerCase().includes(t) && !(b.code || '').toLowerCase().includes(t)) return false;
		}
		if (filterStatus !== 'ALL' && String(b.status || '').toUpperCase() !== String(filterStatus).toUpperCase()) return false;
		return true;
	});

	const activeCount = branches.filter(b => String(b.status || '').toUpperCase() === 'ACTIVE').length;
	const inactiveCount = branches.length - activeCount;

	return (
		<div className="w-full space-y-5">
			{/* Header Section */}
			<div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
				<div className="flex items-center gap-3.5">
					<div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
						<Building2 className="w-5 h-5" />
					</div>
					<div>
						<h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Danh sách chi nhánh</h1>
						<p className="text-slate-500 text-sm mt-0.5">Quản lý hệ thống cơ sở phòng khám, địa chỉ và trạng thái hoạt động</p>
					</div>
				</div>
				<button
					onClick={openCreate}
					className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-medium shadow-sm transition-colors self-start md:self-auto"
				>
					<Plus className="w-4 h-4" />
					Thêm chi nhánh
				</button>
			</div>

			{/* KPI Summary */}
			<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
				<div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
					<div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Tổng chi nhánh</div>
					<div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{branches.length}</div>
				</div>
				<div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
					<div className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Đang hoạt động</div>
					<div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{activeCount}</div>
				</div>
				<div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
					<div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Tạm ngừng</div>
					<div className="text-2xl font-bold text-slate-700 mt-1 tabular-nums">{inactiveCount}</div>
				</div>
			</div>

			{/* Filter & Table Card */}
			<div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5 space-y-4">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
						<input
							type="text"
							placeholder="Tìm theo tên hoặc mã chi nhánh..."
							value={filterText}
							onChange={(e) => setFilterText(e.target.value)}
							className="border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-700 w-full sm:w-64 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
						/>
						<select
							value={filterStatus}
							onChange={(e) => setFilterStatus(e.target.value)}
							className="border border-slate-200 bg-slate-50/70 rounded-xl px-3.5 py-2 text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
						>
							<option value="ALL">Tất cả trạng thái</option>
							<option value="ACTIVE">Đang hoạt động</option>
							<option value="INACTIVE">Tạm ngừng</option>
						</select>
						{(filterText || filterStatus !== 'ALL') && (
							<button
								type="button"
								onClick={() => { setFilterText(''); setFilterStatus('ALL'); }}
								className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
							>
								Đặt lại
							</button>
						)}
					</div>

					<div className="flex items-center gap-2">
						<button
							type="button"
							onClick={exportCsv}
							className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-medium transition"
						>
							<Download className="w-3.5 h-3.5 text-slate-500" />
							Xuất CSV
						</button>
						<button
							type="button"
							disabled={selectionModel.length === 0}
							onClick={() => openDeleteConfirm(selectionModel)}
							className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 hover:bg-rose-100 disabled:opacity-45 disabled:pointer-events-none text-rose-600 border border-rose-200/80 rounded-xl text-xs font-medium transition"
						>
							<Trash2 className="w-3.5 h-3.5" />
							Xóa chọn {selectionModel.length > 0 ? `(${selectionModel.length})` : ''}
						</button>
					</div>
				</div>

				<Box sx={{ height: 480, width: '100%' }}>
					<DataGrid
						rows={filteredBranches}
						columns={[
							{
								field: 'code',
								headerName: 'Mã',
								width: 120,
								renderCell: (params: GridRenderCellParams) => (
									<span className="inline-flex px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-800 font-mono text-xs font-semibold">
										{params.value || '-'}
									</span>
								)
							} as GridColDef,
							{ field: 'name', headerName: 'Tên chi nhánh', flex: 1, minWidth: 180 } as GridColDef,
							{ field: 'address', headerName: 'Địa chỉ', flex: 1.2, minWidth: 220 } as GridColDef,
							{
								field: 'status',
								headerName: 'Trạng thái',
								width: 150,
								renderCell: (params: GridRenderCellParams) => {
									const v = String(params.value || '').toUpperCase();
									const isAct = v === 'ACTIVE';
									return (
										<span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${isAct ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
											<span className={`w-1.5 h-1.5 rounded-full ${isAct ? 'bg-emerald-500' : 'bg-slate-400'}`} />
											{isAct ? 'Hoạt động' : 'Tạm ngừng'}
										</span>
									);
								}
							} as GridColDef,
							{
								field: 'actions',
								headerName: 'Hành động',
								width: 190,
								sortable: false,
								filterable: false,
								align: 'right',
								headerAlign: 'right',
								renderCell: (params: GridRenderCellParams) => {
									const row = params.row as Branch;
									const isAct = row.status === BranchStatus.ACTIVE;
									return (
										<div className="flex items-center justify-end gap-1">
											<button
												type="button"
												onClick={() => toggleStatus(row)}
												className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${isAct ? 'text-amber-700 hover:bg-amber-50' : 'text-emerald-700 hover:bg-emerald-50'}`}
											>
												{isAct ? 'Ngừng' : 'Kích hoạt'}
											</button>
											<IconButton size="small" onClick={() => openEdit(row)} title="Chỉnh sửa">
												<EditIcon fontSize="small" className="text-slate-400 hover:text-blue-600" />
											</IconButton>
											<IconButton size="small" onClick={() => doDelete(row.id)} title="Xóa">
												<DeleteIcon fontSize="small" className="text-slate-400 hover:text-rose-600" />
											</IconButton>
										</div>
									);
								}
							} as GridColDef
						]}
						pageSizeOptions={[5, 10, 25, 50]}
						initialState={{ pagination: { paginationModel: { pageSize: 10, page: 0 } } }}
						pagination
						loading={loading}
						checkboxSelection
						rowSelectionModel={selectionModel}
						onRowSelectionModelChange={(newModel) => setSelectionModel(newModel as number[])}
						disableRowSelectionOnClick
						sx={{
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
				</Box>
			</div>

			<Dialog
				open={confirmOpen}
				onClose={() => setConfirmOpen(false)}
				PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0', minWidth: 340 } }}
			>
				<DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Xác nhận xóa</DialogTitle>
				<DialogContent>
					<Typography variant="body2" sx={{ color: '#475569' }}>
						Bạn có chắc muốn xóa <strong>{confirmIds.length > 0 ? confirmIds.length : selectionModel.length}</strong> chi nhánh đã chọn?
					</Typography>
				</DialogContent>
				<DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
					<Button onClick={() => setConfirmOpen(false)} sx={{ textTransform: 'none', color: '#475569' }}>Hủy</Button>
					<Button color="error" variant="contained" onClick={handleConfirmDelete} disabled={confirmLoading} sx={{ textTransform: 'none', borderRadius: 2 }}>
						{confirmLoading ? 'Đang xóa...' : 'Xóa'}
					</Button>
				</DialogActions>
			</Dialog>

			<Dialog
				open={open}
				onClose={close}
				maxWidth="sm"
				fullWidth
				PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0' } }}
			>
				<DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>
					{editing?.id ? 'Chỉnh sửa chi nhánh' : 'Thêm chi nhánh mới'}
				</DialogTitle>
				<DialogContent dividers sx={{ borderColor: '#f1f5f9' }}>
					<Box sx={{ mt: 0.5 }}>
						<Grid container spacing={2}>
							<Grid item xs={12}>
								<TextField fullWidth size="small" label="Tên chi nhánh" value={editing?.name || ''} onChange={(e) => setEditing(s => ({ ...(s || {}), name: e.target.value }))} />
							</Grid>
							<Grid item xs={12} sm={6}>
								<TextField fullWidth size="small" label="Mã (code)" value={editing?.code || ''} onChange={(e) => setEditing(s => ({ ...(s || {}), code: e.target.value }))} />
							</Grid>
							<Grid item xs={12} sm={6}>
								<TextField fullWidth size="small" label="Địa chỉ" value={editing?.address || ''} onChange={(e) => setEditing(s => ({ ...(s || {}), address: e.target.value }))} />
							</Grid>
							<Grid item xs={12}>
								<TextField fullWidth size="small" label="Mô tả" value={editing?.description || ''} onChange={(e) => setEditing(s => ({ ...(s || {}), description: e.target.value }))} multiline rows={3} />
							</Grid>
							<Grid item xs={12} sm={6}>
								<FormControl fullWidth size="small">
									<InputLabel id="status-label">Trạng thái</InputLabel>
									<Select labelId="status-label" label="Trạng thái" value={editing?.status || BranchStatus.ACTIVE} onChange={(e) => setEditing(s => ({ ...(s || {}), status: e.target.value as BranchStatus }))}>
										<MenuItem value={BranchStatus.ACTIVE}>Đang hoạt động (ACTIVE)</MenuItem>
										<MenuItem value={BranchStatus.INACTIVE}>Tạm ngừng (INACTIVE)</MenuItem>
									</Select>
								</FormControl>
							</Grid>
						</Grid>
					</Box>
				</DialogContent>
				<DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
					<Button onClick={close} sx={{ textTransform: 'none', color: '#475569' }}>Hủy</Button>
					<Button variant="contained" onClick={save} sx={{ textTransform: 'none', borderRadius: 2, bgcolor: '#0f172a', '&:hover': { bgcolor: '#1e293b' } }}>
						{editing?.id ? 'Lưu thay đổi' : 'Tạo chi nhánh'}
					</Button>
				</DialogActions>
			</Dialog>
		</div>
	);
}


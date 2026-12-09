
import React, { useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { Box, Paper, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions, List, ListItem, ListItemText, Divider, useMediaQuery, useTheme, Grid, Stack, Chip } from '@mui/material';
import { DateCalendar } from '@mui/x-date-pickers';
import { PickersDay, PickersDayProps } from '@mui/x-date-pickers/PickersDay';
// calendar grid implemented locally
import { DentistAssignmentsAPI, DentistAssignment } from '@/services/dentistAssignments';
import { DentistAPI, Dentist } from '@/services/dentist';
import { ServiceAPI, ServiceItem } from '@/services/service';
import { BranchAPI, Branch } from '@/services/branches';
import { UserAPI, UserMe } from '@/services/user';

// helper to detect ApiResponse-like wrapper
function isApiResponse<T>(v: unknown): v is { data?: T } {
    return typeof v === 'object' && v !== null && 'data' in (v as Record<string, unknown>);
}

function weekdayFromDate(date: Date) {
    const map = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    return map[date.getDay()];
}

function parseScheduleJson(json?: string | null) {
    if (!json) return {} as Record<string, Array<{ start: string; end: string }>>;
    try {
        const arr = JSON.parse(json) as Array<{ day: string; shifts: Array<{ start: string; end: string }> }>;
        const out: Record<string, Array<{ start: string; end: string }>> = {};
        for (const item of arr) out[item.day] = item.shifts || [];
        return out;
    } catch {
        return {} as Record<string, Array<{ start: string; end: string }>>;
    }
}

function formatMinutes(min: number) {
    const hh = Math.floor(min / 60);
    const mm = min % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

const AssignmentSchedule: React.FC = () => {
    const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
    const [assignments, setAssignments] = useState<DentistAssignment[]>([]);
    const [dentists, setDentists] = useState<Dentist[]>([]);
    const [services, setServices] = useState<ServiceItem[]>([]);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [me, setMe] = useState<UserMe | null>(null);
    const [loading, setLoading] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [modalAssignment, setModalAssignment] = useState<DentistAssignment | null>(null);
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('lg'));
    const [showTimelineOnMobile, setShowTimelineOnMobile] = useState(false);


    function sameDay(a: Date, b: Date) {
        return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    }





    // Check whether `date` falls within the assignment's active period:
    // - Starts at `weekStart` (anchor)
    // - Extends to end of month OR until the next assignment for the same dentist starts
    function isDateInAssignmentPeriod(assignment: DentistAssignment, date: Date, allAssignments: DentistAssignment[]) {
        try {
            const anchor = assignment.weekStart ?? assignment.createdAt ?? null;
            if (!anchor) return false;
            
            const a = new Date(anchor);
            a.setHours(0, 0, 0, 0);
            const d = new Date(date);
            d.setHours(0, 0, 0, 0);
            
            // Check if date is before assignment start
            if (d.getTime() < a.getTime()) return false;
            
            // Find the end date for this assignment
            // 1. Get end of month from assignment start
            const endOfMonth = new Date(a.getFullYear(), a.getMonth() + 1, 0);
            endOfMonth.setHours(23, 59, 59, 999);
            
            // 2. Find next assignment for same dentist with later weekStart
            const nextAssignment = allAssignments
                .filter(a => {
                    if ((a.dentistId ?? 0) !== (assignment.dentistId ?? 0)) return false;
                    if (a.id === assignment.id) return false;
                    const nextStart = a.weekStart ?? a.createdAt ?? null;
                    if (!nextStart) return false;
                    const nextDate = new Date(nextStart);
                    return nextDate.getTime() > new Date(anchor).getTime();
                })
                .sort((a, b) => {
                    const aStart = new Date(a.weekStart ?? a.createdAt ?? 0);
                    const bStart = new Date(b.weekStart ?? b.createdAt ?? 0);
                    return aStart.getTime() - bStart.getTime();
                })[0];
            
            // 3. Determine end date: earlier of end-of-month or next assignment start
            let endDate = endOfMonth;
            if (nextAssignment) {
                const nextStart = new Date(nextAssignment.weekStart ?? nextAssignment.createdAt ?? endOfMonth);
                nextStart.setHours(0, 0, 0, 0);
                if (nextStart.getTime() < endDate.getTime()) {
                    endDate = new Date(nextStart.getTime() - 1); // End just before next assignment
                }
            }
            
            // Check if date is within the period
            return d.getTime() >= a.getTime() && d.getTime() <= endDate.getTime();
        } catch {
            return false;
        }
    }

    // calendarDays are provided by DateCalendar; we keep viewMonth state for header sync


    // (Day-specific previews/badges were removed to use the default DateCalendar appearance.)

    // DateCalendar will manage its own header/month navigation; no local viewMonth state needed

    useEffect(() => {
        let mounted = true;
        setLoading(true);
        (async () => {
            try {
                const [aRes, dRes, sRes, bRes, meRes] = await Promise.all([
                    DentistAssignmentsAPI.getAssignments(),
                    DentistAPI.getDentists(),
                    ServiceAPI.getServices(),
                    BranchAPI.getBranches(),
                    UserAPI.getMe()
                ]);
                if (!mounted) return;
                if (aRes && aRes.success && Array.isArray(aRes.data)) setAssignments(aRes.data as DentistAssignment[]);
                else setAssignments([]);
                if (dRes && dRes.success && Array.isArray(dRes.data)) setDentists(dRes.data as Dentist[]);
                else setDentists([]);
                if (sRes && (sRes as { success?: boolean; data?: unknown }).success && Array.isArray((sRes as { data?: unknown }).data)) {
                    setServices(((sRes as { data?: unknown }).data as ServiceItem[]));
                } else setServices([]);
                if (bRes && (bRes as { success?: boolean; data?: unknown }).success && Array.isArray((bRes as { data?: unknown }).data)) {
                    setBranches(((bRes as { data?: unknown }).data as Branch[]));
                } else setBranches([]);
                // meRes may be ApiResponse<UserMe> or raw UserMe depending on service method; normalize
                let maybeMe: UserMe | null = null;
                if (isApiResponse<UserMe>(meRes)) maybeMe = (meRes as { data?: UserMe }).data ?? null;
                else maybeMe = (meRes as UserMe) ?? null;
                setMe(maybeMe);
            } catch (err) {
                console.error('Failed loading assignments/dentists/me', err);
                setAssignments([]);
                setDentists([]);
                setMe(null);
            } finally {
                setLoading(false);
            }
        })();
        return () => { mounted = false; };
    }, []);

    // determine if current user is dentist role
    const userRole = (() => {
        try {
            const raw = localStorage.getItem('user');
            if (!raw) return undefined;
            const parsed = JSON.parse(raw) as { role?: string };
            return parsed?.role;
        } catch {
            return undefined;
        }
    })();

    // find dentistId for current user (if dentist)
    const myDentistId = (() => {
        if (!me) return undefined;
        const d = dentists.find(x => x.userId === me.id);
        return d?.id;
    })();

    // helper: check if a given date has any assignment (either createdAt matches or scheduleJson contains shifts for that weekday)
    function dateHasAssignment(d?: Date | null) {
        if (!d) return false;
        try {
            // when the current user is a dentist, only consider assignments for that dentist
            const relevant = (userRole === 'ROLE_DENTIST' && myDentistId)
                ? assignments.filter(a => (a.dentistId ?? 0) === myDentistId)
                : assignments;
            const iso = d.toISOString().slice(0, 10);
            // quick createdAt match for single-date assignments ONLY when there is no scheduleJson.
            if (relevant.some(a => a.createdAt && !a.scheduleJson && a.createdAt.slice(0, 10) === iso)) return true;
            // check scheduleJson for weekday
            const wd = weekdayFromDate(d);
            return relevant.some(a => {
                const map = parseScheduleJson(a.scheduleJson ?? null);
                const shifts = map[wd] || [];
                if (!Array.isArray(shifts) || shifts.length === 0) return false;
                // Check if date is within the assignment's active period
                return isDateInAssignmentPeriod(a, d, assignments);
            });
        } catch {
            return false;
        }
    }

    // custom day renderer for DateCalendar: highlight days that have assignments
    function CustomDay(props: PickersDayProps) {
        const { day, ...other } = props as PickersDayProps;
        const has = dateHasAssignment(day as Date);
        return (
            <Box sx={{ position: 'relative', display: 'inline-block' }}>
                <PickersDay
                    {...other}
                    day={day}
                    sx={has ? { bgcolor: 'rgba(16,185,129,0.12)', color: 'success.main', '&:hover': { bgcolor: 'rgba(16,185,129,0.18)' } } : {}}
                />
            </Box>
        );
    }



    function getAssignmentsForDate(date: Date | null) {
        if (!date) return [] as DentistAssignment[];
        const wd = weekdayFromDate(date);
        const out: DentistAssignment[] = [];
        for (const a of assignments) {
            // If current user is a dentist, only show assignments assigned to them
            if (userRole === 'ROLE_DENTIST' && myDentistId) {
                if ((a.dentistId ?? 0) !== myDentistId) continue;
            }

            if (a.createdAt && !a.scheduleJson) {
                const d = new Date(a.createdAt);
                if (!isNaN(d.getTime()) && sameDay(d, date)) { out.push(a); continue; }
            }
            const map = parseScheduleJson(a.scheduleJson ?? null);
            const shifts = map[wd] || [];
            if (!Array.isArray(shifts) || shifts.length === 0) continue;
            // Check if date is within the assignment's active period (extends to end of month or next assignment)
            if (isDateInAssignmentPeriod(a, date, assignments)) {
                out.push(a);
            }
        }
        return out;
    }

    // list assignments that start in the future relative to the provided date (or today)
    function getUpcomingAssignments(date: Date | null) {
        const base = date ? new Date(date) : new Date();
        // normalize base to 00:00 for fair comparison
        base.setHours(0, 0, 0, 0);
        const out: DentistAssignment[] = [];
        // when the current user is a dentist, only include upcoming assignments for them
        const relevant = (userRole === 'ROLE_DENTIST' && myDentistId)
            ? assignments.filter(a => (a.dentistId ?? 0) === myDentistId)
            : assignments;
        for (const a of relevant) {
            if (!a.weekStart) continue;
            const ws = new Date(a.weekStart);
            if (isNaN(ws.getTime())) continue;
            if (ws.getTime() > base.getTime()) out.push(a);
        }
        return out;
    }

    function getDentistNameById(id?: number | null) {
        if (!id) return '---';
        // If current user is dentist and id matches, show 'Bạn' for clarity
        if (userRole === 'ROLE_DENTIST' && myDentistId && id === myDentistId) {
            const d = dentists.find(x => x.id === id);
            return d?.name ? `Bạn (${d.name})` : 'Bạn';
        }
        const d = dentists.find(x => x.id === id);
        return d?.name ?? String(id);
    }

    function getServiceNameById(id?: number | null) {
        if (!id) return '---';
        const s = services.find(x => x.id === id);
        return s?.name ?? String(id);
    }

    function getBranchNameById(id?: number | null) {
        if (!id) return '---';
        // first try branches API
        const b = branches.find(x => x.id === id);
        if (b) return b.name;
        // fallback: try to find in dentists' branchNames
        for (const d of dentists) {
            if (Array.isArray(d.branchIds) && d.branchIds.includes(id)) {
                if (Array.isArray(d.branchNames)) {
                    const idx = d.branchIds.indexOf(id);
                    return d.branchNames[idx] ?? String(id);
                }
            }
        }
        return String(id);
    }

    return (
        <Box className="w-full space-y-5">
            <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 flex-shrink-0">
                        <CalendarClock className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Lịch làm việc nhân viên</h1>
                        <p className="text-slate-500 text-sm mt-0.5">Theo dõi ca trực và lịch phân công theo tháng</p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 font-medium">
                        <span className="w-2.5 h-2.5 bg-blue-500 rounded-full" />
                        Đang làm việc
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 text-rose-700 border border-rose-100 font-medium">
                        <span className="w-2.5 h-2.5 bg-rose-500 rounded-full" />
                        Nghỉ phép
                    </span>
                </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm">
            <div className="flex gap-5 flex-col lg:flex-row items-start">
                <div className="w-full lg:w-[340px] flex-shrink-0 space-y-4">
                    {/* Month calendar grid */}
                    <div className="border border-slate-200/80 rounded-2xl p-3 bg-slate-50/40">
                        <div className="flex items-center justify-between px-2 pt-1 mb-1">
                            <span className="text-xs font-medium text-slate-500">Phạm vi hiển thị</span>
                            <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                                {userRole === 'ROLE_DENTIST' ? 'Lịch của bạn' : 'Tất cả nhân viên'}
                            </span>
                        </div>

                        <DateCalendar
                            value={selectedDate}
                            onChange={(d) => { if (d) setSelectedDate(d instanceof Date ? d : d.toDate()); }}
                            slots={{ day: CustomDay }}
                            sx={{ width: '100%' }}
                        />
                    </div>

                    {/* Summary panel for selected date */}
                    <div className="border border-slate-200/80 rounded-2xl p-4 bg-white">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-semibold text-slate-900">
                                Chi tiết ngày <span className="tabular-nums text-blue-600">{selectedDate ? selectedDate.toLocaleDateString('vi-VN') : '-'}</span>
                            </h3>
                        </div>
                        <div className="max-h-[260px] overflow-y-auto space-y-2 pr-1">
                            {(() => {
                                const todays = getAssignmentsForDate(selectedDate);
                                if (todays.length === 0) {
                                    return <div className="text-xs text-slate-400 text-center py-6 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">Không có phân công trong ngày</div>;
                                }
                                return todays.map((a, idx) => {
                                    const wd = weekdayFromDate(selectedDate ?? new Date());
                                    const shifts = parseScheduleJson(a.scheduleJson ?? null)[wd] || [];
                                    return (
                                        <div key={idx} className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70 flex items-start justify-between gap-2 hover:bg-slate-50 transition">
                                            <div className="min-w-0">
                                                <div className="text-sm font-semibold text-slate-900 truncate">{getDentistNameById(a.dentistId ?? null)}</div>
                                                <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                                                    {shifts.length > 0 ? shifts.map(s => `${s.start} - ${s.end}`).join(', ') : (a.createdAt ? `Tạo: ${new Date(a.createdAt).toLocaleString('vi-VN')}` : 'Không có ca')}
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => { setModalAssignment(a); setDetailModalOpen(true); }}
                                                className="px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition flex-shrink-0"
                                            >
                                                Chi tiết
                                            </button>
                                        </div>
                                    );
                                });
                            })()}

                            {/* Upcoming assignments (future weekStart) shown when viewing earlier dates */}
                            {(() => {
                                const upcoming = getUpcomingAssignments(selectedDate);
                                if (!upcoming || upcoming.length === 0) return null;
                                return (
                                    <div className="pt-2 mt-2 border-t border-slate-100 space-y-2">
                                        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">Sắp có phân công</div>
                                        {upcoming.map((a, idx) => {
                                            const ws = a.weekStart ? new Date(a.weekStart) : null;
                                            return (
                                                <div key={"up_" + idx} className="p-3 rounded-xl bg-blue-50/50 border border-blue-100 flex items-center justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <div className="text-xs font-semibold text-slate-800 truncate">{getDentistNameById(a.dentistId ?? null)}</div>
                                                        <div className="text-[11px] text-slate-500 tabular-nums">Bắt đầu {ws ? ws.toLocaleDateString('vi-VN') : '-'}</div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => { setModalAssignment(a); setDetailModalOpen(true); }}
                                                        className="px-2.5 py-1 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition flex-shrink-0"
                                                    >
                                                        Xem
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                );
                            })()}
                        </div>
                    </div>
                </div>

                <div className="flex-1 min-w-0 w-full">
                    {/* Mobile toggle to show/hide timeline to save vertical space */}
                    <div style={{ marginBottom: 8, display: isMobile ? 'block' : 'none' }}>
                        <Button size="small" variant="outlined" onClick={() => setShowTimelineOnMobile(prev => !prev)}>
                            {showTimelineOnMobile ? 'Ẩn lịch biểu' : 'Hiển thị lịch biểu'}
                        </Button>
                    </div>
                    {/* Timeline view similar to provided mock: columns per dentist, time rows */}
                    {loading ? <div className="p-8 text-center text-sm text-slate-500 border border-slate-200/80 rounded-2xl">Đang tải lịch làm việc...</div> : (
                        (() => {
                            // determine dentists to show
                            const dentistsToShow = (userRole === 'ROLE_DENTIST' && myDentistId) ? dentists.filter(d => d.id === myDentistId) : dentists;
                            if (!dentistsToShow || dentistsToShow.length === 0) return <div className="p-8 text-center text-sm text-slate-500 border border-slate-200/80 rounded-2xl">Không có bác sĩ để hiển thị</div>;

                            // timeline settings
                            const dayStart = 7 * 60; // 07:00
                            const dayEnd = 19 * 60; // 19:00
                            const total = dayEnd - dayStart; // minutes
                            const hours: number[] = [];
                            for (let t = dayStart; t <= dayEnd; t += 60) hours.push(t);

                            // collect shifts per dentist for selectedDate
                            const wd = selectedDate ? weekdayFromDate(selectedDate) : weekdayFromDate(new Date());
                            const shiftsPerDentist: Record<number, Array<{ startMin: number; endMin: number }>> = {};
                            for (const d of dentistsToShow) shiftsPerDentist[d.id] = [];
                            for (const a of assignments) {
                                const did = a.dentistId ?? 0;
                                if (!(did in shiftsPerDentist)) continue;
                                const map = parseScheduleJson(a.scheduleJson ?? null);
                                const shifts = map[wd] || [];
                                if (!Array.isArray(shifts) || shifts.length === 0) continue;
                                // Check if date is within the assignment's active period (extends to end of month or next assignment)
                                if (!isDateInAssignmentPeriod(a, selectedDate ?? new Date(), assignments)) continue;
                                for (const s of shifts) {
                                    const [sh, sm] = s.start.split(':').map(Number);
                                    const [eh, em] = s.end.split(':').map(Number);
                                    const startMin = (sh || 0) * 60 + (sm || 0);
                                    const endMin = (eh || 0) * 60 + (em || 0);
                                    // clamp to timeline range
                                    const sMin = Math.max(startMin, dayStart);
                                    const eMin = Math.min(endMin, dayEnd);
                                    if (eMin > sMin) shiftsPerDentist[did].push({ startMin: sMin, endMin: eMin });
                                }
                            }

                            // hide timeline on mobile unless toggled
                            if (isMobile && !showTimelineOnMobile) return <div />;

                            const columnsTemplate = `80px repeat(${dentistsToShow.length}, minmax(160px, 1fr))`;

                            return (
                                <div className="w-full border border-slate-200/80 rounded-2xl bg-white overflow-x-auto">
                                    <div className="bg-slate-50/90 border-b border-slate-200/80" style={{ display: 'grid', gridTemplateColumns: columnsTemplate, minWidth: `${80 + dentistsToShow.length * 160}px` }}>
                                        {/* Header row */}
                                        <div className="border-r border-slate-200/70 py-3 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 text-center">Giờ</div>
                                        {dentistsToShow.map(d => {
                                            const isActive = !!d.active;
                                            return (
                                                <div key={d.id} className="flex items-center justify-center gap-2 py-3 px-3 border-r last:border-r-0 border-slate-200/70 text-xs font-semibold text-slate-800">
                                                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isActive ? 'bg-blue-500' : 'bg-rose-500'}`} />
                                                    <span className="truncate">{d.name}</span>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: columnsTemplate, minWidth: `${80 + dentistsToShow.length * 160}px`, position: 'relative' }}>
                                        {/* Time column */}
                                        <div className="border-r border-slate-200/70 text-xs font-medium text-slate-400 tabular-nums bg-slate-50/40">
                                            <div style={{ height: 24 }} />
                                            {hours.map((h, i) => (
                                                <div key={i} style={{ height: 60 }} className="flex items-start pl-3 pt-1 border-t border-dashed border-slate-100">
                                                    {String(Math.floor(h / 60)).padStart(2, '0')}:00
                                                </div>
                                            ))}
                                        </div>

                                        {/* Dentist columns */}
                                        {dentistsToShow.map(d => (
                                            <div key={d.id} style={{ position: 'relative', minHeight: `${hours.length * 60 + 24}px` }} className="border-r last:border-r-0 border-slate-100">
                                                <div style={{ height: 24 }} />
                                                {/* background hour lines */}
                                                {hours.map((_, i) => (
                                                    <div key={i} style={{ height: 60 }} className="border-t border-dashed border-slate-100" />
                                                ))}

                                                {/* shifts */}
                                                {(shiftsPerDentist[d.id] || []).map((sh, idx) => {
                                                    const top = ((sh.startMin - dayStart) / total) * 100;
                                                    const height = ((sh.endMin - sh.startMin) / total) * 100;
                                                    const isActive = !!d.active;
                                                    return (
                                                        <div
                                                            key={idx}
                                                            style={{ position: 'absolute', left: '8%', right: '8%', top: `${top}%`, height: `${height}%`, boxSizing: 'border-box' }}
                                                            className={`rounded-xl p-2.5 border shadow-sm transition hover:shadow ${isActive ? 'bg-blue-50/95 border-blue-200/80 border-l-4 border-l-blue-500 text-blue-900' : 'bg-rose-50/95 border-rose-200/80 border-l-4 border-l-rose-500 text-rose-900'}`}
                                                        >
                                                            <div className="font-semibold text-xs truncate">{d.name}</div>
                                                            <div className="text-[11px] opacity-80 tabular-nums mt-0.5">{formatMinutes(sh.startMin)} - {formatMinutes(sh.endMin)}</div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ))}

                                        {/* current time indicator across grid */}
                                        {selectedDate && sameDay(selectedDate, new Date()) && (() => {
                                            const now = new Date();
                                            const nowMin = now.getHours() * 60 + now.getMinutes();
                                            if (nowMin >= dayStart && nowMin <= dayEnd) {
                                                const top = ((nowMin - dayStart) / total) * 100;
                                                return (
                                                    <div style={{ position: 'absolute', left: 76, right: 0, top: `${top}%`, height: 2 }} className="bg-rose-500 flex items-center pointer-events-none">
                                                        <span className="w-2 h-2 rounded-full bg-rose-500 -ml-1" />
                                                    </div>
                                                );
                                            }
                                            return null;
                                        })()}
                                    </div>
                                </div>
                            );
                        })()
                    )}
                </div>
            </div>
            </div>

            {/* Detail modal for a single assignment */}
            <Dialog
                open={detailModalOpen}
                onClose={() => { setDetailModalOpen(false); setModalAssignment(null); }}
                maxWidth="md"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3, border: '1px solid #e2e8f0' } }}
            >
                <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', color: '#0f172a' }}>Chi tiết phân công</DialogTitle>
                <DialogContent dividers sx={{ borderColor: '#f1f5f9', py: 2.5 }}>
                    {modalAssignment ? (
                        <div>
                            <Grid container spacing={2.5}>
                                <Grid item xs={12} sm={4}>
                                    <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-2">
                                        <div className="text-base font-semibold text-slate-900">{getDentistNameById(modalAssignment.dentistId ?? null)}</div>
                                        <div className="text-xs text-slate-600">Mã phân công: <strong className="text-slate-900 tabular-nums">#{modalAssignment.id ?? '-'}</strong></div>
                                        {modalAssignment.serviceId ? <div className="text-xs text-slate-600">Dịch vụ: <strong className="text-slate-900">{getServiceNameById(modalAssignment.serviceId ?? null)}</strong></div> : null}
                                        {modalAssignment.branchId ? <div className="text-xs text-slate-600">Cơ sở: <strong className="text-slate-900">{getBranchNameById(modalAssignment.branchId ?? null)}</strong></div> : null}
                                        {modalAssignment.createdAt ? <div className="text-[11px] text-slate-400 pt-1">Tạo: {new Date(modalAssignment.createdAt as string).toLocaleString('vi-VN')}</div> : null}
                                        {modalAssignment.updatedAt ? <div className="text-[11px] text-slate-400">Cập nhật: {new Date(modalAssignment.updatedAt as string).toLocaleString('vi-VN')}</div> : null}
                                    </div>
                                </Grid>
                                <Grid item xs={12} sm={8}>
                                    <div className="text-xs font-semibold text-slate-700 mb-2">Lịch theo ngày trong tuần</div>
                                    <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-2">
                                        {(() => {
                                            try {
                                                const parsed = parseScheduleJson(modalAssignment.scheduleJson ?? null);
                                                const order = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
                                                const entries = Object.entries(parsed).sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
                                                if (entries.length === 0) return <div className="text-xs text-slate-500">Không có lịch</div>;
                                                return entries.map(([day, shifts]) => (
                                                    <div key={day} className="flex justify-between items-center py-1 border-b last:border-b-0 border-slate-200/60">
                                                        <div className="text-xs font-semibold text-slate-700">{(function mapDay(d: string) { switch (d) { case 'MONDAY': return 'Thứ Hai'; case 'TUESDAY': return 'Thứ Ba'; case 'WEDNESDAY': return 'Thứ Tư'; case 'THURSDAY': return 'Thứ Năm'; case 'FRIDAY': return 'Thứ Sáu'; case 'SATURDAY': return 'Thứ Bảy'; case 'SUNDAY': return 'Chủ Nhật'; default: return d; } })(day)}</div>
                                                        <div className="flex flex-wrap gap-1 justify-end">
                                                            {shifts.length > 0 ? shifts.map((s, i) => (
                                                                <span key={i} className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100 tabular-nums">{s.start} - {s.end}</span>
                                                            )) : <span className="text-xs text-slate-400">Không có ca</span>}
                                                        </div>
                                                    </div>
                                                ));
                                            } catch {
                                                return <div className="text-xs text-rose-500">Không thể phân tích scheduleJson</div>;
                                            }
                                        })()}
                                    </div>
                                </Grid>
                                {modalAssignment.notes ? (
                                    <Grid item xs={12}>
                                        <div className="text-xs font-semibold text-slate-700 mb-1.5">Ghi chú</div>
                                        <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70 text-sm text-slate-700">{modalAssignment.notes}</div>
                                    </Grid>
                                ) : null}
                            </Grid>
                        </div>
                    ) : (
                        <Typography>Không có dữ liệu</Typography>
                    )}
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8fafc' }}>
                    <Button onClick={() => { setDetailModalOpen(false); setModalAssignment(null); }} variant="outlined" size="small" sx={{ borderRadius: 2, textTransform: 'none' }}>Đóng</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default AssignmentSchedule;
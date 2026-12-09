

import HieuSuatNV from "../../page/dashboard/Hieu_suat_NV";
import ThongKeTC from "../../page/dashboard/Thong_Ke_TC";
import ServicePaymentHistory from "../../page/history/LS_ServiceSpa";
import ProductAdd from "../../page/products/ProductAdd";
import ProductList from "../../page/products/ProductList";
import EmployeeList from "../../page/employees/EmployeesList";
import StaffAccounts from "../../page/employees/StaffAccounts";
import OrderPaymentHistory from "../../page/history/LS_Order";
import AssignmentSchedule from "../../page/employees/AssignmentSchedule";
import DentalStaffAssignment from "../../page/employees/DentalStaffAssignment";
import { AppointmentPage } from "@/page/appointment/AppointmentPage";
import { ServicePage } from "@/page/servicesDental/ServicePage";
import { CustomerFormPage } from "@/page/customer/CustomerFormPage";
import { ReferrerPage } from "@/page/customer/ReferrerPage";
import { DailySchedulePage } from "@/page/appointment/DailySchedulePage";
import { PersonalProfilePage } from "@/page/employees/PersonalProfilePage";
import AppointmentList from "@/page/appointment/AppointmentList";
import DentalAppointmentSchedule from "@/page/appointment/Dentalappointmentschedule";
import CustomerList from "@/page/customer/CustomerList";
import { motion } from 'framer-motion';
import { Calendar, Users, Stethoscope, Wallet, ArrowRight, BarChart3, Clock } from "lucide-react";
import DrugList from "@/page/servicesDental/DrugList";
import PrescriptionPage from "@/page/servicesDental/Prescription";
import DiscountsPage from "@/page/discountCode/DIscounts";
import PrescriptionListPage from "@/page/servicesDental/PrescriptionList";
import PrescriptionSamplePage from "@/page/integration/PrescriptionSample";
import SupplierList from "@/page/supplier/SupplierList";
import DichVuTK from "@/page/dashboard/Service-statistics";
import PaymentList from "@/page/servicesDental/PaymentList";
import Consultation from "@/page/consultation/Consultation";
import BranchList from "@/page/integration/BranchList";


interface DetailsProps {
    currentPage: string;
}

const Details: React.FC<DetailsProps> = ({ currentPage }) => {
    return (
        <div className="h-full w-full overflow-y-auto p-3 md:p-4 bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">

            {/* Render chi tiết trang tùy thuộc vào currentPage */}
            {currentPage === 'home' && (() => {
                const navigateTo = (page: string) => {
                    window.dispatchEvent(new CustomEvent('app:navigate', { detail: { page } }));
                };
                const quickLinks = [
                    { title: 'Đặt lịch hẹn', desc: 'Tạo lịch khám mới cho khách hàng', page: 'themLH', icon: Calendar, color: 'bg-blue-50 text-blue-600' },
                    { title: 'Danh sách dịch vụ', desc: 'Quản lý bảng giá & thời lượng', page: 'serviceDental', icon: Stethoscope, color: 'bg-teal-50 text-teal-600' },
                    { title: 'Thống kê dịch vụ', desc: 'Doanh thu & lượt đặt lịch', page: 'dichvutk', icon: BarChart3, color: 'bg-indigo-50 text-indigo-600' },
                    { title: 'Hiệu suất nhân viên', desc: 'Theo dõi KPI & tiến độ', page: 'hsnv', icon: Users, color: 'bg-amber-50 text-amber-600' },
                ];
                const recentAppointments = [
                    { time: '09:00', customer: 'Phạm Thị Lan', service: 'Cạo vôi & Đánh bóng răng', dentist: 'BS. Nguyễn Minh Hoàng', status: 'Hoàn thành', badge: 'bg-emerald-50 text-emerald-700' },
                    { time: '10:30', customer: 'Nguyễn Văn Hùng', service: 'Tẩy trắng răng Laser', dentist: 'BS. Trần Thảo Vy', status: 'Đang khám', badge: 'bg-blue-50 text-blue-700' },
                    { time: '14:00', customer: 'Trần Minh Anh', service: 'Nhổ răng khôn không đau', dentist: 'BS. Lê Quốc Bảo', status: 'Chờ khám', badge: 'bg-amber-50 text-amber-700' },
                ];
                return (
                    <div className="w-full space-y-5">
                        {/* Welcome Header */}
                        <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-50 to-blue-50 border border-cyan-100 flex items-center justify-center p-2 flex-shrink-0">
                                    <motion.img src="/tooth.png" alt="tooth" className="w-full h-full object-contain" />
                                </div>
                                <div>
                                    <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
                                        Tổng quan phòng khám
                                    </h1>
                                    <p className="text-slate-500 text-sm mt-0.5">
                                        Chào mừng quay trở lại hệ thống quản lý Nha Khoa CRM
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => navigateTo('themLH')}
                                className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors shadow-sm self-start sm:self-auto"
                            >
                                <Calendar className="w-4 h-4" />
                                + Đặt lịch nhanh
                            </button>
                        </div>

                        {/* 4 Overview KPIs */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Lịch hẹn hôm nay</p>
                                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">12</p>
                                    <p className="text-xs text-emerald-600 font-medium mt-1">3 đang chờ khám</p>
                                </div>
                                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                                    <Calendar className="w-5 h-5" />
                                </div>
                            </div>
                            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Dịch vụ hoạt động</p>
                                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">8</p>
                                    <p className="text-xs text-slate-400 mt-1">Đang cung cấp</p>
                                </div>
                                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                                    <Stethoscope className="w-5 h-5" />
                                </div>
                            </div>
                            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Nhân sự trực</p>
                                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">6</p>
                                    <p className="text-xs text-slate-400 mt-1">3 nha sĩ • 3 hỗ trợ</p>
                                </div>
                                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                    <Users className="w-5 h-5" />
                                </div>
                            </div>
                            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Doanh thu tháng</p>
                                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">26.050.000 đ</p>
                                    <p className="text-xs text-emerald-600 font-medium mt-1">↑ 12.5% so với tháng trước</p>
                                </div>
                                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                                    <Wallet className="w-5 h-5" />
                                </div>
                            </div>
                        </div>

                        {/* Quick Actions & Today Schedule */}
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                            {/* Quick Actions */}
                            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                                <h2 className="text-base font-semibold text-slate-900 mb-1">Truy cập nhanh</h2>
                                <p className="text-xs text-slate-500 mb-4">Chuyển nhanh đến các phân hệ thường dùng</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {quickLinks.map((item) => {
                                        const Icon = item.icon;
                                        return (
                                            <button
                                                key={item.page}
                                                type="button"
                                                onClick={() => navigateTo(item.page)}
                                                className="group text-left p-4 rounded-xl border border-slate-200/80 hover:border-blue-200 hover:bg-slate-50/70 transition-all flex items-start justify-between gap-3"
                                            >
                                                <div className="flex items-start gap-3">
                                                    <div className={`w-9 h-9 rounded-lg ${item.color} flex items-center justify-center flex-shrink-0`}>
                                                        <Icon className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-semibold text-slate-800 group-hover:text-blue-600 transition-colors">{item.title}</p>
                                                        <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                                                    </div>
                                                </div>
                                                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 mt-1 flex-shrink-0 transition-colors" />
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Recent Appointments */}
                            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                                <div className="flex items-center justify-between mb-4">
                                    <div>
                                        <h2 className="text-base font-semibold text-slate-900">Lịch hẹn nổi bật</h2>
                                        <p className="text-xs text-slate-500 mt-0.5">Danh sách ca khám trong ngày</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => navigateTo('lichTrongNgay')}
                                        className="text-xs font-medium text-blue-600 hover:text-blue-700"
                                    >
                                        Xem tất cả →
                                    </button>
                                </div>
                                <div className="divide-y divide-slate-100">
                                    {recentAppointments.map((appt, idx) => (
                                        <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold tabular-nums flex-shrink-0">
                                                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                                                    {appt.time}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium text-slate-800 truncate">{appt.customer}</p>
                                                    <p className="text-xs text-slate-500 truncate">{appt.service} • {appt.dentist}</p>
                                                </div>
                                            </div>
                                            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium flex-shrink-0 ${appt.badge}`}>
                                                {appt.status}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {currentPage === 'hsnv' && <HieuSuatNV />}
            {currentPage === 'tktc' && <ThongKeTC />}
            {currentPage === 'dichvutk' && <DichVuTK />}

            {/* Nhan vien */}
            {currentPage === 'themNV' && <PersonalProfilePage />}
            {currentPage === 'danhsachNV' && <EmployeeList />}
            {currentPage === 'danhsachTaiKhoanNV' && <StaffAccounts />}
            {currentPage === 'phancongNV' && <DentalStaffAssignment />}
            {currentPage === 'lichNV' && <AssignmentSchedule />}

            {/* Khach hang */}
            {currentPage === 'themKH' && <CustomerFormPage />}
            {currentPage === "danhsachKH" && <CustomerList />}
            {currentPage === "nguoigt" && <ReferrerPage />}


            {/* Dịch vụ */}
            {currentPage === 'them' && ''}
            {currentPage === 'drugs' && <DrugList />}
            {currentPage === 'prescription' && <PrescriptionPage />}
            {currentPage === 'serviceDental' && <ServicePage />}
            {currentPage === 'prescriptionlist' && <PrescriptionListPage />}
            {currentPage === 'paymentlist' && <PaymentList />}

            {/* Lịch hẹn */}
            {currentPage === 'themLH' && <AppointmentPage />}
            {currentPage === 'danhsachLH' && <AppointmentList />}
            {currentPage === 'lichTrongNgay' && <DailySchedulePage />}
            {currentPage === 'lichTuVan' && <Consultation /> }
            {currentPage === 'lichTheoBacSi' && <DentalAppointmentSchedule />}

            {/* Thẻ + ưu đãi */}
            {currentPage === 'danhsachThe' && <DiscountsPage />}

            {/* Tích hợp */}
            {currentPage === 'prescriptionsample' && <PrescriptionSamplePage />}
            {currentPage === 'branchs' && <BranchList />}

            {/* Kho */}
            {currentPage === 'supplier' && <SupplierList />}
         

            {/* Sản phẩm */}
            {currentPage === 'themSP' && <ProductAdd />}
            {currentPage === 'danhsachSP' && <ProductList />}


            {/* Lịch sử */}
            {currentPage === 'lsdv' && <ServicePaymentHistory />}
            {currentPage === "lsdh" && <OrderPaymentHistory />}
        </div>
    );
}

export default Details;
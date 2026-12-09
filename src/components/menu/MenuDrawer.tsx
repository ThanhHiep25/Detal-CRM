import React, { useState, useEffect } from 'react';
import {
    Menu, Dashboard,
    History,
    // ShoppingBagOutlined,
    DataObject,
    //SentimentSatisfiedAlt,
    SettingsOutlined,
    InventoryOutlined,
    SpaOutlined,
    DashboardOutlined,
    PeopleOutline,
    NaturePeopleOutlined,
    //CreditCardOutlined,
    PendingActionsOutlined,
    ArticleOutlined,
    PaymentOutlined,
    ConfirmationNumberOutlined
} from '@mui/icons-material';
import Details from '../home/Details';
import { ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type MenuSubItem = {
    name: string;
    page: string;
    index: number;
    roles?: string[];
};

type MenuItem = {
    name: string;
    icon: typeof Dashboard;
    id: string;
    subItems?: MenuSubItem[];
    roles?: string[];
};

const menuItems: MenuItem[] = [
    {
        name: 'Thống kê',
        icon: DashboardOutlined,
        id: 'dashboard',
        subItems: [
            // { name: 'Tài chính', page: 'tktc', index: 1 },
            { name: 'Dịch vụ', page: 'dichvutk', index: 2 },
            { name: 'Hiệu suất nhân viên', page: 'hsnv', index: 101 },
        ],
        roles: ['ROLE_ADMIN']
    },
    {
        name: 'Dịch Vụ',
        icon: SpaOutlined,
        id: 'services',
        subItems: [
            //{ name: 'Tạo dịch vụ', page: 'addServiceDental', index: 13 },
            { name: 'Danh sách dịch vụ', page: 'serviceDental', index: 14 },
        ]
        ,
        roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_RECEPTIONIST']
    },
    {
        name: 'Lịch Hẹn',
        icon: PendingActionsOutlined,
        id: 'appointments',
        subItems: [
            { name: 'Đặt lịch hẹn', page: 'themLH', index: 18, roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
            { name: 'Lịch hẹn trong ngày', page: 'lichTrongNgay', index: 19, roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
            // { name: 'Lịch hẹn theo ngày', page: 'lichTrongThang', index: 20 },
            { name: 'Lịch hẹn theo bác sĩ', page: 'lichTheoBacSi', index: 21, roles: ['ROLE_DENTIST', 'ROLE_ADMIN', 'ROLE_MANAGER'] },
            { name: 'Danh sách lịch hẹn', page: 'danhsachLH', index: 22, roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_RECEPTIONIST'] },
            { name: 'Danh sách lịch tư vấn ', page: 'lichTuVan', index: 39, roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_RECEPTIONIST'] },   
        ]
        ,
        //roles: ['ROLE_ADMIN', 'ROLE_DENTIST']
    },
    {
        name: 'Khách Hàng',
        icon: NaturePeopleOutlined,
        id: 'customers',
        subItems: [
            { name: 'Tạo mới', page: 'themKH', index: 10 },
            { name: 'Danh sách', page: 'danhsachKH', index: 11 },
            { name: 'Người giới thiệu', page: 'nguoigt', index: 12 },
        ],
        roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_RECEPTIONIST']
    },
    {
        name: 'Nhân Viên & Tài Khoản',
        icon: PeopleOutline,
        id: 'employees',
        subItems: [
            { name: 'Thêm nhân viên mới', page: 'themNV', index: 3, roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_HR', 'ROLE_ACCOUNTANT'] },
            { name: 'Danh sách nhân viên', page: 'danhsachNV', index: 4, roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_HR', 'ROLE_ACCOUNTANT'] },
            { name: 'Danh sách tài khoản', page: 'danhsachTaiKhoanNV', index: 5, roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_HR', 'ROLE_ACCOUNTANT'] },
            { name: 'Phân công nhân viên', page: 'phancongNV', index: 6, roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_HR', 'ROLE_ACCOUNTANT'] },
            { name: 'Lịch làm việc', page: 'lichNV', index: 7, roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_RECEPTIONIST', 'ROLE_DENTIST', 'ROLE_ACCOUNTANT', 'ROLE_MANAGER', 'ROLE_HR'] },
            // { name: 'Bảng lương', page: 'bangluong', index: 8, roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_HR', 'ROLE_ACCOUNTANT'] },
            //  { name: 'Phân quyền', page: 'phanquyen', index: 9, roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_HR', 'ROLE_ACCOUNTANT'] },
        ],
    },


    {
        name: 'Quản lý mã giảm giá',
        icon: ConfirmationNumberOutlined,
        id: 'groups',
        subItems: [
            //{ name: 'Tạo mới', page: 'themNhomThe', index: 16 },
            { name: 'Danh sách thẻ', page: 'danhsachThe', index: 17 },
        ]
        ,
        roles: ['ROLE_ADMIN', 'ROLE_MANAGER']
    },
    {
        name: 'Tích Hợp & Mẫu',
        icon: DataObject,
        id: 'integrations',
        subItems: [
            { name: 'Danh sách đơn thuốc mẫu', page: 'prescriptionsample', index: 29, roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_DENTIST'] },
            { name: 'Danh sách chi nhánh', page: 'branchs', index: 38, roles: ['ROLE_ADMIN', 'ROLE_MANAGER'] },
        ],
       
    },

    {
        name: 'Quản lý đơn thuốc',
        icon: ArticleOutlined,
        id: 'medicalrecords',
        subItems: [
            { name: 'Danh sách thuốc', page: 'drugs', index: 15 , roles: ['ROLE_ADMIN', 'ROLE_MANAGER','ROLE_DENTIST']},
            { name: 'Đơn thuốc', page: 'prescription', index: 40, roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_DENTIST'] },
            { name: 'Danh sách đơn thuốc', page: 'prescriptionlist', index: 41, roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_RECEPTIONIST'] },
        ]
    },
    {
        name: 'Quản lý thanh toán',
        icon: PaymentOutlined,
        id: 'paymentmanagement',
        subItems: [
            { name: 'Danh sách thanh toán tổng hợp', page: 'paymentlist', index: 42 },
        ],
        roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_RECEPTIONIST']
    },
    {
        name: 'Kho lưu trữ & Nhà cung cấp',
        icon: InventoryOutlined,
        id: 'products',
        subItems: [
            //{ name: 'Tạo sản phẩm', page: 'themSP', index: 23 },
            // { name: 'Danh sách kho', page: 'danhsachSP', index: 24 },
            { name: 'Danh sách nhà cung cấp', page: 'supplier', index: 25 },
            //{ name: 'Danh sách nhập kho', page: 'danhsachnhapkho', index: 26 },
        ],
        roles: ['ROLE_ADMIN', 'ROLE_MANAGER']
    },
    // {
    //     name: 'Marketing',
    //     icon: ShoppingBagOutlined,
    //     id: 'orders',
    //     subItems: [
    //         { name: 'Giỏ hàng', page: 'themDH', index: 27 },
    //         { name: 'Danh sách đơn hàng', page: 'danhsachDH', index: 28 },
    //     ],
    //     roles: ['ROLE_ADMIN', 'ROLE_MANAGER']
    // },

    // {
    //     name: 'Labo',
    //     icon: SentimentSatisfiedAlt,
    //     id: 'labo',
    //     subItems: [
    //         { name: 'Danh sách Labo', page: 'danhsachLabo', index: 30 },
    //     ],
    //     roles: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_DENTIST']

    // },

    {
        name: 'Báo Cáo & Lịch Sử',
        icon: History,
        id: 'history',
        subItems: [
            { name: 'Thanh toán dịch vụ', page: 'lsdv', index: 31 },
            { name: 'Thanh toán đơn hàng', page: 'lsdh', index: 32 },
        ],
        roles: ['ssss']
    },
    {
        name: 'Cài đặt',
        icon: SettingsOutlined,
        id: 'settings',
        subItems: [
            { name: 'Cài đặt chung', page: '/settings', index: 33 },
            { name: 'Thông tin phòng khám', page: '/dental-info', index: 34, roles: ['ROLE_ADMIN'] },
        ]
    }
];

const MenuDrawer: React.FC = () => {
    const navigate = useNavigate();
    const [activeIndex, setActiveIndex] = useState<number | null>(null);
    // Lấy toàn bộ thông tin user từ localStorage và chuẩn hóa role thành mảng
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const userRoles: string[] = Array.isArray(user?.role) ? user.role : (user?.role ? [user.role] : []);

    const [currentPage, setCurrentPage] = useState<string>(() => {
        return localStorage.getItem('currentPage') || 'home';
    });
    const [drawerOpen, setDrawerOpen] = useState<boolean>(() =>
        typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
    );
    const [open, setOpen] = useState<{ [key: string]: boolean }>({});

    // Listen for mobile menu toggle from header Bar
    useEffect(() => {
        const onToggle = () => setDrawerOpen(prev => !prev);
        window.addEventListener('app:toggle-menu', onToggle);
        return () => window.removeEventListener('app:toggle-menu', onToggle);
    }, []);

    // Listen for in-app navigation events (dispatched by appointment items)
    useEffect(() => {
        const handler = (e: Event) => {
            try {
                const detail = (e as CustomEvent).detail || {};
                const page = detail.page as string | undefined;
                const appointmentId = detail.appointmentId;
                if (page) {
                    setCurrentPage(page);
                    setActiveIndex(null);
                    localStorage.setItem('currentPage', page);
                    if (appointmentId != null) {
                        localStorage.setItem('prescriptionAppointmentId', String(appointmentId));
                    }
                }
            } catch {
                // ignore malformed events
            }
        };
        window.addEventListener('app:navigate', handler as EventListener);
        return () => window.removeEventListener('app:navigate', handler as EventListener);
    }, []);


    const handleToggle = (menuId: string) => {
        if (!drawerOpen) {
            setDrawerOpen(true);
            setOpen(prevState => ({ ...prevState, [menuId]: true }));
            return;
        }
        setOpen(prevState => ({ ...prevState, [menuId]: !prevState[menuId] }));
    };

    const toggleDrawer = () => setDrawerOpen(prev => !prev);
    const handleNavigation = (page: string, index: number) => {
        if (window.innerWidth < 768) {
            setDrawerOpen(false);
        }
        if (page.startsWith('/')) {
            navigate(page);
            return;
        }
        setCurrentPage(page);
        setActiveIndex(index);
        localStorage.setItem('currentPage', page);
    };

    return (
        <div className="relative flex flex-1 min-h-0 w-full overflow-hidden dark:bg-gray-900 bg-gray-100 text-gray-900 dark:text-white">
            {/* Mobile backdrop */}
            {drawerOpen && (
                <div
                    onClick={() => setDrawerOpen(false)}
                    className="fixed inset-0 top-14 bg-black/40 backdrop-blur-[1px] z-30 md:hidden"
                    aria-hidden="true"
                />
            )}

            {/* Sidebar: slide-over on mobile, collapsible rail on tablet/desktop */}
            <aside
                className={`flex flex-col flex-shrink-0 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transition-all duration-300 ease-in-out
                    fixed top-14 bottom-0 left-0 z-40 md:static md:top-auto md:bottom-auto md:h-full md:z-20
                    ${drawerOpen
                        ? 'translate-x-0 w-72 max-w-[85vw] md:w-64 lg:w-72'
                        : '-translate-x-full w-72 md:translate-x-0 md:w-16'
                    }`}
            >
                <div className={`flex items-center ${drawerOpen ? 'justify-between px-4' : 'justify-center px-2'} py-3 border-b border-gray-100 dark:border-gray-700/60 flex-shrink-0`}>
                    {drawerOpen && (
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                            Danh mục
                        </span>
                    )}
                    <button
                        onClick={toggleDrawer}
                        aria-label={drawerOpen ? "Thu gọn menu" : "Mở rộng menu"}
                        title={drawerOpen ? "Thu gọn menu" : "Mở rộng menu"}
                        className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                        {drawerOpen ? <Menu className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                    </button>
                </div>

                <nav className={`flex-1 min-h-0 overflow-y-auto ${drawerOpen ? 'p-3' : 'p-2'} space-y-1`}>
                    {menuItems.map(menuItem => {
                        // Kiểm tra quyền của người dùng cho menu chính (nếu có roles, yêu cầu ít nhất 1 role trùng)
                        if (menuItem.roles && menuItem.roles.length > 0) {
                            const allowed = userRoles.some(r => menuItem.roles!.includes(r));
                            if (!allowed) return null;
                        }

                        const IconComponent = menuItem.icon;
                        const isOpen = open[menuItem.id];

                        return (
                            <div key={menuItem.id} className='text-sm'>
                                <button
                                    onClick={() => handleToggle(menuItem.id)}
                                    title={!drawerOpen ? menuItem.name : undefined}
                                    className={`flex items-center w-full rounded-lg font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700/70 transition-colors ${
                                        drawerOpen ? 'justify-between px-3 py-2.5' : 'justify-center p-2.5'
                                    }`}
                                >
                                    <span className="flex items-center min-w-0">
                                        <IconComponent className={`w-5 h-5 flex-shrink-0 transition-colors ${isOpen ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-gray-400'}`} />
                                        {drawerOpen && <span className="ml-3 truncate">{menuItem.name}</span>}
                                    </span>
                                    {drawerOpen && (
                                        <ChevronRight
                                            className={`w-4 h-4 flex-shrink-0 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`}
                                        />
                                    )}
                                </button>
                                {drawerOpen && isOpen && (
                                    <div className="ml-4 mt-1 pl-3 py-1 border-l-2 border-blue-400/70 space-y-0.5">
                                        {menuItem.subItems?.map(subItem => {
                                            // Kiểm tra quyền của người dùng cho từng subItem (nhận cả array hoặc string từ user)
                                            if (subItem.roles && subItem.roles.length > 0) {
                                                const allowedSub = userRoles.some(r => subItem.roles!.includes(r));
                                                if (!allowedSub) return null;
                                            }
                                            return (
                                                <button
                                                    key={subItem.index}
                                                    className={`block w-full px-3 py-2 text-left rounded-lg text-sm transition-colors ${
                                                        activeIndex === subItem.index
                                                            ? "bg-blue-50 text-blue-700 font-semibold dark:bg-blue-950/60 dark:text-blue-300"
                                                            : "text-slate-600 dark:text-gray-300 hover:bg-slate-100/80 dark:hover:bg-gray-700/60"
                                                    }`}
                                                    onClick={() => handleNavigation(subItem.page, subItem.index)}
                                                >
                                                    {subItem.name}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </nav>
            </aside>

            {/* Main Content */}
            <main className="flex-1 min-w-0 h-full overflow-hidden">
                <Details currentPage={currentPage} />
            </main>
        </div>
    );
};

export default MenuDrawer;
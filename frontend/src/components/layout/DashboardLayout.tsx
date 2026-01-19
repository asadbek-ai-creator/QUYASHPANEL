import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  FolderKanban,
  Warehouse,
  Truck,
  Receipt,
  ClipboardList,
  Users,
  BarChart3,
  LogOut,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { cn } from '../../lib/utils';
import type { UserRole } from '../../types/auth';

// Navigation item type
interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
}

// All navigation items
const allNavigation: NavItem[] = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'Projects', href: '/projects', icon: FolderKanban },
  { name: 'Warehouse', href: '/warehouse', icon: Warehouse },
  { name: 'Deliveries', href: '/deliveries', icon: Truck },
  { name: 'Expenses', href: '/expenses', icon: Receipt },
  { name: 'Supply Orders', href: '/supply-orders', icon: ClipboardList },
  { name: 'Users', href: '/users', icon: Users },
  { name: 'Reports', href: '/reports', icon: BarChart3 },
];

// Role-based navigation permissions
const rolePermissions: Record<UserRole, string[]> = {
  founder: ['Dashboard', 'Projects', 'Warehouse', 'Deliveries', 'Expenses', 'Supply Orders', 'Users', 'Reports'],
  director: ['Dashboard', 'Projects', 'Warehouse', 'Deliveries', 'Expenses', 'Supply Orders', 'Users', 'Reports'],
  sales: ['Dashboard', 'Projects'],
  warehouse: ['Dashboard', 'Warehouse', 'Deliveries'],
  procurement: ['Dashboard', 'Supply Orders', 'Warehouse'],
  logistics: ['Dashboard', 'Deliveries', 'Supply Orders'],
  cash: ['Dashboard', 'Expenses', 'Supply Orders'],
  brigadier: ['Dashboard', 'Projects', 'Expenses'],
  accounting: ['Dashboard', 'Expenses', 'Supply Orders', 'Reports'],
};

// Get navigation items for a specific role
function getNavigationForRole(role: UserRole | null): NavItem[] {
  if (!role) return [];
  const allowedItems = rolePermissions[role] || [];
  return allNavigation.filter((item) => allowedItems.includes(item.name));
}

export function DashboardLayout() {
  const navigate = useNavigate();
  const { user, logout, role } = useAuthStore();

  // Get navigation items based on user role
  const navigation = getNavigationForRole(role);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 w-64 bg-gray-900">
        <div className="flex h-16 items-center justify-center border-b border-gray-800">
          <h1 className="text-xl font-bold text-white">Solar CRM</h1>
        </div>

        <nav className="mt-6 px-3">
          <ul className="space-y-1">
            {navigation.map((item) => (
              <li key={item.name}>
                <NavLink
                  to={item.href}
                  end={item.href === '/'}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-gray-800 text-white'
                        : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                    )
                  }
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      {/* Main content */}
      <div className="pl-64">
        {/* Header */}
        <header className="sticky top-0 z-10 h-16 bg-white border-b border-gray-200 shadow-sm">
          <div className="flex h-full items-center justify-between px-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Welcome back!</h2>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
              </div>

              <button
                onClick={handleLogout}
                className={cn(
                  'flex items-center gap-2 px-3 py-1.5 text-sm font-medium',
                  'text-gray-700 hover:text-gray-900',
                  'border border-gray-300 rounded-md hover:bg-gray-50 transition-colors'
                )}
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

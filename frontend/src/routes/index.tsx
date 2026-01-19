import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import {
  LoginPage,
  DashboardPage,
  UsersPage,
  ReportsPage,
  UnauthorizedPage,
} from '../pages';
import { ProjectsPage, ProjectDetailsPage } from '../features/projects';
import { WarehousePage } from '../features/warehouse';
import { DeliveriesPage } from '../features/logistics';
import { SupplyOrdersPage } from '../features/supply';
import { ExpensesPage } from '../features/expenses';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/unauthorized',
    element: <UnauthorizedPage />,
  },
  {
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/projects', element: <ProjectsPage /> },
      { path: '/projects/:id', element: <ProjectDetailsPage /> },
      { path: '/warehouse', element: <WarehousePage /> },
      { path: '/deliveries', element: <DeliveriesPage /> },
      { path: '/expenses', element: <ExpensesPage /> },
      { path: '/supply-orders', element: <SupplyOrdersPage /> },
      { path: '/users', element: <UsersPage /> },
      { path: '/reports', element: <ReportsPage /> },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);

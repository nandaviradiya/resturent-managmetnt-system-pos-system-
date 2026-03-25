import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/authStore';
import LoginPage from './modules/auth/LoginPage';
import Dashboard from './modules/dashboard/Dashboard';
import SharedTableView from './modules/restaurant/SharedTableView';
import KitchenView from './modules/restaurant/KitchenView';
import CashierDashboard from './modules/cashier/CashierDashboard';
import CashierPnLDashboard from './modules/cashier/CashierPnLDashboard';
import InventoryDashboard from './modules/inventory/InventoryDashboard';
import ProductManagement from './modules/inventory/ProductManagement';
import MenuManagement from './modules/inventory/MenuManagement';
import ReportsPage from './modules/reports/ReportsPage';
import ProfitDashboard from './modules/profits/ProfitDashboard';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    return isAuthenticated ? children : <Navigate to="/" replace />;
};

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<LoginPage />} />
                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/restaurant"
                    element={
                        <ProtectedRoute>
                            <SharedTableView />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/kitchen"
                    element={
                        <ProtectedRoute>
                            <KitchenView />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/retail"
                    element={
                        <ProtectedRoute>
                            <CashierDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/cashier-pnl"
                    element={
                        <ProtectedRoute>
                            <CashierPnLDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/inventory"
                    element={
                        <ProtectedRoute>
                            <InventoryDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/products"
                    element={
                        <ProtectedRoute>
                            <ProductManagement />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/reports"
                    element={
                        <ProtectedRoute>
                            <ReportsPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/menu-management"
                    element={
                        <ProtectedRoute>
                            <MenuManagement />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/profits"
                    element={
                        <ProtectedRoute>
                            <ProfitDashboard />
                        </ProtectedRoute>
                    }
                />
            </Routes>
        </BrowserRouter>
    );
}

export default App;

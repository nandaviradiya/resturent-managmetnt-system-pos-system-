// Shared TypeScript types and interfaces

export enum UserRole {
  ADMIN = 'admin',
  MANAGER = 'manager',
  CASHIER = 'cashier',
  WAITER = 'waiter'
}

export enum TableStatus {
  AVAILABLE = 'available',
  OCCUPIED = 'occupied',
  RESERVED = 'reserved',
  CLEANING = 'cleaning'
}

export enum OrderStatus {
  PENDING = 'pending',
  PREPARING = 'preparing',
  READY = 'ready',
  SERVED = 'served',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export enum PaymentMethod {
  CASH = 'cash',
  CARD = 'card',
  SPLIT = 'split'
}

export enum PaymentStatus {
  PENDING = 'pending',
  PARTIAL = 'partial',
  COMPLETED = 'completed',
  REFUNDED = 'refunded'
}

export enum SyncStatus {
  PENDING = 'pending',
  SYNCED = 'synced',
  FAILED = 'failed'
}

export interface User {
  id: string;
  username: string;
  password_hash: string;
  role: UserRole;
  full_name: string;
  created_at: string;
  updated_at: string;
}

export interface Table {
  id: string;
  table_number: string;
  capacity: number;
  status: TableStatus;
  current_order_id?: string;
  x_position?: number;
  y_position?: number;
  created_at: string;
  updated_at: string;
  sync_status: SyncStatus;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode?: string;
  category: string;
  price: number;
  cost: number;
  stock_quantity: number;
  unit: string;
  is_weight_based: boolean;
  created_at: string;
  updated_at: string;
  sync_status: SyncStatus;
}

export interface Order {
  id: string;
  order_number: string;
  type: 'restaurant' | 'retail';
  table_id?: string;
  user_id: string;
  status: OrderStatus;
  subtotal: number;
  tax: number;
  total: number;
  payment_status: PaymentStatus;
  created_at: string;
  updated_at: string;
  sync_status: SyncStatus;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  notes?: string;
  created_at: string;
}

export interface Payment {
  id: string;
  order_id: string;
  method: PaymentMethod;
  amount: number;
  reference?: string;
  created_at: string;
  sync_status: SyncStatus;
}

export interface InventoryTransaction {
  id: string;
  product_id: string;
  type: 'in' | 'out' | 'adjustment';
  quantity: number;
  reason: string;
  reference_id?: string;
  user_id: string;
  created_at: string;
  sync_status: SyncStatus;
}

export interface SyncRecord {
  id: string;
  table_name: string;
  record_id: string;
  operation: 'insert' | 'update' | 'delete';
  data: any;
  status: SyncStatus;
  error_message?: string;
  created_at: string;
  synced_at?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: Omit<User, 'password_hash'>;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface ReportFilter {
  start_date?: string;
  end_date?: string;
  type?: 'sales' | 'inventory' | 'tax';
  format?: 'csv' | 'pdf';
}

export interface SalesReport {
  period: string;
  total_sales: number;
  total_orders: number;
  restaurant_sales: number;
  retail_sales: number;
  payment_breakdown: {
    cash: number;
    card: number;
  };
  top_products: Array<{
    product_name: string;
    quantity_sold: number;
    revenue: number;
  }>;
}

export interface InventoryReport {
  total_products: number;
  total_value: number;
  low_stock_items: Array<{
    product_name: string;
    current_stock: number;
    reorder_level: number;
  }>;
  stock_movements: Array<{
    product_name: string;
    in: number;
    out: number;
    balance: number;
  }>;
}

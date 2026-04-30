// models/index.ts — All frontend models

// ── Auth ──────────────────────────────────────────────────
export interface AuthResponse {
  token: string;
  email: string;
  fullName: string;
  role: 'Admin' | 'Customer' | 'Supplier' | string;
  accountType: 'admin' | 'customer' | 'supplier' | string;
  storeName?: string | null;
  storePhone?: string | null;
  wilaya?: string | null;
  market?: string | null;
  address?: string | null;
  storeDescription?: string | null;
  logoUrl?: string | null;
  isVerifiedSupplier?: boolean;
}

export interface User {
  token: string;
  email: string;
  fullName: string;
  role: 'Admin' | 'Customer' | 'Supplier' | string;
  accountType: 'admin' | 'customer' | 'supplier' | string;
  storeName?: string | null;
  storePhone?: string | null;
  wilaya?: string | null;
  market?: string | null;
  address?: string | null;
  storeDescription?: string | null;
  logoUrl?: string | null;
  isVerifiedSupplier?: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  accountType: 'customer' | 'supplier';
  storeName?: string;
  storePhone?: string;
  wilaya?: string;
  market?: string;
  address?: string;
  storeDescription?: string;
  logoUrl?: string;
}

export interface UpdateSupplierProfileRequest {
  fullName: string;
  storeName: string;
  storePhone?: string | null;
  wilaya?: string | null;
  market?: string | null;
  address?: string | null;
  storeDescription?: string | null;
  logoUrl?: string | null;
}

export interface SupplierProfileResponse {
  email: string;
  fullName: string;
  accountType: string;
  storeName?: string | null;
  storePhone?: string | null;
  wilaya?: string | null;
  market?: string | null;
  address?: string | null;
  storeDescription?: string | null;
  logoUrl?: string | null;
  isVerifiedSupplier?: boolean;
}

// ── Product ───────────────────────────────────────────────
export interface Product {
  id: number;
  name: string;
  description: string;
  brand: string;
  category: string;
  price: number;
  stockQuantity: number;
  imageUrl: string;
}

// ── Order ─────────────────────────────────────────────────
export interface OrderItem {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: number;
  userId: string;
  orderDate: string;
  totalAmount: number;
  status: string;
  items: OrderItem[];
}
// ── Payment ───────────────────────────────────────────────
export type PaymentMethod = 'Edahabia' | 'CCP' | 'CashOnDelivery';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed';

export interface Payment {
  id: number;
  orderId: number;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionRef?: string | null;
  createdAt: string;
  paidAt?: string | null;
}

export interface CreatePaymentRequest {
  method: PaymentMethod;
}

// ── Supplier Profile ──────────────────────────────────────
export interface SupplierProfile {
  fullName: string;
  email: string;
  accountType: string;
  storeName?: string | null;
  storePhone?: string | null;
  wilaya?: string | null;
  market?: string | null;
  address?: string | null;
  storeDescription?: string | null;
  logoUrl?: string | null;
  isVerifiedSupplier?: boolean;
}
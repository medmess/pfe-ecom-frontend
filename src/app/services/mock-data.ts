// services/mock-data.ts
import { Product, Order } from '../models/index';

export const MOCK_PRODUCTS: Product[] = [
  { id: 1, name: 'RTX 4070 Super', description: 'NVIDIA GeForce RTX 4070 Super 12GB GDDR6X, ray tracing, DLSS 3', brand: 'NVIDIA', category: 'GPU', price: 95000, stockQuantity: 5, imageUrl: 'https://placehold.co/300x200?text=RTX+4070' },
  { id: 2, name: 'Intel Core i9-13900K', description: 'Intel Core i9 13900K 24 cores, 5.8GHz boost, LGA1700', brand: 'Intel', category: 'CPU', price: 75000, stockQuantity: 8, imageUrl: 'https://placehold.co/300x200?text=i9-13900K' },
  { id: 3, name: 'Samsung 970 EVO 1TB', description: 'NVMe SSD M.2 1TB, 3500MB/s read speed', brand: 'Samsung', category: 'Storage', price: 18000, stockQuantity: 20, imageUrl: 'https://placehold.co/300x200?text=970+EVO' },
  { id: 4, name: 'Corsair Vengeance 32GB', description: 'DDR5 6000MHz CL36, dual channel kit', brand: 'Corsair', category: 'RAM', price: 22000, stockQuantity: 15, imageUrl: 'https://placehold.co/300x200?text=Vengeance' },
  { id: 5, name: 'ASUS ROG Strix Z790', description: 'ATX motherboard, LGA1700, DDR5, PCIe 5.0', brand: 'ASUS', category: 'Motherboard', price: 45000, stockQuantity: 6, imageUrl: 'https://placehold.co/300x200?text=Z790' },
];

export const MOCK_ORDERS: Order[] = [
  {
    id: 1, userId: 'user-001', orderDate: '2026-04-01',
    totalAmount: 170000, status: 'Delivered',
    items: [
      { productId: 1, productName: 'RTX 4070 Super',       quantity: 1, unitPrice: 95000 },
      { productId: 4, productName: 'Corsair Vengeance 32GB', quantity: 1, unitPrice: 22000 },
    ]
  },
  {
    id: 2, userId: 'user-002', orderDate: '2026-04-05',
    totalAmount: 75000, status: 'Processing',
    items: [{ productId: 2, productName: 'Intel Core i9-13900K', quantity: 1, unitPrice: 75000 }]
  },
  {
    id: 3, userId: 'user-003', orderDate: '2026-04-10',
    totalAmount: 36000, status: 'Pending',
    items: [{ productId: 3, productName: 'Samsung 970 EVO 1TB', quantity: 2, unitPrice: 18000 }]
  },
];

// ── لا توجد MOCK_USERS — المستخدمون يُحمَّلون من الـ backend فقط ──────────────
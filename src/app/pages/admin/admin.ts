import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { NavbarComponent } from '../navbar/navbar';
import { environment } from '../../../environments/environment';

interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  accountType: string;
  storeName?: string | null;
  wilaya?: string | null;
  market?: string | null;
  address?: string | null;
}

interface ProductDto {
  id: number;
  name: string;
  description?: string | null;
  brand?: string | null;
  category?: string | null;
  price: number;
  stockQuantity: number;
  imageUrl?: string | null;
}

interface OrderItemDto {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
}

interface OrderDto {
  id: number;
  userId: string;
  orderDate: string;
  totalAmount: number;
  status: string;
  items: OrderItemDto[];
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, RouterModule, NavbarComponent],
  templateUrl: './admin.html',
  styleUrls: ['./admin.css']
})
export class AdminComponent implements OnInit {
  users: AdminUser[] = [];
  products: ProductDto[] = [];
  orders: OrderDto[] = [];

  isLoading = false;
  errorMsg = '';

  stats = {
    users: 0,
    admins: 0,
    suppliers: 0,
    customers: 0,
    products: 0,
    orders: 0,
    revenue: 0,
    pending: 0,
    processing: 0,
    delivered: 0,
    cancelled: 0,
    lowStock: 0
  };

  recentOrders: OrderDto[] = [];
  lowStockProducts: ProductDto[] = [];

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading = true;
    this.errorMsg = '';

    forkJoin({
      users: this.http.get<AdminUser[]>(`${environment.apiUrl}/Admin/users`),
      products: this.http.get<ProductDto[]>(`${environment.apiUrl}/Products/mine`),
      orders: this.http.get<OrderDto[]>(`${environment.apiUrl}/Orders`)
    }).subscribe({
      next: ({ users, products, orders }) => {
        this.users = Array.isArray(users) ? users : [];
        this.products = Array.isArray(products) ? products : [];
        this.orders = [...(Array.isArray(orders) ? orders : [])].sort(
          (a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()
        );

        this.computeStats();

        this.recentOrders = this.orders.slice(0, 5);

        this.lowStockProducts = [...this.products]
          .filter(p => (p.stockQuantity ?? 0) <= 5)
          .sort((a, b) => (a.stockQuantity ?? 0) - (b.stockQuantity ?? 0))
          .slice(0, 5);

        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMsg = err?.error?.message || 'Failed to load dashboard data.';
        this.cdr.detectChanges();
      }
    });
  }

  computeStats(): void {
    const roleOf = (u: AdminUser) => (u.accountType || '').toLowerCase();
    const statusOf = (o: OrderDto) => (o.status || '').toLowerCase();

    this.stats.users = this.users.length;
    this.stats.admins = this.users.filter(u => roleOf(u) === 'admin').length;
    this.stats.suppliers = this.users.filter(u => roleOf(u) === 'supplier').length;
    this.stats.customers = this.users.filter(u => roleOf(u) === 'customer').length;
    this.stats.products = this.products.length;
    this.stats.orders = this.orders.length;
    this.stats.revenue = this.orders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);
    this.stats.pending = this.orders.filter(o => statusOf(o) === 'pending').length;
    this.stats.processing = this.orders.filter(o => statusOf(o) === 'processing').length;
    this.stats.delivered = this.orders.filter(o => statusOf(o) === 'delivered').length;
    this.stats.cancelled = this.orders.filter(o => statusOf(o) === 'cancelled').length;
    this.stats.lowStock = this.products.filter(p => (p.stockQuantity ?? 0) <= 5).length;
  }

  getStatusClass(status: string): string {
    switch ((status || '').toLowerCase()) {
      case 'delivered':
        return 'delivered';
      case 'processing':
        return 'processing';
      case 'pending':
        return 'pending';
      case 'cancelled':
        return 'cancelled';
      default:
        return '';
    }
  }

  formatDate(value: string): string {
    if (!value) return '—';
    return new Date(value).toLocaleDateString();
  }
}
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { OrderService } from '../../services/order.service';
import { PaymentService } from '../../services/payment.service';

// ── Interfaces ────────────────────────────────────────────────
interface OrderItem {
  productName: string;
  quantity: number;
  unitPrice: number;
}

interface CustomerOrder {
  id: number;
  orderDate: string;
  status: string;
  totalAmount: number;
  items: OrderItem[];
}

interface Payment {
  orderId: number;
  method: string;
  status: string;
  amount: number;
  transactionRef?: string;
}

@Component({
  selector: 'app-customer-orders',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './customer-orders.html',
  styleUrl: './customer-orders.css'
})
export class CustomerOrdersComponent implements OnInit {

  orders: CustomerOrder[] = [];
  filteredOrders: CustomerOrder[] = [];
  payments: Map<number, Payment> = new Map();

  isLoading = false;
  errorMsg = '';

  search = '';
  statusFilter = 'all';
  expandedOrderId: number | null = null;

  constructor(
    private http: HttpClient,
    private orderService: OrderService,
    private paymentService: PaymentService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadOrders();
  }

  // ── Computed counts ───────────────────────────────────────────
  get totalOrders(): number {
    return this.orders.length;
  }

  get pendingCount(): number {
    return this.orders.filter(o => this.normalizeStatus(o.status) === 'pending').length;
  }

  get processingCount(): number {
    return this.orders.filter(o => this.normalizeStatus(o.status) === 'processing').length;
  }

  get deliveredCount(): number {
    return this.orders.filter(o => this.normalizeStatus(o.status) === 'delivered').length;
  }

  get cancelledCount(): number {
    return this.orders.filter(o => this.normalizeStatus(o.status) === 'cancelled').length;
  }

  get totalSpent(): number {
    return this.orders
      .filter(o => this.normalizeStatus(o.status) !== 'cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0);
  }

  // ── Load orders ───────────────────────────────────────────────
  loadOrders(): void {
    this.isLoading = true;
    this.errorMsg = '';

    // ✅ uses getOrders() — the method that exists in your OrderService
    this.orderService.getOrders().subscribe({
      next: (data: any[]) => {
        this.orders = Array.isArray(data) ? data : [];
        this.applyFilters();
        this.loadPaymentsForOrders();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.isLoading = false;
        this.errorMsg = err?.error?.message || 'Failed to load orders.';
        this.cdr.detectChanges();
      }
    });
  }

  // ── Load payments per order ───────────────────────────────────
  loadPaymentsForOrders(): void {
    this.orders.forEach(order => {
      // ✅ uses getPaymentByOrder(orderId) — the method that exists in your PaymentService
      this.paymentService.getPaymentByOrder(order.id).subscribe({
        next: (payment: any) => {
          if (payment) {
            this.payments.set(order.id, payment);
            this.cdr.detectChanges();
          }
        },
        error: () => {
          // payment not found for this order — silently ignore
        }
      });
    });
  }

  // ── Filters ───────────────────────────────────────────────────
  applyFilters(): void {
    const term = this.search.trim().toLowerCase();

    this.filteredOrders = this.orders.filter(order => {
      const status = this.normalizeStatus(order.status);

      const matchesStatus =
        this.statusFilter === 'all' || status === this.statusFilter;

      const matchesSearch =
        !term ||
        String(order.id).includes(term) ||
        order.status.toLowerCase().includes(term) ||
        (order.items || []).some(i =>
          i.productName.toLowerCase().includes(term)
        );

      return matchesStatus && matchesSearch;
    });
  }

  setStatusFilter(filter: string): void {
    this.statusFilter = filter;
    this.applyFilters();
  }

  // ── UI helpers ────────────────────────────────────────────────
  toggleDetails(orderId: number): void {
    this.expandedOrderId = this.expandedOrderId === orderId ? null : orderId;
  }

  trackByOrderId(_: number, order: CustomerOrder): number {
    return order.id;
  }

  getItemCount(order: CustomerOrder): number {
    return (order.items || []).reduce((sum, i) => sum + i.quantity, 0);
  }

  getItemsPreview(order: CustomerOrder): string {
    if (!order.items?.length) return 'No items';
    const names = order.items.slice(0, 2).map(i => i.productName);
    const extra = order.items.length > 2 ? ` +${order.items.length - 2} more` : '';
    return names.join(', ') + extra;
  }

  getStatusClass(status: string): string {
    return 'status ' + this.normalizeStatus(status);
  }

  getPayment(orderId: number): Payment | undefined {
    return this.payments.get(orderId);
  }

  getPaymentLabel(orderId: number): string {
    const p = this.getPayment(orderId);
    if (!p) return 'No payment info';
    return `${this.formatPaymentMethod(p.method)} — ${p.status}`;
  }

  getPaymentClass(orderId: number): string {
    const p = this.getPayment(orderId);
    if (!p) return 'payment-unknown';
    const s = (p.status || '').toLowerCase();
    if (s === 'paid')    return 'payment-paid';
    if (s === 'pending') return 'payment-pending';
    return 'payment-unknown';
  }

  formatPaymentMethod(method: string): string {
    const map: Record<string, string> = {
      cash:      'Cash on delivery',
      card:      'Credit / Debit card',
      ccp:       'CCP transfer',
      baridimob: 'BaridiMob'
    };
    return map[(method || '').toLowerCase()] ?? method;
  }

  isStepDone(order: CustomerOrder, step: string): boolean {
    const flow = ['pending', 'processing', 'shipping', 'delivered'];
    const current = this.normalizeStatus(order.status);
    return flow.indexOf(current) >= flow.indexOf(step);
  }

  // ── ✅ Cancel / Return ────────────────────────────────────────
  canCancel(order: CustomerOrder): boolean {
    const status = this.normalizeStatus(order.status);
    return status === 'pending' || status === 'processing';
  }

  canReturn(order: CustomerOrder): boolean {
    const status = this.normalizeStatus(order.status);
    return status === 'delivered';
  }

  cancelOrder(orderId: number): void {
    if (!confirm('Are you sure you want to cancel this order?')) return;

    this.http
      .post(`${environment.apiUrl}/Orders/${orderId}/cancel`, {})
      .subscribe({
        next: () => this.loadOrders(),
        error: () => alert('Failed to cancel order. Please try again.')
      });
  }

  returnOrder(orderId: number): void {
    if (!confirm('Do you want to request a return for this order?')) return;

    this.http
      .post(`${environment.apiUrl}/Orders/${orderId}/return`, {})
      .subscribe({
        next: () => this.loadOrders(),
        error: () => alert('Failed to submit return request. Please try again.')
      });
  }

  // ── Private ───────────────────────────────────────────────────
  private normalizeStatus(status: string): string {
    const s = (status || '').toLowerCase().trim();
    if (s.includes('pending'))  return 'pending';
    if (s.includes('process'))  return 'processing';
    if (s.includes('ship'))     return 'shipping';
    if (s.includes('deliver'))  return 'delivered';
    if (s.includes('cancel'))   return 'cancelled';
    if (s.includes('return'))   return 'returned';
    return s;
  }
}
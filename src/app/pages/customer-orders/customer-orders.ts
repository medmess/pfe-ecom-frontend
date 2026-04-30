import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

interface CustomerOrderItem {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
}

interface CustomerOrder {
  id: number;
  userId: string;
  orderDate: string;
  totalAmount: number;
  status: string;
  items: CustomerOrderItem[];
}

interface PaymentDto {
  id: number;
  orderId: number;
  amount: number;
  method: string;
  status: string;
  transactionRef?: string | null;
  createdAt?: string;
  paidAt?: string | null;
}

type OrderFilter = 'all' | 'pending' | 'processing' | 'delivered' | 'cancelled';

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
  payments: { [orderId: number]: PaymentDto } = {};

  isLoading = false;
  errorMsg = '';
  search = '';
  statusFilter: OrderFilter = 'all';
  expandedOrderId: number | null = null;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.isLoading = true;
    this.errorMsg = '';

    this.http.get<CustomerOrder[]>(`${environment.apiUrl}/Orders`).subscribe({
      next: (orders: CustomerOrder[]) => {
        const safeOrders = Array.isArray(orders) ? orders : [];

        this.orders = [...safeOrders].sort(
          (a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()
        );

        this.loadPaymentsForOrders();
        this.applyFilters();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.isLoading = false;
        this.errorMsg =
          err?.error?.message ||
          err?.error ||
          'Failed to load your orders.';
        this.cdr.detectChanges();
      }
    });
  }

  private loadPaymentsForOrders(): void {
    this.payments = {};

    this.orders.forEach(order => {
      this.http.get<PaymentDto>(`${environment.apiUrl}/Payments/order/${order.id}`).subscribe({
        next: (payment) => {
          this.payments[order.id] = payment;
          this.cdr.detectChanges();
        },
        error: () => {
          // Some old orders may not have payment yet, so ignore silently.
        }
      });
    });
  }

  applyFilters(): void {
    const value = this.search.trim().toLowerCase();

    this.filteredOrders = this.orders.filter((order: CustomerOrder) => {
      const status = this.normalizeStatus(order.status);

      const matchesStatus =
        this.statusFilter === 'all' || status === this.statusFilter;

      const itemsText =
        order.items?.map((item) => item.productName).join(' ').toLowerCase() || '';

      const payment = this.payments[order.id];
      const paymentText = payment
        ? `${payment.method} ${payment.status} ${payment.transactionRef || ''}`.toLowerCase()
        : '';

      const matchesSearch =
        !value ||
        `#${order.id}`.toLowerCase().includes(value) ||
        order.id.toString().includes(value) ||
        status.includes(value) ||
        itemsText.includes(value) ||
        paymentText.includes(value);

      return matchesStatus && matchesSearch;
    });
  }

  setStatusFilter(filter: OrderFilter): void {
    this.statusFilter = filter;
    this.applyFilters();
  }

  toggleDetails(orderId: number): void {
    this.expandedOrderId = this.expandedOrderId === orderId ? null : orderId;
  }

  trackByOrderId(_: number, order: CustomerOrder): number {
    return order.id;
  }

  getPayment(orderId: number): PaymentDto | null {
    return this.payments[orderId] || null;
  }

  getPaymentLabel(orderId: number): string {
    const payment = this.getPayment(orderId);

    if (!payment) return 'No payment info';

    const method = this.formatPaymentMethod(payment.method);
    return `${method} - ${payment.status}`;
  }

  formatPaymentMethod(method: string): string {
    switch (method) {
      case 'Edahabia':
        return 'Edahabia';
      case 'CCP':
        return 'CCP';
      case 'CashOnDelivery':
        return 'Cash on Delivery';
      default:
        return method || 'Unknown';
    }
  }

  getPaymentClass(orderId: number): string {
    const payment = this.getPayment(orderId);

    if (!payment) return 'payment-pill unknown';

    const status = (payment.status || '').toLowerCase();

    if (status === 'paid') return 'payment-pill paid';
    if (status === 'failed') return 'payment-pill failed';

    return 'payment-pill pending';
  }

  get totalOrders(): number {
    return this.orders.length;
  }

  get pendingCount(): number {
    return this.countBy('pending');
  }

  get processingCount(): number {
    return this.countBy('processing');
  }

  get deliveredCount(): number {
    return this.countBy('delivered');
  }

  get cancelledCount(): number {
    return this.countBy('cancelled');
  }

  get totalSpent(): number {
    return this.orders.reduce(
      (sum: number, order: CustomerOrder) => sum + (order.totalAmount || 0),
      0
    );
  }

  countBy(type: OrderFilter): number {
    return this.orders.filter(
      (order: CustomerOrder) => this.normalizeStatus(order.status) === type
    ).length;
  }

  getStatusClass(status: string): string {
    return 'status-pill status ' + this.normalizeStatus(status);
  }

  getItemCount(order: CustomerOrder): number {
    return order.items?.reduce(
      (sum: number, item: CustomerOrderItem) => sum + item.quantity,
      0
    ) || 0;
  }

  getItemsPreview(order: CustomerOrder): string {
    if (!order.items?.length) return 'No items';

    const names = order.items
      .slice(0, 2)
      .map((item: CustomerOrderItem) => item.productName);

    const remaining = order.items.length - names.length;

    return remaining > 0
      ? `${names.join(' • ')} +${remaining} more`
      : names.join(' • ');
  }

  isStepDone(order: CustomerOrder, step: 'pending' | 'processing' | 'delivered'): boolean {
    const status = this.normalizeStatus(order.status);

    if (step === 'pending') {
      return status === 'pending' || status === 'processing' || status === 'delivered';
    }

    if (step === 'processing') {
      return status === 'processing' || status === 'delivered';
    }

    if (step === 'delivered') {
      return status === 'delivered';
    }

    return false;
  }

  private normalizeStatus(status: string): OrderFilter {
    const value = (status || '').trim().toLowerCase();

    if (value.includes('deliver')) return 'delivered';
    if (value.includes('process')) return 'processing';
    if (value.includes('cancel')) return 'cancelled';
    if (value.includes('pend')) return 'pending';

    return 'pending';
  }
}
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { NavbarComponent } from '../../../navbar/navbar';
import { environment } from '../../../../../environments/environment';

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
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  templateUrl: './admin-orders.html',
  styleUrls: ['./admin-orders.css']
})
export class AdminOrdersComponent implements OnInit {
  orders: OrderDto[] = [];
  filtered: OrderDto[] = [];

  search = '';
  statusFilter = 'all';
  expandedId: number | null = null;

  isLoading = false;
  isSaving = false;
  successMsg = '';
  errorMsg = '';

  statusModalOpen = false;
  statusTarget: OrderDto | null = null;
  selectedStatus = 'pending';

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

    this.http.get<OrderDto[]>(`${environment.apiUrl}/Orders`).subscribe({
      next: (orders) => {
        this.orders = [...(Array.isArray(orders) ? orders : [])].sort(
          (a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()
        );

        this.filter();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMsg = err?.error?.message || 'Failed to load orders.';
        this.cdr.detectChanges();
      }
    });
  }

  filter(): void {
    const q = this.search.trim().toLowerCase();

    this.filtered = this.orders.filter(o => {
      const matchStatus =
        this.statusFilter === 'all' ||
        (o.status || '').toLowerCase() === this.statusFilter.toLowerCase();

      const matchSearch =
        !q ||
        `#${o.id}`.toLowerCase().includes(q) ||
        (o.userId || '').toLowerCase().includes(q) ||
        (o.status || '').toLowerCase().includes(q);

      return matchStatus && matchSearch;
    });
  }

  toggle(id: number): void {
    this.expandedId = this.expandedId === id ? null : id;
  }

  openStatusModal(order: OrderDto, event?: Event): void {
    event?.stopPropagation();
    this.statusTarget = order;
    this.selectedStatus = (order.status || 'pending').toLowerCase();
    this.statusModalOpen = true;
    this.errorMsg = '';
  }

  updateStatus(): void {
    if (!this.statusTarget) return;

    this.isSaving = true;
    this.errorMsg = '';

    this.http.put<OrderDto>(`${environment.apiUrl}/Orders/${this.statusTarget.id}/status`, {
      status: this.selectedStatus
    }).subscribe({
      next: (updated) => {
        const idx = this.orders.findIndex(o => o.id === this.statusTarget!.id);

        if (idx > -1) {
          this.orders[idx] = updated;
        }

        this.filter();
        this.statusModalOpen = false;
        this.statusTarget = null;
        this.isSaving = false;
        this.toast('Order status updated successfully!');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMsg = err?.error?.message || 'Failed to update order status.';
        this.cdr.detectChanges();
      }
    });
  }

  get totalRevenue(): number {
    return this.filtered.reduce((sum, order) => sum + (order.totalAmount || 0), 0);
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

  getStatusClass(status: string): string {
    switch (this.normalizeStatus(status)) {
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
    return new Date(value).toLocaleString();
  }

  private normalizeStatus(status: string): string {
    return (status || '').toLowerCase();
  }

  private toast(msg: string): void {
    this.successMsg = msg;
    setTimeout(() => (this.successMsg = ''), 3000);
  }
}
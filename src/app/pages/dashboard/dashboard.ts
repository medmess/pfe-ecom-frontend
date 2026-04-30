import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { ProductService } from '../../services/product.service';
import { OrderService } from '../../services/order.service';

interface DashboardUser {
  fullName: string;
  firstName: string;
  email: string;
}

interface DashboardCategory {
  icon: string;
  name: string;
  count: number;
  slug: string;
}

interface DashboardProduct {
  id: number;
  name: string;
  price: number;
  oldPrice: number | null;
  badge: string | null;
  badgeClass: string;
  brand: string;
  category: string;
  stockQuantity: number;
  imageUrl: string;
  description: string;
  storeName: string;
  storeLogoUrl: string;
}

interface DashboardOrder {
  id: string;
  items: string;
  date: string;
  total: number;
  status: string;
}

interface CartItem {
  id: number;
  name: string;
  price: number;
  qty: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css']
})
export class DashboardComponent implements OnInit {
  constructor(
    private router: Router,
    private auth: AuthService,
    private productService: ProductService,
    private orderService: OrderService
  ) {}

  user: DashboardUser = {
    fullName: 'Customer',
    firstName: 'Customer',
    email: ''
  };

  showUserMenu = false;
  hasNotifications = true;
  showCart = false;
  isCheckingOut = false;
  checkoutError = '';

  stats = {
    totalOrders: 0,
    inTransit: 0,
    wishlist: 0
  };

  sidePromos = [
    {
      tag: 'Flash sale',
      tagClass: 'tag-orange',
      title: 'RAM DDR5 — up to 30% off',
      subtitle: 'Ends soon'
    },
    {
      tag: 'New arrival',
      tagClass: 'tag-green',
      title: 'Latest GPUs available',
      subtitle: 'Limited stock'
    }
  ];

  categories: DashboardCategory[] = [
    { icon: '🎮', name: 'GPU',         count: 0, slug: 'gpu'         },
    { icon: '🖥️', name: 'CPU',         count: 0, slug: 'cpu'         },
    { icon: '💾', name: 'RAM',         count: 0, slug: 'ram'         },
    { icon: '💿', name: 'Storage',     count: 0, slug: 'storage'     },
    { icon: '⌨️', name: 'Keyboard',    count: 0, slug: 'keyboard'    },
    { icon: '🖱️', name: 'Mouse',       count: 0, slug: 'mouse'       },
    { icon: '📺', name: 'Monitor',     count: 0, slug: 'monitor'     },
    { icon: '🧩', name: 'Accessories', count: 0, slug: 'accessories' }
  ];

  featuredProducts: DashboardProduct[] = [];
  recentOrders: DashboardOrder[] = [];
  cartItems: CartItem[] = [];

  get userInitials(): string {
    const parts = (this.user.fullName || 'Customer')
      .split(' ')
      .filter((x: string) => x.trim().length > 0);

    return parts
      .map((x: string) => x[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'CU';
  }

  get cartCount(): number {
    return this.cartItems.reduce((sum: number, item: CartItem) => sum + item.qty, 0);
  }

  get cartTotal(): number {
    return this.cartItems.reduce((sum: number, item: CartItem) => sum + (item.price * item.qty), 0);
  }

  ngOnInit(): void {
    this.loadUser();
    this.loadProducts();
    this.loadOrders();
    this.loadCart();
  }

  loadUser(): void {
    const current = this.auth.user;
    if (!current) return;

    const displayName = current.fullName || current.email || 'Customer';

    this.user = {
      fullName: displayName,
      firstName: displayName.split(' ')[0] || 'Customer',
      email: current.email || ''
    };
  }

  loadProducts(): void {
    this.productService.getProducts().subscribe({
      next: (data: any[]) => {
        const products: any[] = Array.isArray(data) ? data : [];

        this.featuredProducts = products.slice(0, 4).map((p: any) => ({
          id: Number(p.id),
          name: p.name || 'Unnamed Product',
          price: Number(p.price || 0),
          oldPrice: null,
          badge: this.getBadge(p),
          badgeClass: this.getBadgeClass(p),
          brand: p.brand || 'Unknown',
          category: p.category || 'Accessories',
          stockQuantity: Number(p.stockQuantity || 0),
          imageUrl: p.imageUrl || this.getFallbackImage(p.name),
          description: p.description || 'No description available.',
          storeName: p.storeName || p.supplierStoreName || p.supplierName || p.brand || 'Trusted Seller',
          storeLogoUrl: p.storeLogoUrl || p.supplierLogoUrl || p.logoUrl || ''
        }));

        this.updateCategoryCounts(products);
      },
      error: (err: any) => console.log(err)
    });
  }

  loadOrders(): void {
    this.orderService.getOrders().subscribe({
      next: (orders: any[]) => {
        const safeOrders: any[] = Array.isArray(orders) ? orders : [];

        this.stats.totalOrders = safeOrders.length;
        this.stats.inTransit = safeOrders.filter((x: any) => {
          const status = this.normalizeStatus(x?.status);
          return status === 'Pending' || status === 'Processing';
        }).length;

        this.recentOrders = safeOrders.slice(0, 4).map((o: any) => ({
          id: this.formatOrderId(o?.id),
          items: this.formatItems(o?.items),
          date: this.formatDate(o?.orderDate),
          total: Number(o?.totalAmount || 0),
          status: this.normalizeStatus(o?.status)
        }));
      },
      error: (err: any) => console.log(err)
    });
  }

  updateCategoryCounts(products: any[]): void {
    this.categories.forEach((cat: DashboardCategory) => {
      cat.count = products.filter((p: any) => this.matchesCategory(p, cat.slug)).length;
    });
  }

  matchesCategory(product: any, slug: string): boolean {
    const category = String(product?.category || '').toLowerCase();
    const name = String(product?.name || '').toLowerCase();

    if (category === slug) return true;
    if (slug === 'cpu')         return category.includes('cpu')      || name.includes('ryzen')   || name.includes('intel');
    if (slug === 'gpu')         return category.includes('gpu')      || name.includes('rtx')     || name.includes('gtx') || name.includes('radeon');
    if (slug === 'ram')         return category.includes('ram')      || name.includes('ddr4')    || name.includes('ddr5');
    if (slug === 'storage')     return category.includes('storage')  || name.includes('ssd')     || name.includes('nvme') || name.includes('hdd');
    if (slug === 'keyboard')    return category.includes('keyboard') || name.includes('keyboard');
    if (slug === 'mouse')       return category.includes('mouse')    || name.includes('mouse');
    if (slug === 'monitor')     return category.includes('monitor')  || name.includes('monitor');
    if (slug === 'accessories') return category.includes('accessories') || category.includes('accessory');

    return false;
  }

  getBadge(product: any): string | null {
    const stock = Number(product?.stockQuantity ?? 0);
    if (stock <= 0) return 'Out of stock';
    if (stock <= 3) return 'Low stock';
    return 'Available';
  }

  getBadgeClass(product: any): string {
    const stock = Number(product?.stockQuantity ?? 0);
    if (stock <= 0) return 'badge-red';
    if (stock <= 3) return 'badge-orange';
    return 'badge-blue';
  }

  normalizeStatus(status: string | null | undefined): string {
    const value = String(status || '').toLowerCase().trim();
    if (value === 'delivered')                         return 'Delivered';
    if (value === 'processing')                        return 'Processing';
    if (value === 'pending')                           return 'Pending';
    if (value === 'cancelled' || value === 'canceled') return 'Cancelled';
    return status || 'Pending';
  }

  formatOrderId(id: unknown): string {
    if (id === null || id === undefined || id === '') return '#ORD-00000';
    return `#ORD-${String(id).padStart(5, '0')}`;
  }

  formatItems(items: any): string {
    if (!Array.isArray(items) || items.length === 0) return 'No items';
    if (items.length === 1) return items[0]?.productName || '1 item';
    return `${items.length} item(s)`;
  }

  formatDate(value: unknown): string {
    if (!value) return '-';
    const date = new Date(String(value));
    if (isNaN(date.getTime())) return '-';
    return date.toLocaleDateString();
  }

  getStoreInitial(product: DashboardProduct): string {
    return (product.storeName || 'S').charAt(0).toUpperCase();
  }

  private getFallbackImage(name?: string): string {
    return `https://placehold.co/600x400?text=${encodeURIComponent(name || 'Product')}`;
  }

  toggleUserMenu(): void  { this.showUserMenu = !this.showUserMenu; }
  toggleNotifications(): void { this.hasNotifications = false; }

  toggleCart(): void {
    this.showCart = !this.showCart;
    this.checkoutError = '';
  }

  loadCart(): void {
    try {
      const raw = localStorage.getItem('cart');
      this.cartItems = raw ? JSON.parse(raw) as CartItem[] : [];
    } catch {
      this.cartItems = [];
    }
  }

  saveCart(): void {
    localStorage.setItem('cart', JSON.stringify(this.cartItems));
  }

  browseCategory(cat: DashboardCategory): void {
    this.router.navigate(['/products'], { queryParams: { category: cat.slug } });
  }

  addToCart(product: DashboardProduct): void {
    const existing = this.cartItems.find((x: CartItem) => x.id === product.id);
    if (existing) {
      existing.qty++;
    } else {
      this.cartItems.push({ id: product.id, name: product.name, price: product.price, qty: 1 });
    }
    this.saveCart();
    this.showCart = true;
    this.checkoutError = '';
  }

  increase(item: CartItem): void {
    item.qty++;
    this.saveCart();
  }

  decrease(item: CartItem): void {
    item.qty--;
    if (item.qty <= 0) { this.removeItem(item); return; }
    this.saveCart();
  }

  removeItem(item: CartItem): void {
    this.cartItems = this.cartItems.filter((x: CartItem) => x.id !== item.id);
    this.saveCart();
  }

  clearCart(): void {
    this.cartItems = [];
    this.saveCart();
    this.checkoutError = '';
  }

  checkout(): void {
    if (this.cartItems.length === 0 || this.isCheckingOut) return;

    this.checkoutError = '';
    this.isCheckingOut = true;

    const payload = {
      items: this.cartItems.map((item: CartItem) => ({
        productId: item.id,
        quantity: item.qty
      }))
    };

    this.orderService.createOrder(payload).subscribe({
      next: (order: any) => {
        const orderId = order?.id;

        if (!orderId) {
          this.isCheckingOut = false;
          this.checkoutError = 'Order created but ID was not returned.';
          return;
        }

        this.clearCart();
        this.showCart = false;
        this.isCheckingOut = false;

        this.router.navigate(['/payment', orderId]);
      },
      error: (err: any) => {
        this.isCheckingOut = false;
        this.checkoutError =
          err?.error?.message ||
          'Checkout failed. Product may be unavailable or stock is insufficient.';
      }
    });
  }

  getStatusClass(status: string): string {
    const normalized = this.normalizeStatus(status);
    const map: Record<string, string> = {
      Delivered:  'status-delivered',
      Processing: 'status-processing',
      Pending:    'status-processing',
      Cancelled:  'status-cancelled'
    };
    return map[normalized] || '';
  }

  logout(): void {
    this.auth.logout();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.user-menu-wrapper')) {
      this.showUserMenu = false;
    }
  }
}
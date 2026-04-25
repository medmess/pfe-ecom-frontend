import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Product } from '../../../models/index';
import { ProductService } from '../../../services/product.service';

interface ProductViewModel {
  id: number;
  name: string;
  description: string;
  brand: string;
  category: string;
  price: number;
  stockQuantity: number;
  imageUrl: string;
  emoji: string;
  badge: string | null;
  badgeClass: string;
}

interface CategoryOption {
  label: string;
  value: string;
}

interface CartItem {
  id: number;
  name: string;
  price: number;
  qty: number;
}

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './products.html',
  styleUrl: './products.css'
})
export class ProductsComponent implements OnInit {
  products: ProductViewModel[] = [];
  filteredProducts: ProductViewModel[] = [];

  isLoading = false;
  errorMsg = '';

  search = '';
  categoryFilter = 'all';

  cartItems: CartItem[] = [];

  readonly categories: CategoryOption[] = [
    { label: 'All', value: 'all' },
    { label: 'CPU', value: 'cpu' },
    { label: 'GPU', value: 'gpu' },
    { label: 'RAM', value: 'ram' },
    { label: 'Storage', value: 'storage' },
    { label: 'Accessories', value: 'accessories' }
  ];

  constructor(
    private productService: ProductService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadCart();
    this.loadProducts();
  }

  get cartCount(): number {
    return this.cartItems.reduce((sum: number, item: CartItem) => sum + item.qty, 0);
  }

  loadProducts(): void {
    this.isLoading = true;
    this.errorMsg = '';

    this.productService.getMyProducts().subscribe({
      next: (data: Product[]) => {
        const safeData = Array.isArray(data) ? data : [];

        this.products = safeData.map((p: any) => ({
          id: Number(p.id),
          name: p.name || 'Unnamed Product',
          description: p.description || 'No description available.',
          brand: p.brand || 'Unknown',
          category: p.category || 'Accessories',
          price: Number(p.price || 0),
          stockQuantity: Number(p.stockQuantity || 0),
          imageUrl: p.imageUrl || '',
          emoji: this.getEmoji(p.category, p.name),
          badge: this.getBadge(p),
          badgeClass: this.getBadgeClass(p)
        }));

        this.applyFilters();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.isLoading = false;
        this.errorMsg =
          err?.error?.message ||
          err?.error ||
          'Failed to load products.';
        this.cdr.detectChanges();
      }
    });
  }

  applyFilters(): void {
    const value = this.search.trim().toLowerCase();

    this.filteredProducts = this.products.filter((product: ProductViewModel) => {
      const category = this.normalizeCategory(product.category);

      const matchesCategory =
        this.categoryFilter === 'all' || category === this.categoryFilter;

      const matchesSearch =
        !value ||
        product.name.toLowerCase().includes(value) ||
        product.brand.toLowerCase().includes(value) ||
        product.category.toLowerCase().includes(value) ||
        product.description.toLowerCase().includes(value);

      return matchesCategory && matchesSearch;
    });
  }

  setCategory(value: string): void {
    this.categoryFilter = value;
    this.applyFilters();
  }

  getProductsCountByCategory(value: string): number {
    if (value === 'all') {
      return this.products.length;
    }

    return this.products.filter(
      (product: ProductViewModel) => this.normalizeCategory(product.category) === value
    ).length;
  }

  addToCart(product: ProductViewModel): void {
    const existing = this.cartItems.find((item: CartItem) => item.id === product.id);

    if (existing) {
      existing.qty += 1;
    } else {
      this.cartItems.push({
        id: product.id,
        name: product.name,
        price: product.price,
        qty: 1
      });
    }

    this.saveCart();
  }

  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }

  goToOrders(): void {
    this.router.navigate(['/orders']);
  }

  private loadCart(): void {
    try {
      const raw = localStorage.getItem('cart');
      this.cartItems = raw ? JSON.parse(raw) as CartItem[] : [];
    } catch {
      this.cartItems = [];
    }
  }

  private saveCart(): void {
    localStorage.setItem('cart', JSON.stringify(this.cartItems));
  }

  private normalizeCategory(category: string): string {
    const value = (category || '').toLowerCase().trim();

    if (value.includes('cpu')) return 'cpu';
    if (value.includes('gpu')) return 'gpu';
    if (value.includes('ram')) return 'ram';
    if (value.includes('storage') || value.includes('ssd') || value.includes('hdd') || value.includes('nvme')) {
      return 'storage';
    }

    return 'accessories';
  }

  private getEmoji(category?: string, name?: string): string {
    const c = (category || '').toLowerCase();
    const n = (name || '').toLowerCase();

    if (c.includes('cpu') || n.includes('ryzen') || n.includes('intel')) return '🖥️';
    if (c.includes('gpu') || n.includes('rtx') || n.includes('gtx') || n.includes('radeon')) return '🎮';
    if (c.includes('ram') || n.includes('ddr4') || n.includes('ddr5')) return '💾';
    if (c.includes('storage') || n.includes('ssd') || n.includes('hdd') || n.includes('nvme')) return '💿';

    return '🔧';
  }

  private getBadge(product: any): string | null {
    const stock = Number(product?.stockQuantity ?? 0);

    if (stock <= 0) return 'Out of stock';
    if (stock <= 3) return 'Low stock';
    return 'Available';
  }

  private getBadgeClass(product: any): string {
    const stock = Number(product?.stockQuantity ?? 0);

    if (stock <= 0) return 'badge-out';
    if (stock <= 3) return 'badge-low';
    return 'badge-ok';
  }
}
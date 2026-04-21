// fournisseur-dashboard.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { ProductService } from '../../services/product.service';   // ← جديد

@Component({
  selector: 'app-fournisseur-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './fournisseur-dashboard.html',
  styleUrls: ['./fournisseur-dashboard.css']
})
export class FournisseurDashboardComponent implements OnInit {

  // ── UI State ──────────────────────────────────────
  activeSection    = 'overview';
  sidebarCollapsed = false;

  // ── User ─────────────────────────────────────────
  user = { fullName: 'Baraa Amrani', email: 'baraa@techzone.dz' };
  get userInitials() {
    return this.user.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  // ── Store ─────────────────────────────────────────
  store = {
    name:        'Tech Zone Oran',
    phone:       '0555 123 456',
    address:     'Rue des Martyrs, Oran',
    description: 'Specialist in PC components and accessories in Oran.',
    verified:    true
  };

  // ── Stats ─────────────────────────────────────────
  stats = {
    revenue:       1_240_000,
    totalOrders:   87,
    totalProducts: 0,    // ← سيُحدَّث بعد تحميل المنتجات
    pendingOrders: 5
  };

  get pendingOrders() { return this.orders.filter(o => o.status === 'Pending').length; }

  // ── Categories ────────────────────────────────────
  categories = ['CPU', 'GPU', 'RAM', 'Storage', 'Motherboard', 'PSU', 'Case', 'Cooling', 'Accessories'];

  // ── Products ──────────────────────────────────────
  products: any[] = [];    // ← لا hardcoded بعد الآن
  isLoading = false;

  productSearch    = '';
  showProductModal = false;
  editingProduct: any = null;

  productForm = { name: '', price: 0, stock: 0, category: '', description: '' };

  get filteredProducts() {
    const q = this.productSearch.toLowerCase();
    return this.products.filter(p =>
      p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
  }

  // ── Orders ────────────────────────────────────────
  orderStatuses = ['Pending', 'Processing', 'Shipping', 'Delivered', 'Cancelled'];
  orderFilters  = ['All', 'Pending', 'Processing', 'Shipping', 'Delivered', 'Cancelled'];
  activeFilter  = 'All';

  orders = [
    { id: '#ORD-00221', product: 'Corsair PSU 850W',    customer: 'Ahmed B.',  date: 'Apr 7, 2026',  total: 22000, status: 'Pending'    },
    { id: '#ORD-00215', product: 'RTX 4060 Ti 16GB',    customer: 'Baraa A.',  date: 'Apr 5, 2026',  total: 68000, status: 'Shipping'   },
    { id: '#ORD-00198', product: 'Ryzen 7 7800X3D',     customer: 'Yacine K.', date: 'Mar 22, 2026', total: 42500, status: 'Delivered'  },
    { id: '#ORD-00190', product: 'Samsung 990 Pro 2TB',  customer: 'Omar M.',   date: 'Mar 18, 2026', total: 24900, status: 'Delivered'  },
    { id: '#ORD-00210', product: 'Kingston DDR5 32GB',  customer: 'Riad T.',   date: 'Apr 1, 2026',  total: 18200, status: 'Processing' }
  ];

  get recentOrders()  { return this.orders.slice(0, 5); }
  get filteredOrders() {
    if (this.activeFilter === 'All') return this.orders;
    return this.orders.filter(o => o.status === this.activeFilter);
  }

  constructor(
    private router: Router,
    private productService: ProductService   // ← جديد
  ) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  // ── تحميل المنتجات من الـ backend ────────────────
  private loadProducts(): void {
    this.isLoading = true;
    this.productService.getMyProducts().subscribe({
      next: (data) => {
        // تحويل الـ Product model إلى الشكل المستخدم في هذا الـ component
        this.products = data.map(p => ({
          id:       p.id,
          emoji:    '📦',
          name:     p.name,
          category: p.category,
          price:    p.price,
          stock:    p.stockQuantity
        }));
        this.stats.totalProducts = this.products.length;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Failed to load products:', err);
        this.isLoading = false;
      }
    });
  }

  // ── Navigation ────────────────────────────────────
  setSection(section: string): void { this.activeSection = section; }

  // ── Product CRUD ──────────────────────────────────
  openAddProduct(): void {
    this.editingProduct = null;
    this.productForm    = { name: '', price: 0, stock: 0, category: '', description: '' };
    this.showProductModal = true;
  }

  editProduct(p: any): void {
    this.editingProduct = p;
    this.productForm    = { name: p.name, price: p.price, stock: p.stock, category: p.category, description: '' };
    this.showProductModal = true;
  }

  saveProduct(): void {
    if (!this.productForm.name || !this.productForm.price) return;

    if (this.editingProduct) {
      // ── تعديل ──
      const payload = {
        name:          this.productForm.name,
        category:      this.productForm.category,
        price:         this.productForm.price,
        stockQuantity: this.productForm.stock,
        description:   this.productForm.description
      };
      this.productService.updateProduct(this.editingProduct.id, payload).subscribe({
        next: () => {
          Object.assign(this.editingProduct, {
            name:     this.productForm.name,
            category: this.productForm.category,
            price:    this.productForm.price,
            stock:    this.productForm.stock
          });
          this.showProductModal = false;
        },
        error: (err) => console.error('Update failed:', err)
      });

    } else {
      // ── إضافة ──
      const payload = {
        name:          this.productForm.name,
        category:      this.productForm.category,
        price:         this.productForm.price,
        stockQuantity: this.productForm.stock,
        description:   this.productForm.description,
        brand:         '',
        imageUrl:      `https://placehold.co/300x200?text=${encodeURIComponent(this.productForm.name)}`
      };
      this.productService.addProduct(payload).subscribe({
        next: (created) => {
          this.products.push({
            id:       created.id,
            emoji:    '📦',
            name:     created.name,
            category: created.category,
            price:    created.price,
            stock:    created.stockQuantity
          });
          this.stats.totalProducts++;
          this.showProductModal = false;
        },
        error: (err) => console.error('Add failed:', err)
      });
    }
  }

  deleteProduct(p: any): void {
    if (confirm(`Delete "${p.name}"?`)) {
      this.productService.deleteProduct(p.id).subscribe({
        next: () => {
          this.products = this.products.filter(x => x.id !== p.id);
          this.stats.totalProducts--;
        },
        error: (err) => console.error('Delete failed:', err)
      });
    }
  }

  closeModal(event: MouseEvent): void { this.showProductModal = false; }

  // ── Order status ──────────────────────────────────
  updateOrderStatus(order: any): void {
    console.log('Order status updated:', order.id, '→', order.status);
    // TODO: call OrderService.updateStatus(order.id, order.status)
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      'Delivered':  'status-delivered',
      'Shipping':   'status-shipping',
      'Processing': 'status-processing',
      'Pending':    'status-pending',
      'Cancelled':  'status-cancelled'
    };
    return map[status] || '';
  }

  // ── Store profile ─────────────────────────────────
  saveStore(): void {
    console.log('Store saved:', this.store);
    // TODO: call StoreService.update(this.store)
    alert('Store profile saved!');
  }

  logout(): void { this.router.navigate(['/login']); }
}

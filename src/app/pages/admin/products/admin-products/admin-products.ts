import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { NavbarComponent } from '../../../navbar/navbar';
import { environment } from '../../../../../environments/environment';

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

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, NavbarComponent],
  templateUrl: './admin-products.html',
  styleUrls: ['./admin-products.css']
})
export class AdminProductsComponent implements OnInit {
  products: ProductDto[] = [];
  filtered: ProductDto[] = [];

  search = '';
  catFilter = 'all';
  stockFilter = 'all';
  sortBy = 'newest';

  isLoading = false;
  isSaving = false;
  successMsg = '';
  errorMsg = '';

  editTarget: ProductDto | null = null;
  deleteTarget: ProductDto | null = null;
  createModal = false;

  newProduct: Omit<ProductDto, 'id'> = {
    name: '',
    description: '',
    brand: '',
    category: 'GPU',
    price: 0,
    stockQuantity: 0,
    imageUrl: ''
  };

  categories = ['GPU', 'CPU', 'RAM', 'Storage', 'Motherboard', 'PSU', 'Case', 'Cooling', 'Monitor', 'Keyboard', 'Mouse', 'Laptop', 'Accessories'];

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading = true;
    this.errorMsg = '';

    this.http.get<ProductDto[]>(`${environment.apiUrl}/Products/mine`).subscribe({
      next: (products) => {
        this.products = Array.isArray(products) ? products : [];
        this.filter();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMsg = err?.error?.message || 'Failed to load products.';
        this.cdr.detectChanges();
      }
    });
  }

  filter(): void {
    const q = this.search.trim().toLowerCase();

    this.filtered = this.products
      .filter(p => {
        const name = (p.name || '').toLowerCase();
        const brand = (p.brand || '').toLowerCase();
        const category = (p.category || '').toLowerCase();
        const desc = (p.description || '').toLowerCase();

        const matchSearch = !q || name.includes(q) || brand.includes(q) || category.includes(q) || desc.includes(q);
        const matchCategory = this.catFilter === 'all' || p.category === this.catFilter;

        const stock = p.stockQuantity ?? 0;
        const matchStock =
          this.stockFilter === 'all' ||
          (this.stockFilter === 'low' && stock <= 5 && stock > 0) ||
          (this.stockFilter === 'out' && stock <= 0) ||
          (this.stockFilter === 'ok' && stock > 5);

        return matchSearch && matchCategory && matchStock;
      })
      .sort((a, b) => {
        switch (this.sortBy) {
          case 'price-asc':
            return (a.price ?? 0) - (b.price ?? 0);
          case 'price-desc':
            return (b.price ?? 0) - (a.price ?? 0);
          case 'stock-asc':
            return (a.stockQuantity ?? 0) - (b.stockQuantity ?? 0);
          case 'stock-desc':
            return (b.stockQuantity ?? 0) - (a.stockQuantity ?? 0);
          case 'name':
            return (a.name || '').localeCompare(b.name || '');
          default:
            return (b.id ?? 0) - (a.id ?? 0);
        }
      });
  }

  openCreate(): void {
    this.createModal = true;
    this.errorMsg = '';
    this.newProduct = {
      name: '',
      description: '',
      brand: '',
      category: 'GPU',
      price: 0,
      stockQuantity: 0,
      imageUrl: ''
    };
  }

  createProduct(): void {
    if (!this.newProduct.name.trim()) {
      this.errorMsg = 'Product name is required.';
      return;
    }

    this.isSaving = true;
    this.errorMsg = '';

    this.http.post<ProductDto>(`${environment.apiUrl}/Products`, this.newProduct).subscribe({
      next: (created) => {
        this.products.unshift(created);
        this.createModal = false;
        this.isSaving = false;
        this.filter();
        this.toast('Product created successfully!');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMsg = err?.error?.message || 'Failed to create product.';
        this.cdr.detectChanges();
      }
    });
  }

  editProduct(p: ProductDto): void {
    this.editTarget = { ...p };
    this.errorMsg = '';
  }

  saveEdit(): void {
    if (!this.editTarget) return;

    this.isSaving = true;
    this.errorMsg = '';

    this.http.put(`${environment.apiUrl}/Products/${this.editTarget.id}`, this.editTarget).subscribe({
      next: () => {
        const idx = this.products.findIndex(p => p.id === this.editTarget!.id);

        if (idx > -1) {
          this.products[idx] = { ...this.editTarget! };
        }

        this.editTarget = null;
        this.isSaving = false;
        this.filter();
        this.toast('Product updated successfully!');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMsg = err?.error?.message || 'Failed to update product.';
        this.cdr.detectChanges();
      }
    });
  }

  confirmDelete(p: ProductDto): void {
    this.deleteTarget = p;
    this.errorMsg = '';
  }

  doDelete(): void {
    if (!this.deleteTarget) return;

    const target = this.deleteTarget;
    this.isSaving = true;
    this.errorMsg = '';

    this.http.delete(`${environment.apiUrl}/Products/${target.id}`).subscribe({
      next: () => {
        this.products = this.products.filter(p => p.id !== target.id);
        this.deleteTarget = null;
        this.isSaving = false;
        this.filter();
        this.toast('Product deleted successfully!');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMsg = err?.error?.message || 'Failed to delete product.';
        this.cdr.detectChanges();
      }
    });
  }

  handleImageError(event: Event): void {
    const target = event.target as HTMLImageElement;
    target.src = 'https://placehold.co/88x88/111827/FFFFFF?text=PC';
  }

  get uniqueCategories(): string[] {
    return [...new Set(this.products.map(p => p.category).filter(Boolean) as string[])];
  }

  get lowStockCount(): number {
    return this.products.filter(p => (p.stockQuantity ?? 0) <= 5 && (p.stockQuantity ?? 0) > 0).length;
  }

  get outOfStockCount(): number {
    return this.products.filter(p => (p.stockQuantity ?? 0) <= 0).length;
  }

  private toast(msg: string): void {
    this.successMsg = msg;
    setTimeout(() => (this.successMsg = ''), 3000);
  }
}
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormsModule,
  FormBuilder,
  FormGroup,
  Validators
} from '@angular/forms';
import { RouterModule } from '@angular/router';

import { NavbarComponent } from '../navbar/navbar';
import { AuthService } from '../../services/auth.service';
import { ProductService } from '../../services/product.service';
import { OrderService } from '../../services/order.service';
import {
  Product,
  Order,
  SupplierProfile,
  UpdateSupplierProfileRequest
} from '../../models/index';

const CATEGORIES = [
  'GPU',
  'CPU',
  'RAM',
  'Storage',
  'Motherboard',
  'PSU',
  'Case',
  'Cooling',
  'Monitor',
  'Keyboard',
  'Mouse',
  'Laptop',
  'Accessories'
];

@Component({
  selector: 'app-supplier-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule,
    NavbarComponent
  ],
  templateUrl: './supplier-dashboard.html',
  styleUrls: ['./supplier-dashboard.css']
})
export class SupplierDashboardComponent implements OnInit {
  activeTab: 'overview' | 'products' | 'orders' | 'profile' = 'overview';

  categories = CATEGORIES;
  products: Product[] = [];
  orders: Order[] = [];
  profile!: SupplierProfile;

  productForm: FormGroup;
  profileForm: FormGroup;

  editTarget: Product | null = null;
  imagePreview: string | null = null;
  profileLogoPreview: string | null = null;

  isLoading = false;
  successMsg = '';
  errorMsg = '';

  isProfileLoading = false;
  profileSuccessMsg = '';
  profileErrorMsg = '';

  constructor(
    private fb: FormBuilder,
    public auth: AuthService,
    private productService: ProductService,
    private orderService: OrderService,
    private cdr: ChangeDetectorRef
  ) {
    this.productForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      brand: ['', Validators.required],
      category: ['', Validators.required],
      price: ['', [Validators.required, Validators.min(1)]],
      stockQuantity: ['', [Validators.required, Validators.min(0)]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      imageUrl: ['']
    });

    this.profileForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(3)]],
      storeName: ['', [Validators.required, Validators.minLength(2)]],
      storePhone: [''],
      wilaya: [''],
      market: [''],
      address: [''],
      storeDescription: [''],
      logoUrl: ['']
    });
  }

  ngOnInit(): void {
    this.profile = {
      fullName: this.auth.user?.fullName ?? '',
      email: this.auth.user?.email ?? '',
      accountType: 'supplier',
      storeName: this.auth.user?.storeName ?? 'My Store',
      storePhone: this.auth.user?.storePhone ?? '',
      wilaya: this.auth.user?.wilaya ?? '',
      market: this.auth.user?.market ?? '',
      address: this.auth.user?.address ?? '',
      storeDescription: this.auth.user?.storeDescription ?? '',
      logoUrl: this.auth.user?.logoUrl ?? '',
      isVerifiedSupplier: this.auth.user?.isVerifiedSupplier ?? false
    };

    this.patchProfileForm(this.profile);
    this.profileLogoPreview = this.profile.logoUrl || null;

    this.loadProfile();

    setTimeout(() => {
      this.loadProducts();
      this.loadOrders();
    }, 0);
  }

  get f() {
    return this.productForm.controls;
  }

  get pf() {
    return this.profileForm.controls;
  }

  get recentProducts(): Product[] {
    return [...this.products]
      .sort((a, b) => (b.id ?? 0) - (a.id ?? 0))
      .slice(0, 4);
  }

  get recentOrders(): Order[] {
    return [...this.orders]
      .sort((a: any, b: any) => {
        const aDate = new Date((a as any)?.orderDate ?? 0).getTime();
        const bDate = new Date((b as any)?.orderDate ?? 0).getTime();
        return bDate - aDate;
      })
      .slice(0, 5);
  }

  private refreshOverviewIfNeeded(): void {
    if (this.activeTab === 'overview') {
      this.activeTab = 'products';
      this.cdr.detectChanges();

      setTimeout(() => {
        this.activeTab = 'overview';
        this.cdr.detectChanges();
      }, 0);
    } else {
      this.cdr.detectChanges();
    }
  }

  private loadProducts(): void {
    this.isLoading = true;
    this.errorMsg = '';

    this.productService.getMyProducts().subscribe({
      next: (data) => {
        this.products = Array.isArray(data) ? data : [];
        this.isLoading = false;
        this.refreshOverviewIfNeeded();
      },
      error: (err) => {
        console.error(err);
        this.errorMsg = 'Failed to load products.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  private loadOrders(): void {
    this.orderService.getOrders().subscribe({
      next: (data) => {
        this.orders = Array.isArray(data) ? data : [];
        this.refreshOverviewIfNeeded();
      },
      error: (err) => {
        console.error('Failed to load orders:', err);
        this.cdr.detectChanges();
      }
    });
  }

  private loadProfile(): void {
    this.isProfileLoading = true;
    this.profileErrorMsg = '';

    this.auth.getProfile().subscribe({
      next: (data) => {
        this.profile = {
          fullName: data.fullName ?? '',
          email: data.email ?? '',
          accountType: data.accountType ?? 'supplier',
          storeName: data.storeName ?? 'My Store',
          storePhone: data.storePhone ?? '',
          wilaya: data.wilaya ?? '',
          market: data.market ?? '',
          address: data.address ?? '',
          storeDescription: data.storeDescription ?? '',
          logoUrl: data.logoUrl ?? '',
          isVerifiedSupplier: data.isVerifiedSupplier ?? false
        };

        this.patchProfileForm(this.profile);
        this.profileLogoPreview = this.profile.logoUrl || null;
        this.isProfileLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to load profile:', err);
        this.isProfileLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  private patchProfileForm(profile: SupplierProfile): void {
    this.profileForm.patchValue({
      fullName: profile.fullName ?? '',
      storeName: profile.storeName ?? '',
      storePhone: profile.storePhone ?? '',
      wilaya: profile.wilaya ?? '',
      market: profile.market ?? '',
      address: profile.address ?? '',
      storeDescription: profile.storeDescription ?? '',
      logoUrl: profile.logoUrl ?? ''
    });
  }

  onImageSelected(e: any): void {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (ev: any) => {
      this.imagePreview = ev.target.result;
      this.productForm.patchValue({
        imageUrl: ev.target.result
      });
      this.cdr.detectChanges();
    };

    reader.readAsDataURL(file);
  }

  onProfileLogoSelected(e: any): void {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (ev: any) => {
      const result = ev.target?.result ?? null;
      this.profileLogoPreview = result;
      this.profileForm.patchValue({
        logoUrl: result
      });
      this.cdr.detectChanges();
    };

    reader.readAsDataURL(file);
  }

  submitProduct(): void {
    if (this.editTarget) {
      this.updateProduct();
      return;
    }

    this.successMsg = '';
    this.errorMsg = '';

    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;

    const payload = {
      name: this.productForm.value.name,
      description: this.productForm.value.description,
      brand: this.productForm.value.brand,
      category: this.productForm.value.category,
      price: Number(this.productForm.value.price),
      stockQuantity: Number(this.productForm.value.stockQuantity),
      imageUrl:
        this.productForm.value.imageUrl ||
        `https://placehold.co/300x200?text=${encodeURIComponent(
          this.productForm.value.name
        )}`
    };

    this.productService.addProduct(payload).subscribe({
      next: (created) => {
        this.products.unshift(created);
        this.resetForm();
        this.isLoading = false;
        this.successMsg = '✅ Product added!';
        this.refreshOverviewIfNeeded();

        setTimeout(() => {
          this.successMsg = '';
          this.cdr.detectChanges();
        }, 3000);
      },
      error: (err) => {
        console.error(err);
        this.errorMsg =
          err?.error?.message ||
          err?.error?.title ||
          '❌ Failed to add product.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  editProduct(product: Product): void {
    this.editTarget = product;

    this.productForm.patchValue({
      name: product.name,
      brand: product.brand,
      category: product.category,
      price: product.price,
      stockQuantity: product.stockQuantity,
      description: product.description,
      imageUrl: product.imageUrl
    });

    this.imagePreview = product.imageUrl || null;
    this.successMsg = '';
    this.errorMsg = '';
    this.activeTab = 'products';
    this.cdr.detectChanges();
  }

  updateProduct(): void {
    if (!this.editTarget) return;

    this.successMsg = '';
    this.errorMsg = '';

    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;

    const payload = {
      name: this.productForm.value.name,
      description: this.productForm.value.description,
      brand: this.productForm.value.brand,
      category: this.productForm.value.category,
      price: Number(this.productForm.value.price),
      stockQuantity: Number(this.productForm.value.stockQuantity),
      imageUrl:
        this.productForm.value.imageUrl ||
        `https://placehold.co/300x200?text=${encodeURIComponent(
          this.productForm.value.name
        )}`
    };

    this.productService.updateProduct(this.editTarget.id, payload).subscribe({
      next: () => {
        this.loadProducts();
        this.resetForm();
        this.isLoading = false;
        this.successMsg = '✅ Product updated!';
        this.refreshOverviewIfNeeded();

        setTimeout(() => {
          this.successMsg = '';
          this.cdr.detectChanges();
        }, 3000);
      },
      error: (err) => {
        console.error(err);
        this.errorMsg = '❌ Failed to update product.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  saveProfile(): void {
    this.profileSuccessMsg = '';
    this.profileErrorMsg = '';

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isProfileLoading = true;

    const payload: UpdateSupplierProfileRequest = {
      fullName: this.profileForm.value.fullName,
      storeName: this.profileForm.value.storeName,
      storePhone: this.profileForm.value.storePhone || null,
      wilaya: this.profileForm.value.wilaya || null,
      market: this.profileForm.value.market || null,
      address: this.profileForm.value.address || null,
      storeDescription: this.profileForm.value.storeDescription || null,
      logoUrl: this.profileForm.value.logoUrl || null
    };

    this.auth.updateProfile(payload).subscribe({
      next: (updated) => {
        this.profile = {
          fullName: updated.fullName ?? '',
          email: updated.email ?? this.profile.email ?? '',
          accountType: updated.accountType ?? 'supplier',
          storeName: updated.storeName ?? '',
          storePhone: updated.storePhone ?? '',
          wilaya: updated.wilaya ?? '',
          market: updated.market ?? '',
          address: updated.address ?? '',
          storeDescription: updated.storeDescription ?? '',
          logoUrl: updated.logoUrl ?? '',
          isVerifiedSupplier: updated.isVerifiedSupplier ?? false
        };

        this.patchProfileForm(this.profile);
        this.profileLogoPreview = this.profile.logoUrl || null;
        this.isProfileLoading = false;
        this.profileErrorMsg = '';
        this.profileSuccessMsg = '✅ Profile saved successfully!';
        this.cdr.detectChanges();

        setTimeout(() => {
          this.profileSuccessMsg = '';
          this.cdr.detectChanges();
        }, 5000);
      },
      error: (err) => {
        console.error(err);
        this.isProfileLoading = false;
        this.profileSuccessMsg = '';
        this.profileErrorMsg =
          err?.error?.message ||
          err?.error?.title ||
          '❌ Failed to update profile.';
        this.cdr.detectChanges();
      }
    });
  }

  resetProfileForm(): void {
    this.patchProfileForm(this.profile);
    this.profileLogoPreview = this.profile.logoUrl || null;
    this.profileSuccessMsg = '';
    this.profileErrorMsg = '';
    this.cdr.detectChanges();
  }

  cancelEdit(): void {
    this.resetForm();
  }

  private resetForm(): void {
    this.editTarget = null;

    this.productForm.reset({
      name: '',
      brand: '',
      category: '',
      price: '',
      stockQuantity: '',
      description: '',
      imageUrl: ''
    });

    this.imagePreview = null;
    this.cdr.detectChanges();
  }

  deleteProduct(id: number): void {
    this.productService.deleteProduct(id).subscribe({
      next: () => {
        this.products = this.products.filter((p) => p.id !== id);
        this.refreshOverviewIfNeeded();
      },
      error: (err) => {
        console.error(err);
        this.errorMsg = '❌ Failed to delete product.';
        this.cdr.detectChanges();
      }
    });
  }

  changeOrderStatus(id: number, status: string): void {
    this.errorMsg = '';
    this.successMsg = '';

    this.orderService.updateStatus(id, status).subscribe({
      next: () => {
        this.loadOrders();
        this.successMsg = '✅ Order updated!';
        this.refreshOverviewIfNeeded();

        setTimeout(() => {
          this.successMsg = '';
          this.cdr.detectChanges();
        }, 3000);
      },
      error: (err) => {
        console.error(err);
        this.errorMsg =
          err?.error?.message ||
          err?.error?.title ||
          '❌ Failed to update order.';
        this.cdr.detectChanges();
      }
    });
  }

  getStatusClass(s: string): string {
    switch ((s || '').toLowerCase()) {
      case 'delivered':
        return 'delivered';
      case 'processing':
        return 'processing';
      case 'pending':
        return 'pending';
      default:
        return '';
    }
  }

  get totalRevenue(): number {
    return this.orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  }

  get profileInitial(): string {
    return (this.profile?.storeName || this.profile?.fullName || 'S')
      .charAt(0)
      .toUpperCase();
  }

  get joinedLabel(): string {
    return 'Supplier Account';
  }
}
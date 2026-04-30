import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login';
import { SignupComponent } from './pages/signup/signup';
import { AdminComponent } from './pages/admin/admin';
import { AdminUsersComponent } from './pages/admin/users/admin-users/admin-users';
import { AdminProductsComponent } from './pages/admin/products/admin-products/admin-products';
import { AdminOrdersComponent } from './pages/admin/orders/admin-orders/admin-orders';
import { DashboardComponent } from './pages/dashboard/dashboard';
import { CustomerOrdersComponent } from './pages/customer-orders/customer-orders';
import { SupplierDashboardComponent } from './pages/supplier-dashboard/supplier-dashboard';
import { ProductsComponent } from './pages/dashboard/products/products';
import { PaymentComponent } from './pages/payment/payment.component';
import { adminGuard, supplierGuard, customerGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'signup', component: SignupComponent },

  // Customer
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [customerGuard]
  },
  {
    path: 'products',
    component: ProductsComponent,
    canActivate: [customerGuard]
  },
  {
    path: 'orders',
    component: CustomerOrdersComponent,
    canActivate: [customerGuard]
  },
  {
    path: 'payment/:orderId',
    component: PaymentComponent,
    canActivate: [customerGuard]
  },

  // Supplier
  {
    path: 'supplier',
    component: SupplierDashboardComponent,
    canActivate: [supplierGuard]
  },

  // Admin
  {
    path: 'admin',
    canActivate: [adminGuard],
    children: [
      { path: '', component: AdminComponent },
      { path: 'users', component: AdminUsersComponent },
      { path: 'products', component: AdminProductsComponent },
      { path: 'orders', component: AdminOrdersComponent }
    ]
  },

  { path: '**', redirectTo: 'login' }
];
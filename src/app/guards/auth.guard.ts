import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) return true;
  return router.createUrlTree(['/login']);
};

export const adminGuard = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAdmin) return true;
  return router.createUrlTree(['/login']);
};

export const supplierGuard = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isSupplier || auth.isAdmin) return true;
  return router.createUrlTree(['/login']);
};

export const customerGuard = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isCustomer || auth.isAdmin) return true;
  return router.createUrlTree(['/login']);
};
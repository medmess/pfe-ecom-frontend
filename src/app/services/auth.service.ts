import { Injectable, PLATFORM_ID, Inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';
import {
  AuthResponse,
  SupplierProfileResponse,
  UpdateSupplierProfileRequest
} from '../models/index';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  private readonly isBrowser: boolean;

  private _user$ = new BehaviorSubject<AuthResponse | null>(null);
  user$ = this._user$.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router,
    @Inject(PLATFORM_ID) platformId: object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);

    if (this.isBrowser) {
      this._user$.next(this.loadUser());
    }
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/Auth/login`, { email, password })
      .pipe(
        tap((res) => this.saveSession(res))
      );
  }

  register(data: {
    fullName: string;
    email: string;
    password: string;
    accountType: 'customer' | 'supplier';
    storeName?: string;
    storePhone?: string;
    wilaya?: string;
    market?: string;
    address?: string;
    storeDescription?: string;
    logoUrl?: string;
  }): Observable<any> {
    return this.http.post(`${this.apiUrl}/Auth/register`, data);
  }

  getProfile(): Observable<SupplierProfileResponse> {
    return this.http.get<SupplierProfileResponse>(`${this.apiUrl}/Auth/profile`);
  }

  updateProfile(data: UpdateSupplierProfileRequest): Observable<SupplierProfileResponse> {
    return this.http
      .put<SupplierProfileResponse>(`${this.apiUrl}/Auth/profile`, data)
      .pipe(
        tap((profile) => {
          const current = this.user;
          if (!current) return;

          const updatedUser: AuthResponse = {
            ...current,
            fullName: profile.fullName,
            email: profile.email,
            accountType: profile.accountType,
            storeName: profile.storeName ?? null,
            storePhone: profile.storePhone ?? null,
            wilaya: profile.wilaya ?? null,
            market: profile.market ?? null,
            address: profile.address ?? null,
            storeDescription: profile.storeDescription ?? null,
            logoUrl: profile.logoUrl ?? null,
            isVerifiedSupplier: profile.isVerifiedSupplier ?? false
          };

          this.saveSession(updatedUser);
        })
      );
  }

  private saveSession(res: AuthResponse): void {
    if (this.isBrowser) {
      localStorage.setItem('token', res.token);
      localStorage.setItem('user', JSON.stringify(res));
    }

    this._user$.next(res);
  }

  private loadUser(): AuthResponse | null {
    if (!this.isBrowser) return null;

    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  }

  getToken(): string | null {
    if (!this.isBrowser) return null;
    return localStorage.getItem('token');
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  logout(): void {
    if (this.isBrowser) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }

    this._user$.next(null);
    this.router.navigate(['/login']);
  }

  get user(): AuthResponse | null {
    return this._user$.value ?? this.loadUser();
  }

  getAccountType(): string | null {
    const u = this.user;
    if (!u) return null;
    return (u.accountType || u.role || '').toLowerCase();
  }

  get role(): string {
    return this.getAccountType() ?? '';
  }

  get isAdmin(): boolean {
    return this.role === 'admin';
  }

  get isSupplier(): boolean {
    return this.role === 'supplier';
  }

  get isCustomer(): boolean {
    return this.role === 'customer';
  }

  redirectUser(): void {
    switch (this.role) {
      case 'admin':
        this.router.navigate(['/admin']);
        break;
      case 'supplier':
        this.router.navigate(['/supplier']);
        break;
      case 'customer':
        this.router.navigate(['/dashboard']);
        break;
      default:
        this.router.navigate(['/login']);
        break;
    }
  }
}
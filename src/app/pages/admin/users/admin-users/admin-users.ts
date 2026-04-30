// admin/users/admin-users.ts
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { NavbarComponent } from '../../../navbar/navbar';
import { AuthService } from '../../../../services/auth.service';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, NavbarComponent],
  templateUrl: './admin-users.html',
  styleUrls: ['./admin-users.css']
})
export class AdminUsersComponent implements OnInit {
  users: any[] = [];
  filtered: any[] = [];
  search = '';
  roleFilter = 'all';
  isLoading = false;
  isSaving = false;

  showModal = false;
  deleteTarget: any = null;
  successMsg = '';
  errorMsg = '';

  newAdmin = { fullName: '', email: '', password: '' };

  private readonly PROTECTED_EMAILS = [
    'islemml12@gmail.com',
    'mohamed23@gmail.com'
  ];

  constructor(
    private http: HttpClient,
    public auth: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading = true;
    this.errorMsg = '';

    this.http.get<any[]>(`${environment.apiUrl}/Admin/users`).subscribe({
      next: (data) => {
        const safeData = Array.isArray(data) ? data : [];

        this.users = safeData.map(u => ({
          ...u,
          isProtected: this.PROTECTED_EMAILS.includes(u.email?.toLowerCase())
        }));

        this.filter();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMsg = 'Failed to load users: ' + (err?.error?.message || 'Server error');
        this.cdr.detectChanges();
      }
    });
  }

  filter(): void {
    const s = this.search.toLowerCase();

    this.filtered = this.users.filter(u => {
      const matchSearch =
        !s ||
        u.fullName?.toLowerCase().includes(s) ||
        u.email?.toLowerCase().includes(s);

      const matchRole =
        this.roleFilter === 'all' ||
        (u.accountType || u.role)?.toLowerCase() === this.roleFilter;

      return matchSearch && matchRole;
    });
  }

  private getCurrentEmail(): string {
    try {
      const email =
        this.auth.user?.email ??
        JSON.parse(localStorage.getItem('user') || 'null')?.email ??
        '';
      return email.toLowerCase();
    } catch {
      return '';
    }
  }

  get canCreateAdmin(): boolean {
    return this.PROTECTED_EMAILS.includes(this.getCurrentEmail());
  }

  canDelete(u: any): boolean {
    const currentEmail = this.getCurrentEmail();
    const targetEmail = u.email?.toLowerCase() ?? '';

    if (currentEmail === targetEmail) return false;
    if (this.PROTECTED_EMAILS.includes(targetEmail)) return false;

    return true;
  }

  confirmDelete(u: any): void {
    if (!this.canDelete(u)) return;
    this.deleteTarget = u;
  }

  doDelete(): void {
    if (!this.deleteTarget) return;

    const id = this.deleteTarget.id;
    this.isSaving = true;
    this.errorMsg = '';

    this.http.delete(`${environment.apiUrl}/Admin/users/${id}`).subscribe({
      next: () => {
        this.users = this.users.filter(u => u.id !== id);
        this.deleteTarget = null;
        this.isSaving = false;
        this.filter();
        this.toast('User deleted successfully!');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.deleteTarget = null;
        this.isSaving = false;
        this.errorMsg = 'Delete failed: ' + (err?.error?.message || 'Server error');
        this.cdr.detectChanges();
      }
    });
  }

  addAdmin(): void {
    const { fullName, email, password } = this.newAdmin;

    if (!fullName.trim() || !email.trim() || !password.trim()) {
      this.errorMsg = 'All fields are required.';
      return;
    }

    if (!email.includes('@')) {
      this.errorMsg = 'Please enter a valid email.';
      return;
    }

    if (password.length < 8) {
      this.errorMsg = 'Password must be at least 8 characters.';
      return;
    }

    if (!this.canCreateAdmin) {
      this.errorMsg = 'You do not have permission to create admins.';
      return;
    }

    this.isSaving = true;
    this.errorMsg = '';

    const payload = {
      fullName,
      email: email.trim().toLowerCase(),
      password,
      accountType: 'admin'
    };

    this.http.post<any>(`${environment.apiUrl}/Admin/create-admin`, payload).subscribe({
      next: (res) => this.onAdminCreated(res, fullName, email),
      error: () => {
        this.http.post<any>(`${environment.apiUrl}/Auth/register`, payload).subscribe({
          next: (res) => this.onAdminCreated(res, fullName, email),
          error: (err) => {
            this.isSaving = false;
            this.errorMsg = err?.error?.message || err?.error || 'Failed to create admin.';
            this.cdr.detectChanges();
          }
        });
      }
    });
  }

  private onAdminCreated(created: any, fullName: string, email: string): void {
    this.users.push({
      ...created,
      id: created.id ?? Date.now().toString(),
      fullName: created.fullName ?? fullName,
      email: created.email ?? email,
      role: 'Admin',
      accountType: 'admin',
      isProtected: false
    });

    this.filter();
    this.showModal = false;
    this.isSaving = false;
    this.newAdmin = { fullName: '', email: '', password: '' };
    this.errorMsg = '';
    this.toast('Admin added successfully!');
    this.cdr.detectChanges();
  }

  getRole(u: any): string {
    return u.accountType || u.role || 'Unknown';
  }

  getRoleClass(u: any): string {
    return (u.accountType || u.role || '').toLowerCase();
  }

  getDeleteTooltip(u: any): string {
    const currentEmail = this.getCurrentEmail();
    const targetEmail = u.email?.toLowerCase();

    if (currentEmail === targetEmail) return 'Cannot delete yourself';
    if (this.PROTECTED_EMAILS.includes(targetEmail)) return 'Protected admin — cannot be deleted';

    return 'Delete user';
  }

  private toast(msg: string): void {
    this.successMsg = msg;
    setTimeout(() => (this.successMsg = ''), 3000);
  }

  get counts() {
    const role = (u: any) => (u.accountType || u.role || '').toLowerCase();
    return {
      all: this.users.length,
      admin: this.users.filter(u => role(u) === 'admin').length,
      supplier: this.users.filter(u => role(u) === 'supplier').length,
      customer: this.users.filter(u => role(u) === 'customer').length
    };
  }
}
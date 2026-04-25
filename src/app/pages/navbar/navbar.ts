// navbar/navbar.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.html',
  styleUrls: ['./navbar.css']
})
export class NavbarComponent {
  constructor(public auth: AuthService) {}

  get roleBadge(): { label: string; css: string } {
    switch (this.auth.role) {
      case 'admin':    return { label: '👑 Admin',    css: 'admin' };
      case 'supplier': return { label: '🏪 Supplier', css: 'supplier' };
      case 'customer': return { label: '🛒 Customer', css: 'customer' };
      default:         return { label: '',            css: '' };
    }
  }

  getHomeRoute(): string {
    switch (this.auth.role) {
      case 'admin':    return '/admin';
      case 'supplier': return '/supplier';
      case 'customer': return '/dashboard';
      default:         return '/login';
    }
  }
}
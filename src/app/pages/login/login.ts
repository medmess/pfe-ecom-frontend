import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { timeout } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent {
  loginForm: FormGroup;
  showPassword = false;
  isLoading = false;
  error = '';

  constructor(private fb: FormBuilder, public auth: AuthService) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]]
    });
  }

  get email() { return this.loginForm.get('email')!; }
  get password() { return this.loginForm.get('password')!; }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    if (this.isLoading) return;

    this.isLoading = true;
    this.error = '';

    const { email, password } = this.loginForm.value;

    this.auth.login(email, password)
      .pipe(timeout(15000))
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.auth.redirectUser();
        },
        error: (err) => {
          this.isLoading = false;
          this.error = this.extractError(err, 'Email ou mot de passe incorrect.');
          console.error('LOGIN ERROR:', err);
        }
      });
  }

  private extractError(err: any, fallback: string): string {
    if (err?.name === 'TimeoutError') return 'Le serveur prend trop de temps à répondre. Réessayez.';
    if (typeof err?.error === 'string' && err.error.trim()) return err.error;
    if (err?.error?.message) return err.error.message;
    if (err?.error?.title) return err.error.title;
    if (err?.message) return err.message;
    if (err?.status === 401) return 'Email ou mot de passe incorrect.';
    if (err?.status === 0) return 'Impossible de contacter le serveur.';
    return fallback;
  }
}
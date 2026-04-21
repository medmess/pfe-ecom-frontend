import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule, FormsModule, FormBuilder,
  FormGroup, Validators, AbstractControl, ValidationErrors
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';

function passwordMatch(form: AbstractControl): ValidationErrors | null {
  const p = form.get('password')?.value;
  const c = form.get('confirmPassword')?.value;
  return p && c && p !== c ? { passwordMismatch: true } : null;
}

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterModule],
  templateUrl: './signup.html',
  styleUrls: ['./signup.css']
})
export class SignupComponent {
  accountType: 'customer' | 'supplier' = 'customer';
  showPassword = false;
  showConfirm  = false;
  isLoading    = false;
  isSuccess    = false;
  error        = '';

  customerForm: FormGroup;
  supplierForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router
  ) {
    this.customerForm = this.fb.group({
      fullName:        ['', [Validators.required, Validators.minLength(3)]],
      email:           ['', [Validators.required, Validators.email]],
      password:        ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
      terms:           [false, Validators.requiredTrue]
    }, { validators: passwordMatch });

    this.supplierForm = this.fb.group({
      fullName:        ['', [Validators.required, Validators.minLength(3)]],
      storeName:       ['', Validators.required],
      email:           ['', [Validators.required, Validators.email]],
      wilaya:          [''],
      market:          [''],
      address:         [''],
      password:        ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
      terms:           [false, Validators.requiredTrue]
    }, { validators: passwordMatch });
  }

  get cf() { return this.customerForm.controls; }
  get sf() { return this.supplierForm.controls; }

  setType(type: 'customer' | 'supplier'): void {
    this.accountType = type;
    this.error       = '';
    this.isSuccess   = false;
  }

  getStrength(val: string): number {
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val) && /[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    return score;
  }

  onSubmit(): void {
    const form = this.accountType === 'customer'
      ? this.customerForm
      : this.supplierForm;

    if (form.invalid) {
      form.markAllAsTouched();
      return;
    }

    this.isLoading  = true;
    this.error      = '';
    this.isSuccess  = false;

    const payload = {
      fullName:    form.value.fullName,
      email:       form.value.email,
      password:    form.value.password,
      accountType: this.accountType,
      storeName:   this.accountType === 'supplier' ? form.value.storeName : undefined,
      wilaya:      this.accountType === 'supplier' ? form.value.wilaya    : undefined,
      market:      this.accountType === 'supplier' ? form.value.market    : undefined,
      address:     this.accountType === 'supplier' ? form.value.address   : undefined,
    };

    this.auth.register(payload).subscribe({
      next: () => {
        this.isLoading = false;
        this.isSuccess = true;
        setTimeout(() => this.router.navigate(['/login']), 1500);
      },
      error: (err) => {
        this.isLoading = false;
        this.error = this.extractError(err, 'Inscription échouée. Veuillez réessayer.');
        console.error('SIGNUP ERROR:', err);
      }
    });
  }

  private extractError(err: any, fallback: string): string {
    if (typeof err?.error === 'string' && err.error.trim()) return err.error;
    if (err?.error?.message)  return err.error.message;
    if (err?.error?.title)    return err.error.title;
    if (err?.message)         return err.message;
    if (err?.status === 409)  return 'Cet email est déjà utilisé.';
    if (err?.status === 400)  return 'Données invalides. Vérifiez les champs.';
    if (err?.status === 0)    return 'Impossible de contacter le serveur.';
    return fallback;
  }
}
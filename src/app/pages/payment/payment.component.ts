import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { PaymentService } from '../../services/payment.service';
import { Payment, PaymentMethod } from '../../models';

type PageState = 'form' | 'loading' | 'success' | 'error';

@Component({
  selector: 'app-payment',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './payment.component.html',
  styleUrls: ['./payment.component.css']
})
export class PaymentComponent implements OnInit {
  orderId: number = 0;
  state: PageState = 'form';

  paymentForm: FormGroup;
  selectedMethod: PaymentMethod = 'CashOnDelivery';

  successData: Payment | null = null;
  errorMessage: string = '';

  readonly methods: { value: PaymentMethod; label: string; icon: string; desc: string }[] = [
    { value: 'Edahabia',       label: 'Edahabia',         icon: '💳', desc: 'Algerie Poste debit card' },
    { value: 'CCP',            label: 'CCP',              icon: '🏦', desc: 'Compte Chèque Postal'    },
    { value: 'CashOnDelivery', label: 'Cash on Delivery', icon: '📦', desc: 'Pay when you receive'    },
  ];

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private paymentService: PaymentService
  ) {
    this.paymentForm = this.fb.group({
      method:          ['CashOnDelivery', Validators.required],
      cardHolderName:  [''],
      lastFourDigits:  [''],
      ccpNumber:       [''],
    });
  }

  ngOnInit(): void {
    const raw = this.route.snapshot.paramMap.get('orderId');
    this.orderId = raw ? Number(raw) : 0;

    if (!this.orderId || isNaN(this.orderId)) {
      this.errorMessage = 'Invalid order. Please go back and try again.';
      this.state = 'error';
      return;
    }

    // Pre-select method from dashboard cart if stored
    const stored = sessionStorage.getItem('pendingPaymentMethod') as PaymentMethod | null;
    if (stored && this.methods.some(m => m.value === stored)) {
      this.selectedMethod = stored;
      this.paymentForm.patchValue({ method: stored });
      this.updateValidators(stored);
      sessionStorage.removeItem('pendingPaymentMethod');
    }

    this.paymentForm.get('method')!.valueChanges.subscribe((val: PaymentMethod) => {
      this.selectedMethod = val;
      this.updateValidators(val);
    });
  }

  updateValidators(method: PaymentMethod): void {
    const cardHolder = this.paymentForm.get('cardHolderName')!;
    const lastFour   = this.paymentForm.get('lastFourDigits')!;
    const ccp        = this.paymentForm.get('ccpNumber')!;

    cardHolder.clearValidators();
    lastFour.clearValidators();
    ccp.clearValidators();

    if (method === 'Edahabia') {
      cardHolder.setValidators([Validators.required, Validators.minLength(3)]);
      lastFour.setValidators([Validators.required, Validators.pattern(/^\d{4}$/)]);
    } else if (method === 'CCP') {
      ccp.setValidators([Validators.required, Validators.pattern(/^\d{10,16}$/)]);
    }

    cardHolder.updateValueAndValidity();
    lastFour.updateValueAndValidity();
    ccp.updateValueAndValidity();
  }

  selectMethod(method: PaymentMethod): void {
    this.paymentForm.patchValue({ method });
  }

  isMethodSelected(method: PaymentMethod): boolean {
    return this.paymentForm.get('method')!.value === method;
  }

  submit(): void {
    if (this.paymentForm.invalid) {
      this.paymentForm.markAllAsTouched();
      return;
    }

    this.state = 'loading';

    this.paymentService.createPayment(this.orderId, this.selectedMethod).subscribe({
      next: (res: Payment) => {
        // Auto-confirm for demo
        this.paymentService.confirmPayment(res.id).subscribe({
          next: (confirmed: Payment) => {
            this.successData = confirmed;
            this.state = 'success';
          },
          error: () => {
            // Even if confirm fails, show success with initial response
            this.successData = res;
            this.state = 'success';
          }
        });
      },
      error: (err: any) => {
        this.errorMessage =
          err?.error?.message ||
          err?.error?.title  ||
          `Payment failed (${err?.status ?? 'unknown error'})`;
        this.state = 'error';
      }
    });
  }

  retry(): void {
    this.state = 'form';
    this.errorMessage = '';
  }

  goOrders(): void {
    this.router.navigate(['/orders']);
  }

  hasError(field: string, error: string): boolean {
    const ctrl = this.paymentForm.get(field);
    return !!(ctrl?.touched && ctrl?.hasError(error));
  }
}
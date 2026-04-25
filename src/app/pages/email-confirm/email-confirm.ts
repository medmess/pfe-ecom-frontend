// email-confirm.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-email-confirm',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './email-confirm.html',
  styleUrls: ['./email-confirm.css']
})
export class EmailConfirmComponent implements OnInit, OnDestroy {

  email       = '';
  accountType: 'customer' | 'fournisseur' = 'customer';

  otpDigits: string[] = ['', '', '', '', '', ''];
  otpError  = '';
  isLoading = false;
  verified  = false;

  resendCountdown = 60;
  redirectProgress = 0;

  private resendTimer: any;
  private redirectTimer: any;
  private progressTimer: any;

  constructor(private router: Router, private route: ActivatedRoute) {}

  ngOnInit(): void {
    // Get email & type from query params set during signup
    this.route.queryParams.subscribe(params => {
      this.email       = params['email']       || 'your email';
      this.accountType = params['type']        || 'customer';
    });
    this.startResendTimer();
  }

  ngOnDestroy(): void {
    clearInterval(this.resendTimer);
    clearInterval(this.redirectTimer);
    clearInterval(this.progressTimer);
  }

  // ── OTP Handling ─────────────────────────────────
  onOtpInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const val = input.value.replace(/\D/g, '');
    this.otpDigits[index] = val.slice(-1);
    if (val && index < 5) {
      (document.getElementById(`otp-${index + 1}`) as HTMLInputElement)?.focus();
    }
  }

  onOtpKeydown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace' && !this.otpDigits[index] && index > 0) {
      (document.getElementById(`otp-${index - 1}`) as HTMLInputElement)?.focus();
    }
  }

  onOtpPaste(event: ClipboardEvent): void {
    const pasted = event.clipboardData?.getData('text').replace(/\D/g, '').slice(0, 6) || '';
    if (pasted.length === 6) {
      event.preventDefault();
      this.otpDigits = pasted.split('');
    }
  }

  // ── Verify ────────────────────────────────────────
  verifyCode(): void {
    const code = this.otpDigits.join('');
    if (code.length < 6) { this.otpError = 'Please enter the full 6-digit code'; return; }

    this.isLoading = true;
    this.otpError  = '';

    // TODO: replace with real API call
    // this.authService.verifyEmail(this.email, code).subscribe({
    //   next: () => this.onVerified(),
    //   error: () => { this.isLoading = false; this.otpError = 'Invalid or expired code.'; }
    // });

    setTimeout(() => {
      this.isLoading = false;
      const isValid = true; // replace with real response
      if (isValid) {
        this.onVerified();
      } else {
        this.otpError = 'Invalid or expired code. Please try again.';
      }
    }, 1400);
  }

  onVerified(): void {
    this.verified        = true;
    this.redirectProgress = 0;

    // Animate progress bar over 3 seconds then redirect
    const totalMs   = 3000;
    const intervalMs = 50;
    let elapsed = 0;

    this.progressTimer = setInterval(() => {
      elapsed += intervalMs;
      this.redirectProgress = Math.min((elapsed / totalMs) * 100, 100);
      if (elapsed >= totalMs) {
        clearInterval(this.progressTimer);
        const target = this.accountType === 'fournisseur' ? '/fournisseur-dashboard' : '/dashboard';
        this.router.navigate([target]);
      }
    }, intervalMs);
  }

  // ── Resend ────────────────────────────────────────
  resendCode(): void {
    // TODO: call your email resend API
    console.log('[EMAIL] Resending code to', this.email);
    this.otpDigits = ['', '', '', '', '', ''];
    this.otpError  = '';
    this.startResendTimer();
    (document.getElementById('otp-0') as HTMLInputElement)?.focus();
  }

  startResendTimer(): void {
    this.resendCountdown = 60;
    clearInterval(this.resendTimer);
    this.resendTimer = setInterval(() => {
      this.resendCountdown--;
      if (this.resendCountdown <= 0) clearInterval(this.resendTimer);
    }, 1000);
  }
}
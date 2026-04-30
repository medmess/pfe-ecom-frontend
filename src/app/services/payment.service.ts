import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CreatePaymentRequest, Payment, PaymentMethod } from '../models';

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private apiUrl = `${environment.apiUrl}/Payments`;

  constructor(private http: HttpClient) {}

  createPayment(orderId: number, method: PaymentMethod): Observable<any> {
    const body: CreatePaymentRequest = { method };
    return this.http.post(`${this.apiUrl}/create/${orderId}`, body);
  }

  confirmPayment(paymentId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/confirm/${paymentId}`, {});
  }

  failPayment(paymentId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/fail/${paymentId}`, {});
  }

  getPaymentByOrder(orderId: number): Observable<Payment> {
    return this.http.get<Payment>(`${this.apiUrl}/order/${orderId}`);
  }
}
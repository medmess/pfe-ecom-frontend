import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly api = `${environment.apiUrl}/Orders`;

  constructor(private http: HttpClient) {}

  getOrders(): Observable<any[]> {
    return this.http.get<any[]>(this.api);
  }

  getById(id: number): Observable<any> {
    return this.http.get<any>(`${this.api}/${id}`);
  }

  createOrder(payload: {
    items: { productId: number; quantity: number }[];
  }): Observable<any> {
    return this.http.post<any>(this.api, payload);
  }

  updateStatus(id: number, status: string): Observable<any> {
    return this.http.put<any>(`${this.api}/${id}/status`, {
      status: status
    });
  }
}
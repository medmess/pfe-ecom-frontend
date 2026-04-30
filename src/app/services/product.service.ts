import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Product } from '../models';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private readonly api = `${environment.apiUrl}/Products`;

  constructor(private http: HttpClient) {}

  // Public shop page (customers)
  getProducts(): Observable<Product[]> {
    return this.http.get<Product[]>(this.api);
  }

  // Supplier/Admin dashboard only own products
  getMyProducts(): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.api}/mine`);
  }

  getById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.api}/${id}`);
  }

  addProduct(product: Partial<Product>): Observable<Product> {
    return this.http.post<Product>(this.api, product);
  }

  updateProduct(id: number, product: Partial<Product>): Observable<any> {
    return this.http.put(`${this.api}/${id}`, product);
  }

  deleteProduct(id: number): Observable<any> {
    return this.http.delete(`${this.api}/${id}`);
  }
}
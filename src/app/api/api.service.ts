import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Product } from '../models/product.model';
import { Observable } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root', 
})
export class ApiService {  
  private apiUrl: string;

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) platformId: object
  ) {
    this.apiUrl = isPlatformBrowser(platformId)
      ? '/products'
      : 'http://localhost:3018/products';
  }
  
  getAll(): Observable<Product[]> {
    return this.http.get<Product[]>(this.apiUrl);    
  }  

  getById(id: string): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/${id}`);    
  }
  
  create(product: Product): Observable<Product> {
    return this.http.post<Product>(this.apiUrl, product);    
  }
  
  update(product: Product): Observable<Product> {
    return this.http.put<Product>(`${this.apiUrl}/${product.id}`, product);   
  }
 
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);    
  }
}
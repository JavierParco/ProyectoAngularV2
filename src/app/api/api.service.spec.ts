import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { PLATFORM_ID } from '@angular/core';
import { ApiService } from './api.service';
import { Product } from '../models/product.model';

describe('ApiService', () => {
  let service: ApiService;
  let http: HttpTestingController;
  const product: Product = {
    id: 'P001',
    nombre: 'Producto válido',
    description: 'Descripción válida del producto',
    logo: 'https://example.com/logo.png',
    fechaLib: '2099-12-17',
    fechaRev: '2100-12-17'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: PLATFORM_ID, useValue: 'browser' }
      ]
    });
    service = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('gets all products', () => {
    service.getAll().subscribe(result => expect(result).toEqual([product]));
    http.expectOne('/products').flush([product]);
  });

  it('gets one product by ID', () => {
    service.getById(product.id).subscribe(result => expect(result).toEqual(product));
    http.expectOne('/products/P001').flush(product);
  });

  it('creates a product', () => {
    service.create(product).subscribe(result => expect(result).toEqual(product));
    const request = http.expectOne('/products');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(product);
    request.flush(product);
  });

  it('updates a product', () => {
    service.update(product).subscribe(result => expect(result).toEqual(product));
    const request = http.expectOne('/products/P001');
    expect(request.request.method).toBe('PUT');
    request.flush(product);
  });

  it('deletes a product', () => {
    service.delete(product.id).subscribe();
    const request = http.expectOne('/products/P001');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
  });

  it('uses the local API address during server-side rendering', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: PLATFORM_ID, useValue: 'server' }
      ]
    });
    service = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);

    service.getAll().subscribe();
    http.expectOne('http://localhost:3018/products').flush([]);
  });
});

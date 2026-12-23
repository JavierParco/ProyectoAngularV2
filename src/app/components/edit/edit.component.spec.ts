import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ApiService } from '../../api/api.service';
import { Product } from '../../models/product.model';
import { EditComponent } from './edit.component';

describe('EditComponent', () => {
  let component: EditComponent;
  let fixture: ComponentFixture<EditComponent>;
  let api: jasmine.SpyObj<ApiService>;
  let router: jasmine.SpyObj<Router>;
  let product: Product;

  beforeEach(async () => {
    product = {
      id: 'P001',
      nombre: 'Producto válido',
      description: 'Descripción válida del producto',
      logo: 'https://example.com/logo.png',
      fechaLib: '2099-12-17T00:00:00.000Z',
      fechaRev: '2100-12-17T00:00:00.000Z'
    };
    api = jasmine.createSpyObj<ApiService>('ApiService', ['getById', 'update']);
    api.getById.and.returnValue(of(product));
    api.update.and.returnValue(of(product));
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [EditComponent],
      providers: [
        { provide: ApiService, useValue: api },
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => 'P001' } } }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(EditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads the product and normalizes API dates for date inputs', () => {
    expect(api.getById).toHaveBeenCalledWith('P001');
    expect(component.product.fechaLib).toBe('2099-12-17');
    expect(component.product.fechaRev).toBe('2100-12-17');
    expect(component.isLoading).toBeFalse();
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('#edit-id') as HTMLInputElement).disabled).toBeTrue();
  });

  it('shows a retryable load error when the API fails', () => {
    api.getById.and.returnValue(throwError(() => new Error('offline')));
    component.cargarProducto();
    fixture.detectChanges();

    expect(component.loadError).toContain('No se pudo cargar');
    expect(fixture.nativeElement.textContent).toContain('Reintentar');
  });

  it('retries product loading successfully after a load error', () => {
    api.getById.and.returnValues(
      throwError(() => new Error('offline')),
      of(product)
    );
    component.cargarProducto();
    expect(component.loadError).toBeTruthy();

    component.cargarProducto();

    expect(component.loadError).toBeNull();
    expect(component.product.id).toBe('P001');
    expect(component.isLoading).toBeFalse();
    expect(api.getById).toHaveBeenCalledTimes(3);
  });

  it('does not submit invalid values and shows field errors', () => {
    component.product = { ...component.product, nombre: 'x' };
    component.enviarFormulario();

    expect(component.errors.nombre).toBeDefined();
    expect(api.update).not.toHaveBeenCalled();
  });

  it('updates field validation immediately while editing', () => {
    component.actualizarCampo('nombre', 'x');
    fixture.detectChanges();

    expect(component.errors.nombre).toContain('entre 5 y 100');
    expect(fixture.nativeElement.querySelector('#edit-nombre').classList).toContain('input-error');
    expect(fixture.nativeElement.querySelector('#edit-nombre-error').textContent).toContain('entre 5 y 100');

    component.actualizarCampo('nombre', 'Producto editado');
    fixture.detectChanges();

    expect(component.errors.nombre).toBeUndefined();
    expect(fixture.nativeElement.querySelector('#edit-nombre-error')).toBeNull();
  });

  it('updates a valid product while retaining its ID', () => {
    component.product = { ...component.product, nombre: 'Producto editado' };
    component.enviarFormulario();

    expect(api.update).toHaveBeenCalledWith(jasmine.objectContaining({
      id: 'P001',
      nombre: 'Producto editado'
    }));
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('allows updating a product whose unchanged existing ID exceeds the current limit', () => {
    component.product = { ...component.product, id: 'b8Sg2ZnhNvQ', nombre: 'Producto editado' };
    component.enviarFormulario();

    expect(api.update).toHaveBeenCalledWith(jasmine.objectContaining({
      id: 'b8Sg2ZnhNvQ',
      nombre: 'Producto editado'
    }));
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('shows an API error when update fails', () => {
    api.update.and.returnValue(throwError(() => new Error('offline')));
    component.enviarFormulario();

    expect(component.submitError).toContain('No se pudieron guardar');
    expect(component.isSaving).toBeFalse();
  });

  it('does not load when the route has no product ID', () => {
    const route = TestBed.inject(ActivatedRoute);
    spyOn(route.snapshot.paramMap, 'get').and.returnValue(null);

    component.cargarProducto();

    expect(component.loadError).toContain('No se encontró el ID');
    expect(api.getById).toHaveBeenCalledTimes(1);
  });

  it('navigates back to the product list', () => {
    component.volver();
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });
});

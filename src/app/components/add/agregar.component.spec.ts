import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ApiService } from '../../api/api.service';
import { Product } from '../../models/product.model';
import { AgregarComponent } from './agregar.component';

describe('AgregarComponent', () => {
  let component: AgregarComponent;
  let fixture: ComponentFixture<AgregarComponent>;
  let api: jasmine.SpyObj<ApiService>;
  let router: jasmine.SpyObj<Router>;
  let validProduct: Product;

  beforeEach(async () => {
    validProduct = {
      id: 'P002',
      nombre: 'Producto nuevo',
      description: 'Descripción válida del producto',
      logo: 'https://example.com/logo.png',
      fechaLib: '2099-12-17',
      fechaRev: '2100-12-17'
    };
    api = jasmine.createSpyObj<ApiService>('ApiService', ['getAll', 'create']);
    api.getAll.and.returnValue(of([]));
    api.create.and.returnValue(of(validProduct));
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [AgregarComponent],
      providers: [
        { provide: ApiService, useValue: api },
        { provide: Router, useValue: router }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AgregarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  function enterInput(selector: string, value: string): void {
    const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
  }

  function setDateField(field: 'fechaLib' | 'fechaRev', value: string): void {
    component.actualizarCampo(field, value);
    component.marcarCampoTocado(field);
    fixture.detectChanges();
  }

  it('loads existing IDs before allowing product creation', () => {
    api.getAll.and.returnValue(of([validProduct]));
    component.cargarIdsExistentes();

    expect(component.listaIdsExistentes).toEqual(['P002']);
    expect(component.isLoadingIds).toBeFalse();
  });

  it('keeps submit disabled until every field is valid and the ID is unique', () => {
    const submitButton = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(submitButton.disabled).toBeTrue();

    component.product = validProduct;
    fixture.detectChanges();
    expect(submitButton.disabled).toBeFalse();

    component.listaIdsExistentes = [validProduct.id];
    fixture.detectChanges();
    expect(submitButton.disabled).toBeTrue();
  });

  it('validates date rules as the user edits and blocks invalid submissions', () => {
    const submitButton = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(submitButton.disabled).toBeTrue();

    enterInput('#id', 'P010');
    enterInput('#nombre', 'Producto para prueba');
    enterInput('#description', 'Descripción válida para el producto');
    enterInput('#logo', 'https://example.com/product.png');
    setDateField('fechaLib', '2000-01-01');
    expect(submitButton.disabled).toBeTrue();
    setDateField('fechaRev', '2001-02-02');

    expect(component.product.id).toBe('P010');
    expect(component.product.fechaLib).toBe('2000-01-01');
    expect(submitButton.disabled).toBeTrue();

    expect(api.create).not.toHaveBeenCalled();
    expect(component.errors.fechaLib).toContain('no puede ser anterior');
    expect(component.errors.fechaRev).toContain('exactamente un año');
    expect(fixture.nativeElement.querySelector('#fecha-lib-error').textContent)
      .toContain('no puede ser anterior');
    expect(fixture.nativeElement.querySelector('#fecha-rev-error').textContent)
      .toContain('exactamente un año');
  });

  it('shows field errors after the user leaves an invalid field', () => {
    enterInput('#id', 'P1');
    fixture.detectChanges();

    const idInput = fixture.nativeElement.querySelector('#id') as HTMLInputElement;
    expect(idInput.classList).toContain('input-error');
    expect(fixture.nativeElement.querySelector('#id-error').textContent).toContain('entre 3 y 10');
  });

  it('shows an error and blocks creation if existing IDs cannot be loaded', () => {
    api.getAll.and.returnValue(throwError(() => new Error('offline')));
    component.cargarIdsExistentes();
    component.product = validProduct;
    component.enviarFormulario();

    expect(component.idsError).toContain('No se pudieron verificar');
    expect(api.create).not.toHaveBeenCalled();
  });

  it('shows field-level validation errors and does not send an invalid product', () => {
    component.product = { ...validProduct, id: 'P', nombre: 'x', fechaLib: '2000-01-01' };
    component.enviarFormulario();
    fixture.detectChanges();

    expect(api.create).not.toHaveBeenCalled();
    expect(component.errors.id).toBeDefined();
    expect(component.errors.nombre).toBeDefined();
    expect(component.errors.fechaLib).toBeDefined();
    expect(fixture.nativeElement.querySelector('#id').classList).toContain('input-error');
  });

  it('rejects duplicate IDs', () => {
    component.listaIdsExistentes = ['P002'];
    component.product = validProduct;
    component.enviarFormulario();

    expect(component.errors.id).toContain('Ya existe');
    expect(api.create).not.toHaveBeenCalled();
  });

  it('creates a normalized product and navigates to the list', () => {
    component.product = {
      ...validProduct,
      id: ' P002 ',
      nombre: ' Producto nuevo '
    };
    component.enviarFormulario();

    expect(api.create).toHaveBeenCalledWith({
      ...validProduct,
      id: 'P002',
      nombre: 'Producto nuevo'
    });
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('shows an API error and unlocks the form after create fails', () => {
    api.create.and.returnValue(throwError(() => new Error('offline')));
    component.product = validProduct;
    component.enviarFormulario();

    expect(component.submitError).toContain('No se pudo guardar');
    expect(component.isSaving).toBeFalse();
  });

  it('resets the model and clears validation and submission errors', () => {
    component.product = validProduct;
    component.errors = { id: 'invalid' };
    component.submitError = 'failed';

    component.reiniciarFormulario();

    expect(component.product.id).toBe('');
    expect(component.product.fechaLib).toBe('');
    expect(component.errors).toEqual({});
    expect(component.submitError).toBeNull();
  });

  it('resets the form from the button and leaves submit disabled', () => {
    enterInput('#id', 'P002');
    enterInput('#nombre', 'Producto nuevo');

    const resetButton = fixture.nativeElement.querySelector('.reset-btn') as HTMLButtonElement;
    resetButton.click();
    fixture.detectChanges();

    expect(component.product.id).toBe('');
    expect((fixture.nativeElement.querySelector('#id') as HTMLInputElement).value).toBe('');
    expect((fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement).disabled)
      .toBeTrue();
  });

  it('navigates back to the product list', () => {
    component.volver();
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });
});

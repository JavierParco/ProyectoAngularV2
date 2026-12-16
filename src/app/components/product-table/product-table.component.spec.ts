import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ApiService } from '../../api/api.service';
import { Product } from '../../models/product.model';
import { ProductTableComponent } from './product-table.component';

describe('ProductTableComponent', () => {
  let component: ProductTableComponent;
  let fixture: ComponentFixture<ProductTableComponent>;
  let api: jasmine.SpyObj<ApiService>;
  let router: jasmine.SpyObj<Router>;
  let products: Product[];

  beforeEach(async () => {
    products = Array.from({ length: 6 }, (_, index) => ({
      id: `P00${index + 1}`,
      nombre: `Producto ${index + 1}`,
      description: `Descripción de producto ${index + 1}`,
      logo: 'https://example.com/logo.png',
      fechaLib: '2026-12-20',
      fechaRev: '2027-12-20'
    }));
    api = jasmine.createSpyObj<ApiService>('ApiService', ['getAll', 'delete']);
    api.getAll.and.returnValue(of(products));
    api.delete.and.returnValue(of(undefined));
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [ProductTableComponent],
      providers: [
        { provide: ApiService, useValue: api },
        { provide: Router, useValue: router }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads products and limits the default list to five', () => {
    expect(api.getAll).toHaveBeenCalledTimes(1);
    expect(component.productosFiltrados.length).toBe(6);
    expect(component.productosMostrados.length).toBe(5);
  });

  it('filters by ID, name, or description without case sensitivity', () => {
    component.searchText = 'p003';
    component.onSearchTextChange();
    expect(component.productosFiltrados.map(product => product.id)).toEqual(['P003']);

    component.searchText = 'PRODUCTO 4';
    component.onSearchTextChange();
    expect(component.productosFiltrados.map(product => product.id)).toEqual(['P004']);

    component.searchText = 'producto 5';
    component.onSearchTextChange();
    expect(component.productosFiltrados.map(product => product.id)).toEqual(['P005']);
  });

  it('accepts the configured page sizes and displays the selected count', () => {
    component.onPageSizeChange('20');
    expect(component.pageSize).toBe(20);
    expect(component.productosMostrados.length).toBe(6);
    component.onPageSizeChange('7');
    expect(component.pageSize).toBe(20);

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Mostrando 6 de 6 productos');
    const options = fixture.nativeElement.querySelectorAll('option') as NodeListOf<HTMLOptionElement>;
    expect(Array.from(options, option => option.value)).toEqual(['5', '10', '20']);
  });

  it('shows empty states for an empty list and an unmatched search', () => {
    component.products = [];
    component.actualizarFiltrados();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No hay productos registrados');

    component.products = products;
    component.searchText = 'no existe';
    component.actualizarFiltrados();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No se encontraron productos');
  });

  it('shows a loading error and can retry the request', () => {
    api.getAll.and.returnValues(
      throwError(() => new Error('offline')),
      of(products)
    );

    component.cargarProductos();
    expect(component.loadError).toContain('No se pudieron cargar');

    component.cargarProductos();
    expect(component.loadError).toBeNull();
    expect(component.products.length).toBe(6);
  });

  it('navigates to add and edit routes and closes the contextual menu', () => {
    component.irAAgregar();
    expect(router.navigate).toHaveBeenCalledWith(['/add']);

    component.toggleMenu(products[0].id);
    component.edit(products[0].id);
    expect(component.menuAbiertoId).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/edit', products[0].id]);
  });

  it('toggles the contextual menu and opens and cancels delete confirmation', () => {
    component.toggleMenu(products[0].id);
    expect(component.menuAbiertoId).toBe(products[0].id);

    component.confirmarEliminacion(products[0]);
    expect(component.mostrarModal).toBeTrue();
    expect(component.menuAbiertoId).toBeNull();

    component.cancelarEliminacion();
    expect(component.mostrarModal).toBeFalse();
    expect(component.productoAEliminar).toBeNull();
  });

  it('labels the destructive modal action Confirmar', () => {
    component.confirmarEliminacion(products[0]);
    fixture.detectChanges();

    const confirmButton = fixture.nativeElement.querySelector('.btn-confirmar') as HTMLButtonElement;
    expect(confirmButton.textContent.trim()).toBe('Confirmar');
  });

  it('deletes the selected product when the modal Confirmar button is clicked', () => {
    component.confirmarEliminacion(products[0]);
    fixture.detectChanges();

    const confirmButton = fixture.nativeElement.querySelector('.btn-confirmar') as HTMLButtonElement;
    confirmButton.click();

    expect(api.delete).toHaveBeenCalledWith(products[0].id);
    expect(component.mostrarModal).toBeFalse();
  });

  it('does not cancel while a delete request is in progress', () => {
    component.confirmarEliminacion(products[0]);
    component.isDeleting = true;
    component.cancelarEliminacion();

    expect(component.mostrarModal).toBeTrue();
    expect(component.productoAEliminar).toEqual(products[0]);
  });

  it('does not send a delete request when there is no product to delete', () => {
    component.eliminarConfirmado();
    expect(api.delete).not.toHaveBeenCalled();
  });

  it('deletes a product, closes the dialog, and reloads the list', () => {
    component.confirmarEliminacion(products[0]);
    component.eliminarConfirmado();

    expect(api.delete).toHaveBeenCalledWith(products[0].id);
    expect(component.mostrarModal).toBeFalse();
    expect(api.getAll).toHaveBeenCalledTimes(2);
  });

  it('keeps the dialog open and shows an error when deletion fails', () => {
    api.delete.and.returnValue(throwError(() => new Error('offline')));
    component.confirmarEliminacion(products[0]);
    component.eliminarConfirmado();

    expect(component.mostrarModal).toBeTrue();
    expect(component.deleteError).toContain('No se pudo eliminar');
    expect(api.getAll).toHaveBeenCalledTimes(1);
  });
});

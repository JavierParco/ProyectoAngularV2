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
    expect(fixture.nativeElement.textContent).toContain('6 Resultados');
    expect(fixture.nativeElement.textContent).not.toContain('Mostrando');
    component.togglePageSizeMenu();
    fixture.detectChanges();
    const options = fixture.nativeElement.querySelectorAll('.page-size-option') as NodeListOf<HTMLButtonElement>;
    expect(Array.from(options, option => option.textContent?.trim())).toEqual(['5', '10', '20']);
  });

  it('opens the animated page-size menu and applies a selected size', () => {
    const toggle = fixture.nativeElement.querySelector('.page-size-toggle') as HTMLButtonElement;
    toggle.click();
    fixture.detectChanges();

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(fixture.nativeElement.querySelectorAll('[role="option"]').length).toBe(3);

    const option = fixture.nativeElement.querySelector('#page-size-option-10') as HTMLButtonElement;
    option.click();
    fixture.detectChanges();

    expect(component.pageSize).toBe(10);
    expect(component.isPageSizeOpen).toBeFalse();
    expect(component.pageSizeClosing).toBeTrue();
  });

  it('closes the page-size menu when clicking outside', () => {
    component.togglePageSizeMenu();
    fixture.detectChanges();
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(component.isPageSizeOpen).toBeFalse();
    expect(component.pageSizeClosing).toBeTrue();
  });

  it('renders the product columns in the requested order with a blank options heading', () => {
    const headings = Array.from(
      fixture.nativeElement.querySelectorAll('table:not(.skeleton-table) thead th') as NodeListOf<HTMLTableCellElement>,
      heading => heading.textContent?.trim() ?? ''
    );

    expect(headings).toEqual([
      'Logo',
      'Nombre del producto',
      'Descripción',
      'Fecha de liberación',
      'Fecha de reestructuración',
      ''
    ]);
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

  it('closes the contextual menu when clicking outside it', () => {
    component.toggleMenu(products[0].id);
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(component.menuAbiertoId).toBeNull();
  });

  it('closes the menu with Escape and keeps the confirmation open for clicks inside', () => {
    component.toggleMenu(products[0].id);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(component.menuAbiertoId).toBeNull();

    component.confirmarEliminacion(products[0]);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.modal') as HTMLElement)
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(component.mostrarModal).toBeTrue();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(component.mostrarModal).toBeFalse();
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

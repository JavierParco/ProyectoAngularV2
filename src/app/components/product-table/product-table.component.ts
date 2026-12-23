import { Component, ElementRef, HostListener, inject, OnDestroy, OnInit } from '@angular/core';
import { Product } from '../../models/product.model';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../api/api.service';

@Component({
  selector: 'app-product-table',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './product-table.component.html',
  styleUrl: './product-table.component.css'
  
})
export class ProductTableComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private productApi = inject(ApiService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  searchText: string = '';
  pageSize: number = 5;
  readonly pageSizes = [5, 10, 20] as const;
  readonly skeletonRows = [1, 2, 3, 4, 5];
  readonly skeletonColumns = [1, 2, 3, 4, 5, 6];
  isPageSizeOpen = false;
  pageSizeClosing = false;
  private pageSizeCloseTimer: ReturnType<typeof setTimeout> | null = null;

  products: Product[] = [];
  productosFiltrados: Product[] = [];
  isLoading = false;
  loadError: string | null = null;
  deleteError: string | null = null;
  isDeleting = false;

  productoAEliminar: Product | null = null;
  mostrarModal: boolean = false;
  menuAbiertoId: string | null = null;

  ngOnInit(): void {
    this.cargarProductos();
  }

  ngOnDestroy(): void {
    this.clearPageSizeCloseTimer();
  }

  cargarProductos(): void {
    this.isLoading = true;
    this.loadError = null;

    this.productApi.getAll().subscribe({
      next: (data) => {
        this.products = data;
        this.actualizarFiltrados();
        this.isLoading = false;
      },
      error: () => {
        this.products = [];
        this.actualizarFiltrados();
        this.loadError = 'No se pudieron cargar los productos. Inténtalo nuevamente.';
        this.isLoading = false;
      }
    });
  }

  get productosMostrados(): Product[] {
    return this.productosFiltrados.slice(0, this.pageSize);
  }

  actualizarFiltrados(): void {
    const termino = this.searchText.trim().toLocaleLowerCase();

    this.productosFiltrados = this.products
      .filter(p =>
        (p.id?.toLocaleLowerCase() ?? '').includes(termino) ||
        (p.nombre?.toLocaleLowerCase() ?? '').includes(termino) ||
        (p.description?.toLocaleLowerCase() ?? '').includes(termino)
      );
  }

  onSearchTextChange(): void {
    this.actualizarFiltrados();
  }

  onPageSizeChange(value: number | string): void {
    const pageSize = Number(value);
    const selectedSize = this.pageSizes.find(size => size === pageSize);
    if (selectedSize !== undefined) {
      this.pageSize = selectedSize;
    }
  }

  get pageSizeMenuMounted(): boolean {
    return this.isPageSizeOpen || this.pageSizeClosing;
  }

  togglePageSizeMenu(): void {
    if (this.isPageSizeOpen) {
      this.closePageSizeMenu();
      return;
    }

    this.clearPageSizeCloseTimer();
    this.pageSizeClosing = false;
    this.isPageSizeOpen = true;
    setTimeout(() => {
      if (this.isPageSizeOpen) {
        this.focusPageSizeOption(this.pageSize);
      }
    });
  }

  selectPageSize(size: number): void {
    this.onPageSizeChange(size);
    this.closePageSizeMenu();
    this.focusPageSizeToggle();
  }

  onPageSizeToggleKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return;
    }

    event.preventDefault();
    if (!this.isPageSizeOpen) {
      this.togglePageSizeMenu();
      return;
    }

    this.focusPageSizeOption(this.pageSize);
  }

  onPageSizeOptionKeydown(event: KeyboardEvent, currentSize: number): void {
    const currentIndex = this.pageSizes.findIndex(size => size === currentSize);
    let nextIndex: number | null = null;

    if (event.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % this.pageSizes.length;
    } else if (event.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + this.pageSizes.length) % this.pageSizes.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = this.pageSizes.length - 1;
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.closePageSizeMenu();
      this.focusPageSizeToggle();
      return;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      this.focusPageSizeOption(this.pageSizes[nextIndex]);
    }
  }

  irAAgregar(): void {
    this.router.navigate(['/add']);
  }

  edit(id: string): void {
    this.cerrarMenu();
    this.router.navigate(['/edit', id]);
  }

  toggleMenu(id: string): void {
    this.menuAbiertoId = this.menuAbiertoId === id ? null : id;
  }

  cerrarMenu(): void {
    this.menuAbiertoId = null;
  }

  @HostListener('document:click', ['$event'])
  cerrarMenuAlHacerClickFuera(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof Element)) {
      this.cerrarMenu();
      this.closePageSizeMenu();
      return;
    }

    if (!target.closest('.dropdown')) {
      this.cerrarMenu();
    }

    if (!target.closest('.page-size-select')) {
      this.closePageSizeMenu();
    }
  }

  @HostListener('document:keydown.escape')
  cerrarAlPresionarEscape(): void {
    if (this.mostrarModal) {
      this.cancelarEliminacion();
      return;
    }

    this.cerrarMenu();
    if (this.isPageSizeOpen) {
      this.closePageSizeMenu();
      this.focusPageSizeToggle();
    }
  }

  private closePageSizeMenu(): void {
    if (!this.isPageSizeOpen) {
      return;
    }

    this.isPageSizeOpen = false;
    this.pageSizeClosing = true;
    this.clearPageSizeCloseTimer();
    this.pageSizeCloseTimer = setTimeout(() => {
      this.pageSizeClosing = false;
      this.pageSizeCloseTimer = null;
    }, 180);
  }

  private clearPageSizeCloseTimer(): void {
    if (this.pageSizeCloseTimer !== null) {
      clearTimeout(this.pageSizeCloseTimer);
      this.pageSizeCloseTimer = null;
    }
  }

  private focusPageSizeOption(size: number): void {
    this.host.nativeElement
      .querySelector<HTMLButtonElement>(`#page-size-option-${size}`)
      ?.focus();
  }

  private focusPageSizeToggle(): void {
    this.host.nativeElement.querySelector<HTMLButtonElement>('.page-size-toggle')?.focus();
  }

  confirmarEliminacion(product: Product): void {
    this.productoAEliminar = product;
    this.deleteError = null;
    this.cerrarMenu();
    this.mostrarModal = true;
  }

  cancelarEliminacion(): void {
    if (this.isDeleting) {
      return;
    }

    this.productoAEliminar = null;
    this.deleteError = null;
    this.mostrarModal = false;
  }

  eliminarConfirmado(): void {
    if (!this.productoAEliminar || this.isDeleting) {
      return;
    }

    this.isDeleting = true;
    this.deleteError = null;

    this.productApi.delete(this.productoAEliminar.id).subscribe({
      next: () => {
        this.isDeleting = false;
        this.mostrarModal = false;
        this.productoAEliminar = null;
        this.cargarProductos();
      },
      error: () => {
        this.isDeleting = false;
        this.deleteError = 'No se pudo eliminar el producto. Inténtalo nuevamente.';
      }
    });
  }
}

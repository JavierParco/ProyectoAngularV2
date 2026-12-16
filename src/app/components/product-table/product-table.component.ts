import { Component, inject, OnInit } from '@angular/core';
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
export class ProductTableComponent implements OnInit {
  private router = inject(Router);
  private productApi = inject(ApiService);

  searchText: string = '';
  pageSize: number = 5;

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
    if ([5, 10, 20].includes(pageSize)) {
      this.pageSize = pageSize;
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

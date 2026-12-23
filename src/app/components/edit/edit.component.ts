import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../api/api.service';
import { Product } from '../../models/product.model';
import { DatePickerComponent } from '../date-picker/date-picker.component';
import { ProductFormErrors, validateProduct } from '../product-form.validation';

@Component({
  selector: 'app-edit',
  standalone: true,
  imports: [FormsModule, CommonModule, DatePickerComponent],
  templateUrl: './edit.component.html',
  styleUrl: './edit.component.css'
})
export class EditComponent implements OnInit {
  product: Product = {
    id: '',
    nombre: '',
    description: '',
    logo: '',
    fechaLib: '',
    fechaRev: ''
  };

  errors: ProductFormErrors = {};
  touchedFields: Partial<Record<keyof Product, boolean>> = {};
  hasSubmitted = false;
  isLoading = true;
  isSaving = false;
  loadError: string | null = null;
  submitError: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private apiService: ApiService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.cargarProducto();
  }

  cargarProducto(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loadError = 'No se encontró el ID del producto.';
      this.isLoading = false;
      return;
    }

    this.isLoading = true;
    this.loadError = null;

    this.apiService.getById(id).subscribe({
      next: (producto) => {
        this.product = {
          ...producto,
          fechaLib: String(producto.fechaLib).slice(0, 10),
          fechaRev: String(producto.fechaRev).slice(0, 10)
        };
        this.isLoading = false;
      },
      error: () => {
        this.loadError = 'No se pudo cargar el producto. Inténtalo nuevamente.';
        this.isLoading = false;
      }
    });
  }

  enviarFormulario(): void {
    if (this.isLoading || this.loadError || this.isSaving) {
      return;
    }

    this.hasSubmitted = true;
    this.errors = validateProduct(this.product, [], this.product.id);
    this.submitError = null;

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    const productToUpdate: Product = {
      ...this.product,
      id: this.product.id.trim(),
      nombre: this.product.nombre.trim(),
      description: this.product.description.trim(),
      logo: this.product.logo.trim()
    };
    this.isSaving = true;

    this.apiService.update(productToUpdate).subscribe({
      next: () => this.router.navigate(['/']),
      error: () => {
        this.submitError = 'No se pudieron guardar los cambios. Inténtalo nuevamente.';
        this.isSaving = false;
      }
    });
  }

  volver(): void {
    this.router.navigate(['/']);
  }

  actualizarCampo(campo: keyof Product, valor: string): void {
    this.product = { ...this.product, [campo]: valor };
    this.touchedFields = { ...this.touchedFields, [campo]: true };
    this.errors = validateProduct(this.product, [], this.product.id);
    this.submitError = null;
  }

  marcarCampoTocado(campo: keyof Product): void {
    this.touchedFields = { ...this.touchedFields, [campo]: true };
    this.errors = validateProduct(this.product, [], this.product.id);
  }

  mostrarError(campo: keyof Product): boolean {
    return this.hasSubmitted ||
      Boolean(this.touchedFields[campo]) ||
      (campo === 'fechaRev' && Boolean(this.touchedFields.fechaLib));
  }
}

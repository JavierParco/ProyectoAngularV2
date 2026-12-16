import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService } from '../../api/api.service';
import { Product } from '../../models/product.model';
import {
  ProductFormErrors,
  validateProduct,
  validateProductFields
} from '../product-form.validation';

@Component({
  selector: 'app-agregar',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './agregar.component.html',
  styleUrl: './agregar.component.css'
})
export class AgregarComponent implements OnInit {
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
  isLoadingIds = false;
  isSaving = false;
  idsError: string | null = null;
  submitError: string | null = null;
  listaIdsExistentes: string[] = [];

  constructor(private apiService: ApiService, private router: Router) {}

  get formularioValido(): boolean {
    return !this.isLoadingIds &&
      !this.idsError &&
      !this.isSaving &&
      Object.keys(validateProductFields(this.product, this.listaIdsExistentes)).length === 0;
  }

  ngOnInit(): void {
    this.cargarIdsExistentes();
  }

  cargarIdsExistentes(): void {
    this.isLoadingIds = true;
    this.idsError = null;

    this.apiService.getAll().subscribe({
      next: (productos: Product[]) => {
        this.listaIdsExistentes = productos.map(producto => producto.id);
        this.isLoadingIds = false;
        this.actualizarErrores();
      },
      error: () => {
        this.idsError = 'No se pudieron verificar los ID existentes.';
        this.isLoadingIds = false;
      }
    });
  }

  enviarFormulario(): void {
    if (this.isLoadingIds || this.idsError || this.isSaving) {
      return;
    }

    this.errors = validateProduct(this.product, this.listaIdsExistentes);
    this.submitError = null;

    if (Object.keys(this.errors).length > 0) {
      this.touchedFields = {
        id: true,
        nombre: true,
        description: true,
        logo: true,
        fechaLib: true,
        fechaRev: true
      };
      return;
    }

    const productToCreate = this.normalizarProducto();
    this.isSaving = true;

    this.apiService.create(productToCreate).subscribe({
      next: () => this.router.navigate(['/']),
      error: () => {
        this.submitError = 'No se pudo guardar el producto. Inténtalo nuevamente.';
        this.isSaving = false;
      }
    });
  }

  reiniciarFormulario(): void {
    this.product = {
      id: '',
      nombre: '',
      description: '',
      logo: '',
      fechaLib: '',
      fechaRev: ''
    };
    this.errors = {};
    this.touchedFields = {};
    this.submitError = null;
  }

  actualizarCampo(campo: keyof Product, valor: string): void {
    this.product = { ...this.product, [campo]: valor };
    this.actualizarErrores(campo);
  }

  marcarCampoTocado(campo: keyof Product): void {
    this.touchedFields = { ...this.touchedFields, [campo]: true };
    this.actualizarErrores();
  }

  private actualizarErrores(campoEditado?: keyof Product): void {
    const erroresAnteriores = this.errors;
    this.errors = validateProductFields(this.product, this.listaIdsExistentes);

    if (campoEditado !== 'fechaLib' && this.product.fechaLib && erroresAnteriores.fechaLib) {
      this.errors.fechaLib = erroresAnteriores.fechaLib;
    }

    if (
      campoEditado !== 'fechaLib' &&
      campoEditado !== 'fechaRev' &&
      this.product.fechaRev &&
      erroresAnteriores.fechaRev
    ) {
      this.errors.fechaRev = erroresAnteriores.fechaRev;
    }

    this.submitError = null;
  }

  private normalizarProducto(): Product {
    return {
      ...this.product,
      id: this.product.id.trim(),
      nombre: this.product.nombre.trim(),
      description: this.product.description.trim(),
      logo: this.product.logo.trim()
    };
  }

  volver(): void {
    this.router.navigate(['/']);
  }
}
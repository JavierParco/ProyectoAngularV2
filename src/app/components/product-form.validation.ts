import { Product } from '../models/product.model';

export type ProductFormErrors = Partial<Record<keyof Product, string>>;

export function validateProduct(
  product: Product,
  existingIds: readonly string[] = [],
  currentId?: string
): ProductFormErrors {
  const errors = validateProductFields(product, existingIds, currentId);
  const today = getLocalDateOnly();

  if (product.fechaLib && !isValidDateOnly(product.fechaLib)) {
    errors.fechaLib = 'Ingresa una fecha de liberación válida.';
  } else if (product.fechaLib && product.fechaLib < today) {
    errors.fechaLib = 'La fecha de liberación no puede ser anterior a hoy.';
  }

  if (product.fechaRev && !isValidDateOnly(product.fechaRev)) {
    errors.fechaRev = 'Ingresa una fecha de revisión válida.';
  } else if (
    product.fechaLib &&
    product.fechaRev &&
    isValidDateOnly(product.fechaLib) &&
    isValidDateOnly(product.fechaRev) &&
    product.fechaRev !== addOneYear(product.fechaLib)
  ) {
    errors.fechaRev = 'La revisión debe ser exactamente un año después de la liberación.';
  }

  return errors;
}

export function validateProductFields(
  product: Product,
  existingIds: readonly string[] = [],
  currentId?: string
): ProductFormErrors {
  const errors: ProductFormErrors = {};
  const id = product.id.trim();
  const nombre = product.nombre.trim();
  const description = product.description.trim();
  const isUnchangedId = currentId !== undefined && product.id === currentId;

  if (!isUnchangedId && (id.length < 3 || id.length > 10)) {
    errors.id = 'El ID debe tener entre 3 y 10 caracteres.';
  } else if (existingIds.some(existingId => existingId === id && existingId !== currentId)) {
    errors.id = 'Ya existe un producto con este ID.';
  }

  if (nombre.length < 5 || nombre.length > 100) {
    errors.nombre = 'El nombre debe tener entre 5 y 100 caracteres.';
  }

  if (description.length < 10 || description.length > 200) {
    errors.description = 'La descripción debe tener entre 10 y 200 caracteres.';
  }

  if (!product.logo.trim()) {
    errors.logo = 'La URL del logo es obligatoria.';
  }

  if (!product.fechaLib) {
    errors.fechaLib = 'La fecha de liberación es obligatoria.';
  }

  if (!product.fechaRev) {
    errors.fechaRev = 'La fecha de revisión es obligatoria.';
  }

  return errors;
}

function isValidDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
}

function getLocalDateOnly(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function addOneYear(dateOnly: string): string {
  const [year, month, day] = dateOnly.split('-').map(Number);
  const nextYear = year + 1;
  const lastDayOfMonth = new Date(Date.UTC(nextYear, month, 0)).getUTCDate();
  const reviewDay = Math.min(day, lastDayOfMonth);

  return `${nextYear}-${String(month).padStart(2, '0')}-${String(reviewDay).padStart(2, '0')}`;
}

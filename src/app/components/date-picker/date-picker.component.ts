import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  forwardRef,
  HostListener,
  inject,
  Input,
  OnDestroy,
  Output
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

interface CalendarDay {
  value: string;
  number: number;
  inCurrentMonth: boolean;
  isSelected: boolean;
  isToday: boolean;
  accessibleLabel: string;
}

const monthFormatter = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' });
const displayDateFormatter = new Intl.DateTimeFormat('es', { dateStyle: 'medium' });
const accessibleDateFormatter = new Intl.DateTimeFormat('es', { dateStyle: 'full' });

@Component({
  selector: 'app-date-picker',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './date-picker.component.html',
  styleUrl: './date-picker.component.css',
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => DatePickerComponent),
    multi: true
  }]
})
export class DatePickerComponent implements ControlValueAccessor, OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private closeTimer: ReturnType<typeof setTimeout> | null = null;
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  @Input() controlId = 'date-picker';
  @Input() ariaLabel = 'Seleccionar fecha';
  @Input() invalid = false;
  @Input() required = false;
  @Input() describedBy: string | null = null;
  @Output() fieldTouched = new EventEmitter<void>();

  readonly weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  readonly today = toDateOnly(new Date());
  selectedDate = '';
  visibleMonth = startOfMonth(new Date());
  calendarDays = this.buildCalendarDays();
  isOpen = false;
  isClosing = false;
  disabled = false;

  get calendarMounted(): boolean {
    return this.isOpen || this.isClosing;
  }

  get calendarTitle(): string {
    return monthFormatter.format(this.visibleMonth);
  }

  ngOnDestroy(): void {
    this.clearCloseTimer();
  }

  writeValue(value: unknown): void {
    this.selectedDate = typeof value === 'string' && parseDateOnly(value) ? value : '';
    const selected = parseDateOnly(this.selectedDate);
    this.visibleMonth = startOfMonth(selected ?? new Date());
    this.calendarDays = this.buildCalendarDays();
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  toggleCalendar(): void {
    if (this.disabled) {
      return;
    }

    if (this.isOpen) {
      this.closeCalendar();
      return;
    }

    this.clearCloseTimer();
    this.isClosing = false;
    this.isOpen = true;
    setTimeout(() => {
      if (this.isOpen) {
        this.focusDate(this.selectedDate || this.today);
      }
    });
  }

  changeMonth(offset: number): void {
    this.visibleMonth = new Date(
      this.visibleMonth.getFullYear(),
      this.visibleMonth.getMonth() + offset,
      1
    );
    this.calendarDays = this.buildCalendarDays();
  }

  selectDate(value: string): void {
    if (this.disabled || !parseDateOnly(value)) {
      return;
    }

    this.selectedDate = value;
    const selected = parseDateOnly(value);
    if (selected) {
      this.visibleMonth = startOfMonth(selected);
    }
    this.calendarDays = this.buildCalendarDays();
    this.onChange(value);
    this.closeCalendar(true);
  }

  clearDate(): void {
    if (!this.selectedDate) {
      return;
    }

    this.selectedDate = '';
    this.visibleMonth = startOfMonth(new Date());
    this.calendarDays = this.buildCalendarDays();
    this.onChange('');
    this.closeCalendar(true);
  }

  onDayKeydown(event: KeyboardEvent, value: string): void {
    const date = parseDateOnly(value);
    if (!date) {
      return;
    }

    let targetDate: Date | null = null;
    if (event.key === 'ArrowLeft') {
      targetDate = addDays(date, -1);
    } else if (event.key === 'ArrowRight') {
      targetDate = addDays(date, 1);
    } else if (event.key === 'ArrowUp') {
      targetDate = addDays(date, -7);
    } else if (event.key === 'ArrowDown') {
      targetDate = addDays(date, 7);
    } else if (event.key === 'Home') {
      targetDate = addDays(date, -((date.getDay() + 6) % 7));
    } else if (event.key === 'End') {
      targetDate = addDays(date, 6 - ((date.getDay() + 6) % 7));
    }

    if (!targetDate) {
      return;
    }

    event.preventDefault();
    const changedMonth = targetDate.getMonth() !== this.visibleMonth.getMonth() ||
      targetDate.getFullYear() !== this.visibleMonth.getFullYear();
    if (changedMonth) {
      const targetValue = toDateOnly(targetDate);
      this.visibleMonth = startOfMonth(targetDate);
      this.calendarDays = this.buildCalendarDays();
      setTimeout(() => this.focusDate(targetValue));
      return;
    }
    this.focusDate(toDateOnly(targetDate));
  }

  @HostListener('document:click', ['$event'])
  closeOnOutsideClick(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof Node) || !this.host.nativeElement.contains(target)) {
      this.closeCalendar();
    }
  }

  @HostListener('document:focusin', ['$event'])
  closeOnFocusOutside(event: FocusEvent): void {
    const target = event.target;
    if (!(target instanceof Node) || !this.host.nativeElement.contains(target)) {
      this.closeCalendar();
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  closeOnEscape(event: KeyboardEvent): void {
    if (!this.isOpen) {
      return;
    }

    event.preventDefault();
    this.closeCalendar(true);
  }

  formatSelectedDate(): string {
    const date = parseDateOnly(this.selectedDate);
    return date ? displayDateFormatter.format(date) : '';
  }

  private buildCalendarDays(): CalendarDay[] {
    const firstOfMonth = startOfMonth(this.visibleMonth);
    const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
    const gridStart = new Date(
      firstOfMonth.getFullYear(),
      firstOfMonth.getMonth(),
      1 - mondayOffset
    );

    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(
        gridStart.getFullYear(),
        gridStart.getMonth(),
        gridStart.getDate() + index
      );
      const value = toDateOnly(date);

      return {
        value,
        number: date.getDate(),
        inCurrentMonth: date.getMonth() === this.visibleMonth.getMonth(),
        isSelected: value === this.selectedDate,
        isToday: value === this.today,
        accessibleLabel: accessibleDateFormatter.format(date)
      };
    });
  }

  private closeCalendar(restoreFocus = false): void {
    if (!this.isOpen) {
      return;
    }

    this.isOpen = false;
    this.isClosing = true;
    this.onTouched();
    this.fieldTouched.emit();
    if (restoreFocus) {
      this.host.nativeElement.querySelector<HTMLButtonElement>('.date-picker-control')?.focus();
    }

    this.clearCloseTimer();
    this.closeTimer = setTimeout(() => {
      this.isClosing = false;
      this.closeTimer = null;
    }, 190);
  }

  private focusDate(value: string): void {
    this.host.nativeElement
      .querySelector<HTMLButtonElement>(`#${this.controlId}-day-${value}`)
      ?.focus();
  }

  private clearCloseTimer(): void {
    if (this.closeTimer !== null) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }
  }
}

function parseDateOnly(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);

  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

function toDateOnly(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

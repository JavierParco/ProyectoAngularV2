import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DatePickerComponent } from './date-picker.component';

describe('DatePickerComponent', () => {
  let component: DatePickerComponent;
  let fixture: ComponentFixture<DatePickerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DatePickerComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(DatePickerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('selects a calendar date, updates the form value, and closes smoothly', () => {
    const onChange = jasmine.createSpy('onChange');
    const onTouched = jasmine.createSpy('onTouched');
    const fieldTouched = jasmine.createSpy('fieldTouched');
    component.registerOnChange(onChange);
    component.registerOnTouched(onTouched);
    component.fieldTouched.subscribe(fieldTouched);

    (fixture.nativeElement.querySelector('.date-picker-control') as HTMLButtonElement).click();
    fixture.detectChanges();
    (fixture.nativeElement.querySelector(`#date-picker-day-${component.today}`) as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(component.selectedDate).toBe(component.today);
    expect(onChange).toHaveBeenCalledWith(component.today);
    expect(onTouched).toHaveBeenCalled();
    expect(fieldTouched).toHaveBeenCalled();
    expect(component.isOpen).toBeFalse();
    expect(component.isClosing).toBeTrue();
  });

  it('closes on Escape and restores focus to the date control', () => {
    const control = fixture.nativeElement.querySelector('.date-picker-control') as HTMLButtonElement;
    control.click();
    fixture.detectChanges();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(component.isOpen).toBeFalse();
    expect(component.isClosing).toBeTrue();
    expect(document.activeElement).toBe(control);
  });

  it('closes with the exit transition when focus moves outside the calendar', () => {
    const onTouched = jasmine.createSpy('onTouched');
    component.registerOnTouched(onTouched);
    (fixture.nativeElement.querySelector('.date-picker-control') as HTMLButtonElement).click();
    fixture.detectChanges();

    document.body.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    fixture.detectChanges();

    expect(component.isOpen).toBeFalse();
    expect(component.isClosing).toBeTrue();
    expect(onTouched).toHaveBeenCalled();
  });
});

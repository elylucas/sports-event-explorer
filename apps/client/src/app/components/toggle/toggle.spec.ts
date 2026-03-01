import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { ToggleComponent } from './toggle';

describe('ToggleComponent', () => {
  let fixture: ComponentFixture<ToggleComponent>;
  let component: ToggleComponent;
  let button: HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToggleComponent, ReactiveFormsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(ToggleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    button = fixture.nativeElement.querySelector('button');
  });

  it('renders with aria-checked="false" by default', () => {
    expect(button.getAttribute('aria-checked')).toBe('false');
  });

  describe('toggle()', () => {
    it('toggles checked false → true on click', () => {
      button.click();
      fixture.detectChanges();
      expect(component.checked()).toBe(true);
      expect(button.getAttribute('aria-checked')).toBe('true');
    });

    it('toggles checked true → false on a second click', () => {
      button.click();
      button.click();
      fixture.detectChanges();
      expect(component.checked()).toBe(false);
      expect(button.getAttribute('aria-checked')).toBe('false');
    });
  });

  describe('ControlValueAccessor', () => {
    it('writeValue(true) updates checked signal', () => {
      component.writeValue(true);
      fixture.detectChanges();
      expect(component.checked()).toBe(true);
      expect(button.getAttribute('aria-checked')).toBe('true');
    });

    it('writeValue(false) updates checked signal', () => {
      component.writeValue(true);
      component.writeValue(false);
      fixture.detectChanges();
      expect(component.checked()).toBe(false);
    });

    it('fires onChange with new value when toggled', () => {
      const onChange = vi.fn();
      component.registerOnChange(onChange);

      button.click();
      expect(onChange).toHaveBeenCalledWith(true);

      button.click();
      expect(onChange).toHaveBeenCalledWith(false);
    });

    it('fires onTouched when toggled', () => {
      const onTouched = vi.fn();
      component.registerOnTouched(onTouched);
      button.click();
      expect(onTouched).toHaveBeenCalledTimes(1);
    });
  });

  describe('disabled state', () => {
    beforeEach(() => {
      component.setDisabledState(true);
      fixture.detectChanges();
    });

    it('adds disabled attribute to the button', () => {
      expect(button.disabled).toBe(true);
    });

    it('does not fire onChange when clicked while disabled', () => {
      const onChange = vi.fn();
      component.registerOnChange(onChange);
      button.click();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('does not change checked value when clicked while disabled', () => {
      const before = component.checked();
      button.click();
      expect(component.checked()).toBe(before);
    });
  });

  describe('label input', () => {
    it('renders the default label "Live only"', () => {
      const label = fixture.nativeElement.querySelector('.toggle-label');
      expect(label.textContent.trim()).toBe('Live only');
    });
  });
});

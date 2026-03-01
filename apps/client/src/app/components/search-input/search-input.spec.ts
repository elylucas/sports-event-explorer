import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SearchInputComponent } from './search-input';

describe('SearchInputComponent', () => {
  let fixture: ComponentFixture<SearchInputComponent>;
  let component: SearchInputComponent;
  let input: HTMLInputElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SearchInputComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SearchInputComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    input = fixture.nativeElement.querySelector('input');
  });

  const getClearButton = (): HTMLButtonElement | null =>
    fixture.nativeElement.querySelector('.clear-btn');

  it('renders an empty input by default', () => {
    expect(input.value).toBe('');
  });

  describe('writeValue()', () => {
    it('updates the input value', () => {
      component.writeValue('cycling');
      fixture.detectChanges();
      expect(input.value).toBe('cycling');
      expect(component.value()).toBe('cycling');
    });

    it('treats null/undefined as empty string', () => {
      component.writeValue(null as unknown as string);
      fixture.detectChanges();
      expect(component.value()).toBe('');
    });
  });

  describe('typing in the input', () => {
    it('fires onChange with the new value', () => {
      const onChange = vi.fn();
      component.registerOnChange(onChange);

      input.value = 'wrestling';
      input.dispatchEvent(new Event('input'));

      expect(onChange).toHaveBeenCalledWith('wrestling');
      expect(component.value()).toBe('wrestling');
    });
  });

  describe('clear button', () => {
    it('is hidden when the value is empty', () => {
      expect(getClearButton()).toBeNull();
    });

    it('is visible when the value is non-empty', () => {
      component.writeValue('test');
      fixture.detectChanges();
      expect(getClearButton()).not.toBeNull();
    });

    it('resets value to empty string and calls onChange on click', () => {
      const onChange = vi.fn();
      component.registerOnChange(onChange);
      component.writeValue('test');
      fixture.detectChanges();

      getClearButton()!.click();
      fixture.detectChanges();

      expect(component.value()).toBe('');
      expect(onChange).toHaveBeenCalledWith('');
      expect(getClearButton()).toBeNull();
    });

    it('has aria-label="Clear search"', () => {
      component.writeValue('test');
      fixture.detectChanges();
      expect(getClearButton()!.getAttribute('aria-label')).toBe('Clear search');
    });
  });

  describe('accessibility', () => {
    it('input has the default aria-label', () => {
      expect(input.getAttribute('aria-label')).toBe('Search events');
    });
  });
});

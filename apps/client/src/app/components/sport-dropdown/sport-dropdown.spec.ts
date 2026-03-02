import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SportDropdownComponent } from './sport-dropdown';

describe('SportDropdownComponent', () => {
  let fixture: ComponentFixture<SportDropdownComponent>;
  let component: SportDropdownComponent;

  const SPORTS = ['Basketball', 'Wrestling', 'Swimming', 'Cycling'];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SportDropdownComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SportDropdownComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('options', SPORTS);
    fixture.detectChanges();
  });

  const getTrigger = (): HTMLButtonElement =>
    fixture.nativeElement.querySelector('.dropdown-trigger');

  const getPanel = (): HTMLElement | null =>
    fixture.nativeElement.querySelector('.dropdown-panel');

  const getSearchInput = (): HTMLInputElement | null =>
    fixture.nativeElement.querySelector('.search-input');

  const getOptions = (): NodeListOf<HTMLElement> =>
    fixture.nativeElement.querySelectorAll('.option');

  const openDropdown = () => {
    getTrigger().click();
    fixture.detectChanges();
  };

  it('shows placeholder text when no value is selected', () => {
    expect(getTrigger().textContent).toContain('Select an option');
  });

  it('panel is closed by default', () => {
    expect(component.isOpen()).toBe(false);
    expect(getPanel()).toBeNull();
  });

  it('aria-expanded is false when closed', () => {
    expect(getTrigger().getAttribute('aria-expanded')).toBe('false');
  });

  describe('open / close', () => {
    it('clicking the trigger opens the panel and sets aria-expanded to true', () => {
      openDropdown();
      expect(component.isOpen()).toBe(true);
      expect(getTrigger().getAttribute('aria-expanded')).toBe('true');
      expect(getPanel()).not.toBeNull();
    });

    it('clicking the trigger again closes the panel', () => {
      openDropdown();
      getTrigger().click();
      fixture.detectChanges();
      expect(component.isOpen()).toBe(false);
      expect(getPanel()).toBeNull();
    });

    it('Escape key closes the panel', () => {
      openDropdown();
      getSearchInput()!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      );
      fixture.detectChanges();
      expect(component.isOpen()).toBe(false);
    });

    it('clicking outside the dropdown closes the panel', () => {
      openDropdown();
      document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      fixture.detectChanges();
      expect(component.isOpen()).toBe(false);
    });
  });

  describe('search filtering', () => {
    it('typing in the search input filters the visible options', () => {
      openDropdown();
      const searchInput = getSearchInput()!;
      searchInput.value = 'wrest';
      searchInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      const options = getOptions();
      expect(options.length).toBe(1);
      expect(options[0].textContent).toContain('Wrestling');
    });

    it('search is case-insensitive', () => {
      openDropdown();
      const searchInput = getSearchInput()!;
      searchInput.value = 'SWIM';
      searchInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(getOptions().length).toBe(1);
      expect(getOptions()[0].textContent).toContain('Swimming');
    });

    it('shows all options when search text is cleared', () => {
      openDropdown();
      const searchInput = getSearchInput()!;
      searchInput.value = 'wrest';
      searchInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      searchInput.value = '';
      searchInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(getOptions().length).toBe(SPORTS.length);
    });

    it('shows "No results" when no options match the search', () => {
      openDropdown();
      const searchInput = getSearchInput()!;
      searchInput.value = 'zzzunknown';
      searchInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.no-options')).not.toBeNull();
    });
  });

  describe('option selection', () => {
    it('clicking an option updates the displayed value in the trigger', () => {
      openDropdown();
      (getOptions()[0] as HTMLElement).click(); // Basketball
      fixture.detectChanges();
      expect(getTrigger().textContent).toContain('Basketball');
    });

    it('clicking an option emits onChange with the option value', () => {
      const onChange = vi.fn();
      component.registerOnChange(onChange);

      openDropdown();
      (getOptions()[1] as HTMLElement).click(); // Wrestling
      expect(onChange).toHaveBeenCalledWith('Wrestling');
    });

    it('clicking an option closes the panel', () => {
      openDropdown();
      (getOptions()[0] as HTMLElement).click();
      fixture.detectChanges();
      expect(component.isOpen()).toBe(false);
    });

    it('selected option shows a checkmark', () => {
      openDropdown();
      (getOptions()[0] as HTMLElement).click(); // select Basketball
      fixture.detectChanges();

      openDropdown(); // re-open to inspect
      const firstOption = getOptions()[0];
      expect(firstOption.querySelector('.checkmark')).not.toBeNull();
    });

    it('selected option has aria-selected="true"', () => {
      openDropdown();
      (getOptions()[2] as HTMLElement).click(); // select Swimming
      fixture.detectChanges();

      openDropdown();
      expect(getOptions()[2].getAttribute('aria-selected')).toBe('true');
    });

    it('clicking a selected option again deselects it and emits null', () => {
      const onChange = vi.fn();
      component.registerOnChange(onChange);

      openDropdown();
      (getOptions()[0] as HTMLElement).click(); // select
      fixture.detectChanges();
      onChange.mockClear();

      openDropdown();
      (getOptions()[0] as HTMLElement).click(); // deselect
      expect(onChange).toHaveBeenCalledWith(null);
      expect(component.selectedValue()).toBeNull();
    });
  });

  describe('keyboard navigation', () => {
    it('ArrowDown from search input sets activeIndex to 0', () => {
      openDropdown();
      getSearchInput()!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      fixture.detectChanges();
      expect(component.activeIndex()).toBe(0);
    });

    it('ArrowDown clamps at the last option index', () => {
      openDropdown();
      const searchInput = getSearchInput()!;
      for (let i = 0; i < SPORTS.length + 5; i++) {
        searchInput.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
        );
      }
      fixture.detectChanges();
      expect(component.activeIndex()).toBe(SPORTS.length - 1);
    });

    it('ArrowUp decrements activeIndex and clamps at -1', () => {
      openDropdown();
      const searchInput = getSearchInput()!;
      searchInput.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      searchInput.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })
      );
      searchInput.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })
      );
      fixture.detectChanges();
      expect(component.activeIndex()).toBe(-1);
    });

    it('Enter selects the active option and closes the panel', () => {
      const onChange = vi.fn();
      component.registerOnChange(onChange);

      openDropdown();
      const searchInput = getSearchInput()!;
      searchInput.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      searchInput.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
      );
      fixture.detectChanges();

      expect(onChange).toHaveBeenCalledWith('Basketball');
      expect(component.isOpen()).toBe(false);
    });

    it('Enter without an active option does nothing', () => {
      const onChange = vi.fn();
      component.registerOnChange(onChange);

      openDropdown();
      getSearchInput()!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
      );
      expect(onChange).not.toHaveBeenCalled();
      expect(component.isOpen()).toBe(true);
    });
  });

  describe('writeValue', () => {
    it('sets the selected value and shows it in the trigger', () => {
      component.writeValue('Swimming');
      fixture.detectChanges();
      expect(component.selectedValue()).toBe('Swimming');
      expect(getTrigger().textContent).toContain('Swimming');
    });

    it('writeValue(null) clears the selection', () => {
      component.writeValue('Swimming');
      component.writeValue(null);
      fixture.detectChanges();
      expect(component.selectedValue()).toBeNull();
      expect(getTrigger().textContent).toContain('Select an option');
    });
  });

  describe('accessibility', () => {
    it('trigger has role="combobox"', () => {
      expect(getTrigger().getAttribute('role')).toBe('combobox');
    });

    it('trigger has aria-haspopup="listbox"', () => {
      expect(getTrigger().getAttribute('aria-haspopup')).toBe('listbox');
    });

    it('trigger has aria-controls pointing to the listbox', () => {
      expect(getTrigger().getAttribute('aria-controls')).toBe(component.listboxId);
    });

    it('listbox has role="listbox"', () => {
      openDropdown();
      const listbox = fixture.nativeElement.querySelector('[role="listbox"]');
      expect(listbox).not.toBeNull();
    });

    it('options have role="option"', () => {
      openDropdown();
      const options = fixture.nativeElement.querySelectorAll('[role="option"]');
      expect(options.length).toBeGreaterThan(0);
    });

    it('search input has aria-label="Search sports"', () => {
      openDropdown();
      expect(getSearchInput()!.getAttribute('aria-label')).toBe('Search sports');
    });

    it('search input has aria-controls pointing to the listbox', () => {
      openDropdown();
      expect(getSearchInput()!.getAttribute('aria-controls')).toBe(component.listboxId);
    });

    it('search input sets aria-activedescendant to active option id', () => {
      openDropdown();
      const searchInput = getSearchInput()!;

      expect(searchInput.getAttribute('aria-activedescendant')).toBeNull();

      searchInput.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      fixture.detectChanges();

      expect(searchInput.getAttribute('aria-activedescendant')).toBe(component.getOptionId(0));
    });
  });
});

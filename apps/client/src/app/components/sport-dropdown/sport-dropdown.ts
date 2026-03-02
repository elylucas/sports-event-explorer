import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  HostListener,
  inject,
  input,
  signal,
  ViewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

let nextDropdownId = 0;

@Component({
  selector: 'app-sport-dropdown',
  templateUrl: './sport-dropdown.html',
  styleUrl: './sport-dropdown.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SportDropdownComponent),
      multi: true,
    },
  ],
})
export class SportDropdownComponent implements ControlValueAccessor {
  readonly options = input<string[]>([]);
  readonly placeholder = input<string>('Select an option');

  readonly listboxId = `sport-listbox-${nextDropdownId++}`;

  readonly isOpen = signal(false);
  readonly selectedValue = signal<string | null>(null);
  readonly searchText = signal('');
  readonly disabled = signal(false);
  readonly activeIndex = signal(-1);

  readonly filteredOptions = computed(() => {
    const search = this.searchText().toLowerCase();
    return search
      ? this.options().filter((o) => o.toLowerCase().includes(search))
      : this.options();
  });

  readonly activeOptionId = computed(() => {
    const index = this.activeIndex();
    return index >= 0 && index < this.filteredOptions().length
      ? this.getOptionId(index)
      : null;
  });

  @ViewChild('searchInput')
  private searchInputRef?: ElementRef<HTMLInputElement>;

  @ViewChild('trigger')
  private triggerRef?: ElementRef<HTMLButtonElement>;

  private readonly elementRef = inject(ElementRef);

  private onChange: (value: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  @HostListener('document:click', ['$event.target'])
  onDocumentClick(target: EventTarget | null): void {
    if (this.isOpen() && !this.elementRef.nativeElement.contains(target)) {
      this.close();
    }
  }

  toggle(): void {
    if (this.disabled()) return;
    if (this.isOpen()) {
      this.close();
    } else {
      this.open();
    }
  }

  open(): void {
    this.isOpen.set(true);
    this.searchText.set('');
    this.activeIndex.set(-1);
    setTimeout(() => this.searchInputRef?.nativeElement.focus());
  }

  close(): void {
    this.isOpen.set(false);
    this.activeIndex.set(-1);
    this.triggerRef?.nativeElement.focus();
  }

  selectOption(option: string): void {
    if (option === this.selectedValue()) {
      this.selectedValue.set(null);
      this.onChange(null);
    } else {
      this.selectedValue.set(option);
      this.onChange(option);
    }
    this.onTouched();
    this.close();
  }

  onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!this.isOpen()) {
        this.open();
      }
    }
  }

  onSearchInput(event: Event): void {
    this.searchText.set((event.target as HTMLInputElement).value);
    this.activeIndex.set(-1);
  }

  onSearchKeydown(event: KeyboardEvent): void {
    const options = this.filteredOptions();
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.activeIndex.update((i) => Math.min(i + 1, options.length - 1));
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.activeIndex.update((i) => Math.max(i - 1, -1));
        break;
      case 'Enter':
        event.preventDefault();
        if (this.activeIndex() >= 0) {
          this.selectOption(options[this.activeIndex()]);
        }
        break;
      case 'Escape':
        event.preventDefault();
        this.close();
        break;
    }
  }

  getOptionId(index: number): string {
    return `${this.listboxId}-option-${index}`;
  }

  writeValue(value: string | null): void {
    this.selectedValue.set(value ?? null);
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }
}

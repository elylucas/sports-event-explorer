import { beforeEach, describe, expect, it } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PaginatorComponent } from './paginator';

describe('PaginatorComponent', () => {
  let fixture: ComponentFixture<PaginatorComponent>;
  let component: PaginatorComponent;

  function setInputs(total: number, page: number, pageSize: number): void {
    fixture.componentRef.setInput('total', total);
    fixture.componentRef.setInput('page', page);
    fixture.componentRef.setInput('pageSize', pageSize);
    fixture.detectChanges();
  }

  function prevBtn(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('[aria-label="Previous page"]');
  }

  function nextBtn(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('[aria-label="Next page"]');
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaginatorComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PaginatorComponent);
    component = fixture.componentInstance;
  });

  describe('totalPages', () => {
    it('computes totalPages correctly', () => {
      setInputs(100, 1, 20);
      expect(component.totalPages()).toBe(5);
    });

    it('rounds up for partial last page', () => {
      setInputs(21, 1, 20);
      expect(component.totalPages()).toBe(2);
    });

    it('returns 1 when total fits in one page', () => {
      setInputs(10, 1, 20);
      expect(component.totalPages()).toBe(1);
    });
  });

  describe('visibility', () => {
    it('renders nav when totalPages > 1', () => {
      setInputs(40, 1, 20);
      expect(fixture.nativeElement.querySelector('nav')).not.toBeNull();
    });

    it('hides nav when totalPages === 1', () => {
      setInputs(10, 1, 20);
      expect(fixture.nativeElement.querySelector('nav')).toBeNull();
    });

    it('hides nav when total is 0', () => {
      setInputs(0, 1, 20);
      expect(fixture.nativeElement.querySelector('nav')).toBeNull();
    });
  });

  describe('Previous button', () => {
    it('is disabled on page 1', () => {
      setInputs(100, 1, 20);
      expect(prevBtn().disabled).toBe(true);
    });

    it('is enabled on page > 1', () => {
      setInputs(100, 2, 20);
      expect(prevBtn().disabled).toBe(false);
    });

    it('emits page - 1 when clicked', () => {
      setInputs(100, 3, 20);
      const emitted: number[] = [];
      component.pageChanged.subscribe((p: number) => emitted.push(p));
      prevBtn().click();
      expect(emitted).toEqual([2]);
    });

    it('does not emit when clicked on page 1', () => {
      setInputs(100, 1, 20);
      const emitted: number[] = [];
      component.pageChanged.subscribe((p: number) => emitted.push(p));
      component.prev();
      expect(emitted).toEqual([]);
    });
  });

  describe('Next button', () => {
    it('is disabled on the last page', () => {
      setInputs(100, 5, 20);
      expect(nextBtn().disabled).toBe(true);
    });

    it('is enabled when not on the last page', () => {
      setInputs(100, 4, 20);
      expect(nextBtn().disabled).toBe(false);
    });

    it('emits page + 1 when clicked', () => {
      setInputs(100, 2, 20);
      const emitted: number[] = [];
      component.pageChanged.subscribe((p: number) => emitted.push(p));
      nextBtn().click();
      expect(emitted).toEqual([3]);
    });

    it('does not emit when clicked on the last page', () => {
      setInputs(100, 5, 20);
      const emitted: number[] = [];
      component.pageChanged.subscribe((p: number) => emitted.push(p));
      component.next();
      expect(emitted).toEqual([]);
    });
  });

  describe('page indicator', () => {
    it('displays current page and total pages', () => {
      setInputs(100, 3, 20);
      const indicator = fixture.nativeElement.querySelector('.page-indicator');
      expect(indicator.textContent.trim()).toBe('Page 3 of 5');
    });
  });
});

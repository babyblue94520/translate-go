import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InlineInputComponent } from './inline-input.component';

describe('InlineInputComponent', () => {
  let component: InlineInputComponent;
  let fixture: ComponentFixture<InlineInputComponent>;
  let confirmed: string[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InlineInputComponent],
      providers: [provideZonelessChangeDetection()]
    }).compileComponents();
    fixture = TestBed.createComponent(InlineInputComponent);
    component = fixture.componentInstance;
    confirmed = [];
    component.confirmed.subscribe(value => confirmed.push(value));
    component.validate = value => value == 'used' ? 'exists' : '';
    fixture.detectChanges();
  });

  it('confirms the trimmed value and closes', () => {
    component.open();
    component.change('  fr ');
    component.submit(new Event('submit'));
    expect(confirmed).toEqual(['fr']);
    expect(component.editing).toBeFalse();
  });

  it('does not confirm an empty, unchanged or invalid value', () => {
    component.initial = 'old';
    component.open();
    for (const value of ['  ', 'old', 'used']) {
      component.change(value);
      component.submit(new Event('submit'));
    }
    expect(component.error).toBe('exists');
    expect(confirmed).toEqual([]);
    expect(component.editing).toBeTrue();
  });
});

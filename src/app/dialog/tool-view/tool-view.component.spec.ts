import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { getTranslateGO } from 'translate-go/translate-go';
import { ToolViewComponent } from './tool-view.component';

describe('ToolViewComponent', () => {
  let component: ToolViewComponent;
  let fixture: ComponentFixture<ToolViewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToolViewComponent],
      providers: [provideZonelessChangeDetection()]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ToolViewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('removes a language with its source and keeps the ones added in the toolbar', async () => {
    const go = getTranslateGO();
    go.loadAll({ 'xx-1': { A: '1' }, 'xx-2': { A: '2' } }, 'view-spec');
    try {
      spyOn(window, 'confirm').and.returnValue(true);
      component.open();
      await new Promise(resolve => setTimeout(resolve, 100));
      component.newLanguage = 'xx-3';
      component.addLanguage();
      component.removeLanguage('xx-1');
      await new Promise(resolve => setTimeout(resolve, 100));
      expect(component.languages).toContain('xx-3');
      expect(component.languages).toContain('xx-2');
      expect(component.languages).not.toContain('xx-1');
      expect(go.getLanguages()).not.toContain('xx-1');
      expect(go.getLanguageSource('view-spec')).toEqual({ 'xx-2': { A: '2' } });
      component.removeLanguage('xx-3');
      expect(component.languages).not.toContain('xx-3');
    } finally {
      go.removeLanguage('xx-1');
      go.removeLanguage('xx-2');
      go.removeLanguageSource('view-spec');
    }
  });
});

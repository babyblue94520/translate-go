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
      component.addLanguage('xx-3');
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

  it('keeps the groups added in the toolbar when renamed or when others change', async () => {
    const go = getTranslateGO();
    const wait = () => new Promise(resolve => setTimeout(resolve, 100));
    try {
      component.open();
      await wait();
      component.addGroup('view-new');
      go.load('en', { A: '1' }, 'view-spec');
      await wait();
      expect(component.groups).toContain('view-new');
      component.renameGroup('view-new', 'view-new-2');
      component.renameGroup('view-spec', 'view-spec-2');
      await wait();
      expect(component.groups).toContain('view-new-2');
      expect(component.groups).not.toContain('view-new');
      expect(go.getLanguageSource('view-spec-2')).toEqual({ en: { A: '1' } });
      expect(go.getLanguageSource('view-spec')).toBeUndefined();
      // 不可改成已存在的名稱，否則會合併兩個群組
      component.renameGroup('view-new-2', 'view-spec-2');
      await wait();
      expect(component.groups).toContain('view-new-2');
    } finally {
      go.removeLanguageSource('view-spec');
      go.removeLanguageSource('view-spec-2');
      go.removeLanguage('en');
      go.stop();
    }
  });
});

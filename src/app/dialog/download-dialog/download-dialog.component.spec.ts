import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TranslateRecord } from 'translate-go/interface';
import { getTranslateGO } from 'translate-go/translate-go';
import { DownloadDialogComponent } from './download-dialog.component';

describe('DownloadDialogComponent', () => {
  let component: DownloadDialogComponent;
  let fixture: ComponentFixture<DownloadDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DownloadDialogComponent],
      providers: [provideZonelessChangeDetection()]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DownloadDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('describes keys in a loaded language when the current one has no source', () => {
    spyOn(getTranslateGO(), 'getLanguage').and.returnValue('xx');
    spyOn(getTranslateGO(), 'getLanguages').and.returnValue(['en']);
    component.open('demo', [{ key: 'A', en: 'apple' }, { key: 'B' }] as TranslateRecord[]);
    expect(component.language).toBe('en');
    expect(component.keyFile.content).toContain('/** apple*/');
    expect(component.keyFile.content).not.toContain('undefined');
  });
});

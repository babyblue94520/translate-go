import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ImportDialogComponent } from './import-dialog.component';

describe('ImportDialogComponent', () => {
  let component: ImportDialogComponent;
  let fixture: ComponentFixture<ImportDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ImportDialogComponent],
      providers: [provideZonelessChangeDetection()]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ImportDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('fills in the fields from the file name and rejects unsupported files', async () => {
    const files: { [name: string]: string } = {
      'shop.fr.json': '{"A":"un"}', 'shop.de.json': '{bad', 'shop.it.json': '{"A":{"B":"nested"}}'
    };
    await component.readFiles(Object.keys(files).map(name => new File([files[name]], name)));
    expect(component.group).toBe('shop');
    expect(component.sourceFiles.map(file => file.language)).toEqual(['fr', 'de', 'it']);
    expect(component.sourceFiles.map(file => !!file.error)).toEqual([false, true, true]);
    expect(component.canImport()).toBeFalse();
    component.sourceFiles.length = 1;
    expect(component.canImport()).toBeTrue();
    component.group = ' ';
    expect(component.canImport()).toBeFalse();
  });
});

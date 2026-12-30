import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TranslateEvent } from '../../../../translate-go/constant';
import { TranslateRecord } from '../../../../translate-go/interface';
import { getTranslateGO } from '../../../../translate-go/translate-go';
import { ToolTabComponent } from './tool-tab.component';

describe('ToolTabComponent', () => {
  let component: ToolTabComponent;
  let fixture: ComponentFixture<ToolTabComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToolTabComponent],
      providers: [provideZonelessChangeDetection()]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ToolTabComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('with records', () => {
    const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    beforeEach(async () => {
      getTranslateGO().load('en', { a: 'apple', b: 'banana', c: 'avocado' }, 'tab-spec');
      component.languages = ['en'];
      component.group = 'tab-spec';
      await wait(80);
    });

    afterEach(() => {
      getTranslateGO().removeLanguageSource('tab-spec');
      getTranslateGO().stop();
    });

    it('writes the batch text only to the filtered records', async () => {
      component.keyword = 'av';
      component.filter();
      await wait(80);
      expect(component.propertyText['en']).toBe('avocado');
      component.propertyText['en'] = 'AVOCADO';
      component.onTextChange('en');
      await wait(250);
      expect(component.records.map(record => record['en'])).toEqual(['apple', 'banana', 'AVOCADO']);
    });

    it('keeps the filter on the right records after sorting', async () => {
      component.keyword = 'av';
      component.filter();
      await wait(80);
      component.sortChange('key');
      expect(component.visibleRecords.map(record => record.key)).toEqual(['c']);
    });

    it('does not apply a batch text with a different number of rows', async () => {
      component.propertyText['en'] = 'only one';
      component.onTextChange('en');
      await wait(250);
      expect(component.batchErrors['en']).toBeTruthy();
      expect(component.changed).toBeFalse();
      expect(component.records.map(record => record['en'])).toEqual(['apple', 'banana', 'avocado']);
    });

    it('deletes the removed key when saving and keeps the group order', async () => {
      getTranslateGO().load('en', { a: 'last' }, 'tab-spec-2');
      try {
        component.removeSource(component.records[1]);
        component.save();
        await wait(80);
        expect(getTranslateGO().getLanguageSource('tab-spec')).toEqual({ en: { a: 'apple', c: 'avocado' } });
        expect(component.records.map(record => record.key)).toEqual(['a', 'c']);
        expect(component.changed).toBeFalse();
        const groups = Object.keys(getTranslateGO().getGroupSource());
        expect(groups.indexOf('tab-spec')).toBeLessThan(groups.indexOf('tab-spec-2'));
      } finally {
        getTranslateGO().removeLanguageSource('tab-spec-2');
      }
    });

    it('restores a removed row', () => {
      component.removeSource(component.records[1]);
      expect(component.changed).toBeTrue();
      component.undoRemove();
      expect(component.records.map(record => record.key)).toEqual(['a', 'b', 'c']);
      expect(component.changed).toBeFalse();
    });

    it('does not save blank or duplicate keys', () => {
      component.onSave = jasmine.createSpy();
      component.addSource();
      component.save();
      component.records[0].key = 'a';
      component.save();
      expect(component.onSave).not.toHaveBeenCalled();
      component.records[0].key = 'd';
      component.save();
      expect(component.onSave).toHaveBeenCalledOnceWith(jasmine.objectContaining({
        adds: [{ group: 'tab-spec', key: 'd', language: 'en', message: '' }], modifies: [], removes: []
      }));
    });

    it('keeps the changes unless its own source changes', async () => {
      component.records[0]['en'] = 'EDITED';
      component.onRecordChange();
      await wait(250);
      getTranslateGO().load('en', { x: 'x' }, 'tab-spec-2');
      component.languages = ['en', 'fr'];
      await wait(80);
      expect(component.records[0]).toEqual({ key: 'a', en: 'EDITED', fr: '' } as TranslateRecord);
      getTranslateGO().removeLanguageSource('tab-spec-2');
      getTranslateGO().load('en', { b: 'from outside' }, 'tab-spec');
      await wait(80);
      expect(component.records.map(record => record['en'])).toEqual(['apple', 'from outside', 'avocado']);
      expect(component.changed).toBeFalse();
    });

    it('shows only the records with missing translations', async () => {
      getTranslateGO().load('en', { b: '' }, 'tab-spec');
      await wait(80);
      expect(component.missingCount).toBe(1);
      component.toggleMissing();
      await wait(80);
      expect(component.visibleRecords.map(record => record.key)).toEqual(['b']);
    });

    it('edits with the keyboard', async () => {
      const cells = () => Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('tbody .cell'));
      const press = (key: string, isComposing = false) => document.activeElement
        .dispatchEvent(new KeyboardEvent('keydown', { key: key, isComposing: isComposing, bubbles: true, cancelable: true }));
      const type = (value: string) => {
        (document.activeElement as HTMLInputElement).value = value;
        document.activeElement.dispatchEvent(new Event('input', { bubbles: true }));
      };
      await fixture.whenStable();
      cells()[1].click();
      await wait(50);
      type('APPLE');
      // 輸入法選字的 Enter 不可離開輸入框
      press('Enter', true);
      expect(component.isFocus(cells()[1])).toBeTrue();
      press('Enter');
      await wait(50);
      expect(component.isFocus(cells()[3])).toBeTrue();
      type('CANCEL');
      press('Escape');
      await wait(50);
      expect(component.isFocus(cells()[3])).toBeFalse();
      expect(component.records.map(record => record['en'])).toEqual(['APPLE', 'banana', 'avocado']);
    });
  });

  it('stops listening when destroyed', () => {
    const listeners = (getTranslateGO() as any).listeners;
    const count = listeners.count(TranslateEvent.SourceChanged);
    fixture.destroy();
    expect(listeners.count(TranslateEvent.SourceChanged)).toBe(count - 1);
  });
});

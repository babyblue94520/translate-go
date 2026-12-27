import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TranslateEvent } from '../../../../translate-go/constant';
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
      component.writeValue('tab-spec');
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
      expect(component.records.filter((record, i) => component.isFilter(i)).map(record => record.key)).toEqual(['c']);
    });
  });

  it('stops listening when destroyed', () => {
    const listeners = (getTranslateGO() as any).listeners;
    const count = listeners.count(TranslateEvent.SourceChanged);
    fixture.destroy();
    expect(listeners.count(TranslateEvent.SourceChanged)).toBe(count - 1);
  });
});

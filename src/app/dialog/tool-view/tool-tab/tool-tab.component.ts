import { DownloadDialogComponent } from 'app/dialog/download-dialog/download-dialog.component';
import { Sort, TranslateEvent } from 'translate-go/constant';
import {
  Translate, TranslateChanges, TranslateLanguageSource, TranslateOnSave, TranslateRecord
} from 'translate-go/interface';
import { getTranslateGO } from 'translate-go/translate-go';
import { Delay } from 'ts/lib/cui/core/decorators/delay';
import { toolbarText } from 'ts/translate/toolbar.text';
import { DomUtil } from 'ts/util/dom-util';
import { Preference } from 'ts/util/preference';


import {
  AfterViewInit, ChangeDetectorRef, Component, ElementRef,
  Input,
  OnDestroy,
  ViewChild,
  ChangeDetectionStrategy
} from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'tool-tab',
  templateUrl: './tool-tab.component.html',
  styleUrls: ['./tool-tab.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DownloadDialogComponent]
})
export class ToolTabComponent implements AfterViewInit, OnDestroy {
  public readonly text = toolbarText;

  public readonly key = 'key';

  private readonly split = '\n----------------\n';

  private readonly translateGO = getTranslateGO();

  @ViewChild(DownloadDialogComponent)
  private downloadDialog: DownloadDialogComponent;

  @ViewChild('table')
  private tableRef: ElementRef<HTMLTableElement>;

  @ViewChild('content')
  private contentRef: ElementRef<HTMLElement>;

  @Input()
  set languages(languages: string[]) {
    this._languages = languages;
    this.names = [this.key, ...languages];
    this.init();
  }

  _languages: string[] = [];

  /** 表格的欄位，key 與所有語系 */
  public names: string[] = [this.key];

  @Input()
  public onSave: TranslateOnSave;

  @Input()
  set group(group: string) {
    this._group = group;
    this.init();
  }

  get group(): string {
    return this._group;
  }

  private _group = '';

  public records: TranslateRecord[] = [];

  /** 符合篩選條件的資料，批次編輯與複製只處理這些 */
  public visibleRecords: TranslateRecord[] = [];

  private originRecords: TranslateRecord[] = [];

  /** 編輯中的資料對應的原始資料，新增的資料沒有對應 */
  private origins = new Map<TranslateRecord, TranslateRecord>();

  /** 各語系載入時的內容，用來判斷翻譯資料是否真的有異動 */
  private snapshot: { [language: string]: string } = {};

  private keyCount = new Map<string, number>();

  private orderBy = {
    name: ''
    , sort: Sort.ASC
  };

  public keyword = '';

  public onlyMissing = false;

  public showBatch = Preference.get('batch', false);

  public missingCount = 0;

  public missingCounts: { [language: string]: number } = {};

  public propertyText: { [name: string]: string } = {};

  public batchErrors: { [name: string]: string } = {};

  public changed = false;

  /** 有空白或重複的 key */
  public invalid = false;

  public message = '';

  public removed: { record: TranslateRecord, index: number };

  private editing: { element: HTMLElement, record: TranslateRecord, name: string, value: string };

  constructor(private cdf: ChangeDetectorRef) {
  }

  ngAfterViewInit() {
    this.translateGO.addEventListener(TranslateEvent.SourceChanged, () => {
      this.init();
    }, this);
  }

  ngOnDestroy() {
    this.translateGO.removeAllEventListener(this);
  }

  public isFocus(element: HTMLElement): boolean {
    return this.editing?.element == element;
  }

  public edit(element: HTMLElement, record: TranslateRecord, name: string) {
    if (this.isFocus(element)) { return; }
    this.editing = { element: element, record: record, name: name, value: record[name] };
    this.focusEditor();
  }

  public onBlur(element: HTMLElement) {
    if (this.isFocus(element)) {
      this.editing = undefined;
    }
    this.update();
  }

  @Delay()
  private focusEditor() {
    const editor = this.getEditor();
    editor?.focus();
    editor?.select();
  }

  private getEditor(): HTMLInputElement | HTMLTextAreaElement {
    return this.editing?.element.querySelector('.editor');
  }

  public onCellKeydown(event: KeyboardEvent, element: HTMLElement) {
    // 輸入法選字時的按鍵不處理
    if (event.isComposing) { return; }
    if (!this.isFocus(element)) {
      if (event.key == 'Enter' || event.key == 'F2') {
        event.preventDefault();
        element.click();
      }
      return;
    }
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        this.editing.record[this.editing.name] = this.editing.value;
        element.focus();
        break;
      case 'Enter':
        if (event.shiftKey) { return; }
        event.preventDefault();
        this.move(element, this.names.length);
        break;
      case 'Tab':
        if (this.move(element, event.shiftKey ? -1 : 1)) {
          event.preventDefault();
        }
        break;
    }
  }

  /**
   * 結束編輯並移到其他儲存格，沒有下一格時停在原本的儲存格
   */
  private move(element: HTMLElement, offset: number): boolean {
    const cells = Array.from(this.tableRef.nativeElement.querySelectorAll<HTMLElement>('tbody .cell'));
    const target = cells[cells.indexOf(element) + offset];
    // 先離開輸入框，才不會在輸入框移除時又觸發 blur
    element.focus();
    target?.click();
    return !!target;
  }

  public canSave(): boolean {
    return this.changed && !this.invalid && this._languages.length > 0;
  }

  public save() {
    this.update();
    if (!this.canSave()) { return; }
    this.removed = undefined;
    if (this.onSave instanceof Function) {
      this.onSave(this.getChanges());
      this.showMessage(this.text().Submitted);
    } else {
      const sources: TranslateLanguageSource = {};
      for (const language of this._languages) {
        const source = sources[language] = {};
        for (const record of this.records) {
          source[record.key] = record[language];
        }
      }
      // 載入只會合併，須自行刪掉不要的 key。不可移除整個群組，否則會改變群組的優先順序
      const current = this.translateGO.getLanguageSource(this.group);
      for (const language in current) {
        for (const key in current[language]) {
          if (!this.keyCount.has(key)) { delete current[language][key]; }
        }
      }
      this.translateGO.loadAll(sources, this.group);
      this.showMessage(this.text().Saved);
    }
  }

  public openDownload() {
    this.downloadDialog.open(
      this.group
      , this.records
    );
  }

  public isInvalidKey(record: TranslateRecord): boolean {
    return !record.key?.trim() || this.keyCount.get(record.key) > 1;
  }

  public isCellChanged(record: TranslateRecord, name: string): boolean {
    const origin = this.origins.get(record);
    return !origin || record[name] != origin[name];
  }

  public toggleMissing() {
    this.onlyMissing = !this.onlyMissing;
    this.filter();
  }

  public toggleBatch() {
    this.showBatch = !this.showBatch;
    Preference.set('batch', this.showBatch);
  }

  @Delay(50)
  public filter() {
    this.cdf.markForCheck();
    this.updateVisible();
    this.updateText();
  }

  public sortClass(name: string): string {
    if (this.orderBy.name != name) { return ''; }
    return this.orderBy.sort == Sort.DESC ? 'cui-icon-down' : 'cui-icon-up';
  }

  public ariaSort(name: string): string {
    if (this.orderBy.name != name) { return null; }
    return this.orderBy.sort == Sort.DESC ? 'descending' : 'ascending';
  }

  public sortChange(name: string) {
    this.orderBy.sort = this.orderBy.name == name && this.orderBy.sort == Sort.ASC ? Sort.DESC : Sort.ASC;
    this.orderBy.name = name;
    // 刪除時的位置已不適用，不再提供復原
    this.showMessage('');
    this.sort();
    this.updateVisible();
    this.updateText();
  }

  private sort() {
    const { name, sort } = this.orderBy;
    if (!name) { return; }
    this.records.sort((a, b) => (a[name] || '').localeCompare(b[name] || '') * sort);
  }

  @Delay(200)
  public onRecordChange() {
    this.update();
  }

  @Delay(200)
  public onTextChange(name: string) {
    this.cdf.markForCheck();
    this.batchErrors[name] = '';
    const text = this.propertyText[name] || '';
    if (!text.trim()) { return; }
    const messages = text.split(/\n-{10,}\n/);
    const records = this.visibleRecords;
    // 數量不符時無法得知對應的資料，套用會寫錯列
    if (messages.length != records.length) {
      this.batchErrors[name] = this.text().BatchMismatch(messages.length, records.length);
      return;
    }
    records.forEach((record, i) => record[name] = messages[i]);
    this.updateStatus();
  }

  public addSource() {
    const record = this.buildRecord();
    this.records.unshift(record);
    this.showMessage('');
    this.updateStatus();
    this.updateVisible();
    this.updateText();
    this.contentRef.nativeElement.scrollTop = 0;
    this.editFirstKey();
  }

  @Delay(50)
  private editFirstKey() {
    this.tableRef.nativeElement.querySelector<HTMLElement>('tbody .cell')?.click();
  }

  public removeSource(record: TranslateRecord) {
    const index = this.records.indexOf(record);
    if (index == -1) { return; }
    this.records.splice(index, 1);
    this.updateStatus();
    this.updateVisible();
    this.updateText();
    this.showMessage(this.text().RowRemoved(record.key));
    this.removed = { record: record, index: index };
  }

  public undoRemove() {
    if (!this.removed) { return; }
    this.records.splice(this.removed.index, 0, this.removed.record);
    this.showMessage('');
    this.updateStatus();
    this.updateVisible();
    this.updateText();
  }

  public copy(name: string) {
    DomUtil.copyText(this.propertyText[name]);
    this.showMessage(this.text().Copied);
  }

  private showMessage(message: string) {
    this.message = message;
    this.removed = undefined;
    this.clearMessage();
  }

  @Delay(6000)
  private clearMessage() {
    this.cdf.markForCheck();
    this.message = '';
    this.removed = undefined;
  }

  @Delay(50)
  public init() {
    this.cdf.markForCheck();
    const sources = this.translateGO.getLanguageSource(this.group) || {};
    const snapshot = {};
    for (const language of this._languages) {
      snapshot[language] = JSON.stringify(sources[language]) || '';
    }
    const same = this._languages.every(language => snapshot[language] == (this.snapshot[language] || ''));
    this.snapshot = snapshot;
    // 其他群組或語系異動時，保留這個群組還沒儲存的變更
    if (this.changed && same) {
      this.syncLanguages();
      this.update();
      return;
    }

    const records = new Map<string, TranslateRecord>();
    for (const language of this._languages) {
      const source = sources[language];
      for (const key in source) {
        let record = records.get(key);
        if (!record) {
          records.set(key, record = this.buildRecord());
          record.key = key;
        }
        record[language] = source[key] ?? '';
      }
    }
    this.originRecords = Array.from(records.values());
    this.load();
  }

  public reset() {
    this.showMessage('');
    this.load();
  }

  private load() {
    this.removed = undefined;
    this.origins.clear();
    this.records = this.originRecords.map(origin => {
      const record = Object.assign({}, origin);
      this.origins.set(record, origin);
      return record;
    });
    this.sort();
    this.updateStatus();
    this.updateVisible();
    this.updateText();
  }

  /** 語系增減時，讓編輯中的資料與欄位一致 */
  private syncLanguages() {
    for (const record of [...this.records, ...this.originRecords]) {
      for (const name in record) {
        if (this.names.indexOf(name) == -1) { delete record[name]; }
      }
      for (const language of this._languages) {
        record[language] ??= '';
      }
    }
  }

  private update() {
    this.cdf.markForCheck();
    this.updateStatus();
    // 尚未套用的批次內容要留給使用者修正
    this.updateText(this.batchErrors);
  }

  private updateStatus() {
    this.keyCount.clear();
    this.missingCount = 0;
    this.missingCounts = {};
    for (const record of this.records) {
      this.keyCount.set(record.key, (this.keyCount.get(record.key) || 0) + 1);
      let missing = false;
      for (const language of this._languages) {
        if (record[language]) { continue; }
        missing = true;
        this.missingCounts[language] = (this.missingCounts[language] || 0) + 1;
      }
      if (missing) { this.missingCount++; }
    }
    this.invalid = this.records.some(record => this.isInvalidKey(record));
    this.changed = this.records.length != this.originRecords.length
      || this.records.some(record => this.names.some(name => this.isCellChanged(record, name)));
  }

  private updateVisible() {
    const keyword = this.keyword.trim().toLowerCase();
    this.visibleRecords = this.records.filter(record => {
      // 新增的資料還沒填寫，一律顯示
      if (!this.origins.has(record)) { return true; }
      if (this.onlyMissing && this._languages.every(language => record[language])) { return false; }
      return !keyword || this.names.some(name => String(record[name] || '').toLowerCase().indexOf(keyword) > -1);
    });
  }

  private updateText(errors: { [name: string]: string } = {}) {
    this.batchErrors = errors;
    for (const name of this.names) {
      if (errors[name]) { continue; }
      this.propertyText[name] = this.visibleRecords.map(record => record[name]).join(this.split);
    }
  }

  private buildRecord(): TranslateRecord {
    const record: TranslateRecord = {
      key: ''
    };
    this._languages.forEach(language => record[language] = '');
    return record;
  }

  private getChanges(): TranslateChanges {
    const changes: TranslateChanges = {
      change: false
      , adds: []
      , modifies: []
      , removes: []
    };

    const removeMap = this.toMap(this.originRecords);
    const records = this.records;
    for (const record of records) {
      const key = record[this.key];
      for (const language of this._languages) {
        const value = record[language];
        const index = this.toIndex(key, language);
        const obj = removeMap[index];
        removeMap[index] = undefined;
        if (obj) {
          if (obj.message != value) {
            changes.modifies.push(this.buildTranslate(key, language, value));
          }
        } else {
          changes.adds.push(this.buildTranslate(key, language, value));
        }
      }
    }

    for (const key in removeMap) {
      const data = removeMap[key];
      if (data) {
        changes.removes.push(data);
      }
    }

    changes.change = changes.adds.length > 0 || changes.modifies.length > 0 || changes.removes.length > 0;
    return changes;
  }

  private toMap(array: TranslateRecord[]): { [key: string]: Translate } {
    const map = {};
    array.forEach((record) => {
      for (const name in record) {
        if (name == this.key) continue;
        map[this.toIndex(record.key, name)] = this.buildTranslate(record.key, name, record[name]);
      }
    });
    return map;
  }

  private buildTranslate(key: string = '', language: string = '', message: string = ''): Translate {
    return {
      group: this.group
      , key: key
      , language: language
      , message: message
    };
  }

  private toIndex(key: string, language: string) {
    return key + '-' + language;
  }


}

import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { Delay } from '@cui/core';
import { DialogComponent } from 'app/app-common/component/dialog/dialog.component';
import { getTranslateGO } from 'translate-go/translate-go';
import { TranslateFile, TranslateRecord } from 'translate-go/interface';
import { toolbarText } from 'ts/translate/toolbar.text';
import { DomUtil } from 'ts/util/dom-util';
import { TabComponent } from '../../app-common/component/tabs/tab/tab.component';
import { TabGroupComponent } from '../../app-common/component/tabs/tab-group/tab-group.component';
import { FormsModule } from '@angular/forms';

interface DownloadFile extends TranslateFile {
  /** 方便閱讀的內容，不影響下載的檔案 */
  preview: string;
}

@Component({
    selector: 'download-dialog',
    templateUrl: './download-dialog.component.html',
    styleUrls: ['./download-dialog.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [DialogComponent, FormsModule, TabGroupComponent, TabComponent]
})
export class DownloadDialogComponent {
  public readonly text = toolbarText;

  private readonly key = 'key';

  private readonly translateGO = getTranslateGO();

  @ViewChild(DialogComponent)
  private dialog: DialogComponent;

  public language: string;

  public languages: string[] = [];

  public group = '';

  public keyVarable = '';

  public keyFile: DownloadFile;

  public languageFiles: DownloadFile[] = [];

  /** 剛複製的檔名 */
  public copied = '';

  private records: TranslateRecord[];

  constructor(private cdf: ChangeDetectorRef) {
  }

  public open(
    group: string
    , records: TranslateRecord[]
  ) {
    this.cdf.markForCheck();
    this.languages = this.translateGO.getLanguages();
    const language = this.translateGO.getLanguage();
    // 目前語系沒有翻譯資料時，改用已載入的語系產生註解
    this.language = this.languages.indexOf(language) == -1 ? this.languages[0] : language;
    this.group = group;
    this.records = records;
    this.keyVarable = this.defaultKeyVarable();
    this.keyFile = this.buildKeyFile(group);
    this.languageFiles = this.buildLanguageFiles(group);
    this.dialog.open();
  }

  public files(): DownloadFile[] {
    return this.keyFile ? [this.keyFile, ...this.languageFiles] : [];
  }

  public onKeyFileChange() {
    this.keyFile = this.buildKeyFile(this.group);
  }

  public defaultKeyVarable(): string {
    return this.group ? this.group[0].toUpperCase() + this.group.substring(1) + 'Key' : '';
  }

  public copy(file: DownloadFile) {
    DomUtil.copyText(file.content);
    this.copied = file.name;
    this.clearCopied();
  }

  @Delay(2000)
  private clearCopied() {
    this.cdf.markForCheck();
    this.copied = '';
  }

  public download() {
    this.files().forEach(file => this.downloadFile(file));
  }

  public downloadFile(file: DownloadFile) {
    const url = URL.createObjectURL(new Blob([file.content], { type: 'application/javascript' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    // 等瀏覽器開始下載後才能釋放
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  private buildKeyFile(group: string): DownloadFile {
    const keys = [`export default class ${this.keyVarable.trim() || this.defaultKeyVarable()} {`];
    const records = this.records;
    for (const record of records) {
      const value = record[this.key];
      keys.push(`  /** ${record[this.language] ?? ''}*/`);
      keys.push(`  static readonly ${value} = '{${value}}';`);
    }
    keys.push('};')
    const content = keys.join('\n');
    return {
      name: `${group}.key.ts`
      , language: this.key
      , content: content
      , preview: content
    };
  }

  private buildLanguageFiles(group: string): DownloadFile[] {
    return this.languages.map(language => {
      const source = {};
      for (const record of this.records) {
        source[record.key] = record[language];
      }
      return {
        name: `${group}.${language}.json`
        , language: language
        , content: JSON.stringify(source)
        , preview: JSON.stringify(source, null, 2)
      };
    });
  }


}

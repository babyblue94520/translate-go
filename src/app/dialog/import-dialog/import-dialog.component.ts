import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, ViewChild } from '@angular/core';
import { DialogComponent } from 'app/app-common/component/dialog/dialog.component';
import { TranslateFile } from 'translate-go/interface';
import { toolbarText } from 'ts/translate/toolbar.text';
import { TabComponent } from '../../app-common/component/tabs/tab/tab.component';
import { TabGroupComponent } from '../../app-common/component/tabs/tab-group/tab-group.component';
import { FormsModule } from '@angular/forms';

interface ImportFile extends TranslateFile {
  preview: string;
  count: number;
  error: string;
}

@Component({
    selector: 'import-dialog',
    templateUrl: './import-dialog.component.html',
    styleUrls: ['./import-dialog.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [DialogComponent, FormsModule, TabGroupComponent, TabComponent]
})
export class ImportDialogComponent {
  public readonly text = toolbarText;

  @ViewChild(DialogComponent)
  private dialog: DialogComponent;

  public languages: string[] = [];
  public group = '';
  public sourceFiles: ImportFile[] = [];
  public dragging = false;

  /** 回傳 false 代表取消匯入，保留視窗 */
  @Input()
  public onImport: (group: string, files: TranslateFile[]) => boolean | void = () => { };

  private fileInput: HTMLInputElement;

  constructor(private cdf: ChangeDetectorRef) {
    this.fileInput = document.createElement('input');
    this.fileInput.type = 'file';
    this.fileInput.multiple = true;
    this.fileInput.accept = '.json';
    this.fileInput.onchange = () => {
      this.readFiles(Array.from(this.fileInput.files));
      // 清空後才能再次選擇相同的檔案
      this.fileInput.value = '';
    };
  }

  public open(languages: string[]) {
    this.group = '';
    this.sourceFiles = [];
    this.languages = languages;
    this.dialog.open();
    this.cdf.markForCheck();
  }

  public selectFiles() {
    this.fileInput.click();
  }

  public onDrag(event: DragEvent, dragging: boolean) {
    event.preventDefault();
    this.dragging = dragging;
  }

  public onDrop(event: DragEvent) {
    this.onDrag(event, false);
    this.readFiles(Array.from(event.dataTransfer.files));
  }

  public async readFiles(files: File[]) {
    if (files.length == 0) { return; }
    const sourceFiles = await Promise.all(files.map(file => this.readFile(file)));
    const name = files[0].name;
    this.group = name.substring(0, name.indexOf('.'));
    this.sourceFiles = sourceFiles;
    this.cdf.markForCheck();
  }

  private async readFile(file: File): Promise<ImportFile> {
    const result: ImportFile = {
      name: file.name
      , language: file.name.replace(/^(.+\.)?([^.]+)\.[^.]+$/, '$2')
      , content: await file.text()
      , preview: ''
      , count: 0
      , error: ''
    };
    try {
      const source = JSON.parse(result.content);
      result.preview = JSON.stringify(source, null, 2);
      if (source?.constructor != Object || Object.values(source).some(value => value instanceof Object)) {
        result.error = this.text().InvalidFormat;
      } else {
        result.count = Object.keys(source).length;
      }
    } catch {
      result.preview = result.content;
      result.error = this.text().InvalidJson;
    }
    return result;
  }

  public onClose = () => {
    this.sourceFiles = [];
  }

  public canImport(): boolean {
    return this.sourceFiles.length > 0 && !!this.group.trim()
      && this.sourceFiles.every(file => !file.error && !!file.language.trim());
  }

  public import() {
    if (!this.canImport()) { return; }
    this.sourceFiles.forEach(file => file.language = file.language.trim());
    if (this.onImport(this.group.trim(), this.sourceFiles) === false) { return; }
    this.dialog.close();
  }

}

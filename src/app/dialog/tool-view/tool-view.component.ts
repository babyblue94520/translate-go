
import { AfterViewInit, ChangeDetectorRef, Component, Input, OnDestroy, QueryList, ViewChild, ViewChildren, ChangeDetectionStrategy } from '@angular/core';
import { DialogComponent } from 'app/app-common/component/dialog/dialog.component';
import { InlineInputComponent } from 'app/app-common/component/inline-input/inline-input.component';
import { TabGroupComponent } from 'app/app-common/component/tabs/tab-group/tab-group.component';
import { TranslateEvent } from 'translate-go/constant';
import { TranslateFile, TranslateOnSave } from 'translate-go/interface';
import { getTranslateGO } from 'translate-go/translate-go';
import { Delay } from 'ts/lib/cui/core/decorators/delay';
import { toolbarText } from 'ts/translate/toolbar.text';
import { Preference } from 'ts/util/preference';
import { TabComponent } from '../../app-common/component/tabs/tab/tab.component';
import { ImportDialogComponent } from '../import-dialog/import-dialog.component';
import { ToolTabComponent } from './tool-tab/tool-tab.component';

@Component({
  selector: 'tool-view',
  templateUrl: './tool-view.component.html',
  styleUrls: ['./tool-view.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DialogComponent, InlineInputComponent, TabGroupComponent, TabComponent, ToolTabComponent, ImportDialogComponent]
})
export class ToolViewComponent implements AfterViewInit, OnDestroy {
  public readonly text = toolbarText;

  private readonly translateGO = getTranslateGO();

  @ViewChild(DialogComponent)
  private dialog: DialogComponent;

  @ViewChild(TabGroupComponent)
  private tabGroup: TabGroupComponent;

  @ViewChild(ImportDialogComponent)
  private importDialog: ImportDialogComponent;

  @ViewChildren(ToolTabComponent)
  private toolTabs: QueryList<ToolTabComponent>;

  public languages: string[] = [];

  /** 在工具列新增，尚未有翻譯資料的語系 */
  private newLanguages: string[] = [];

  public groups: string[] = [];

  /** 在工具列新增，尚未有翻譯資料的群組 */
  private newGroups: string[] = [];

  @Input()
  public onSave: TranslateOnSave;

  constructor(private cdf: ChangeDetectorRef) {
  }

  ngAfterViewInit() {
    this.translateGO.addEventListener(TranslateEvent.SourceChanged, () => {
      if (this.dialog.isOpen()) {
        this.init();
      }
    }, this);
  }

  ngOnDestroy() {
    this.translateGO.removeAllEventListener(this);
  }

  public open() {
    Preference.set('editing', true);
    this.init();
    this.dialog.open();
  }

  /** 未儲存的變更會保留在編輯視窗中，關閉後重新開啟仍可繼續 */
  public onClose = () => {
    Preference.set('editing', false);
  }

  public hasChange(): boolean {
    return !!this.toolTabs?.some(tab => tab.changed);
  }

  public validateLanguage = (language: string): string => {
    return this.languages.indexOf(language) == -1 ? '' : this.text().Exists;
  }

  public addLanguage(language: string) {
    if (this.validateLanguage(language)) { return; }
    this.newLanguages.push(language);
    this.languages = [...this.languages, language];
  }

  public removeLanguage(language: string) {
    if (this.languages.indexOf(language) == -1) return;
    if (!window.confirm(this.text().SureRemoveLanguage(language))) {
      return;
    }
    this.newLanguages = this.newLanguages.filter(l => l != language);
    this.languages = this.languages.filter(l => l != language);
    this.translateGO.removeLanguage(language);
  }

  public validateGroup = (group: string): string => {
    return this.groups.indexOf(group) == -1 ? '' : this.text().Exists;
  }

  public addGroup(group: string) {
    if (this.validateGroup(group)) { return; }
    this.newGroups.push(group);
    this.groups = [...this.groups, group];
    this.tabGroup.activeByValue(group);
  }

  public renameGroup(group: string, name: string) {
    if (this.validateGroup(name)) { return; }
    const source = this.translateGO.getLanguageSource(group);
    this.newGroups = this.newGroups.filter(g => g != group);
    // 沒有翻譯資料的群組不會存在 TranslateGO
    this.newGroups.push(name);
    if (source) {
      this.translateGO.loadAll(source, name);
      this.translateGO.removeLanguageSource(group);
    }
    this.tabGroup.activeByValue(name);
    this.init();
  }

  public removeGroup(group: string) {
    if (!window.confirm(this.text().SureRemoveGroup(group))) {
      return;
    }
    this.newGroups = this.newGroups.filter(g => g != group);
    this.translateGO.removeLanguageSource(group);
    this.init();
  }

  public openSourceDialog() {
    this.importDialog.open(this.languages);
  }

  public importSource = (group: string, sourceFiles: TranslateFile[]): boolean => {
    const changed = this.toolTabs.some(tab => tab.group == group && tab.changed);
    if (changed && !window.confirm(this.text().SureOverwrite(group))) {
      return false;
    }
    for (const file of sourceFiles) {
      this.translateGO.load(file.language, JSON.parse(file.content), group);
    }
    this.tabGroup.activeByValue(group);
    return true;
  };

  @Delay(50)
  public init() {
    this.cdf.markForCheck();
    const groups = this.translateGO.getGroups();
    this.newGroups = this.newGroups.filter(g => groups.indexOf(g) == -1);
    this.groups = [...groups, ...this.newGroups];
    const languages = this.translateGO.getLanguages();
    this.newLanguages = this.newLanguages.filter(l => languages.indexOf(l) == -1);
    this.languages = [...languages, ...this.newLanguages];
  }
}

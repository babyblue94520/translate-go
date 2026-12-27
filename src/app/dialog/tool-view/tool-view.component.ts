
import { AfterViewInit, ChangeDetectorRef, Component, Input, OnDestroy, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DialogComponent } from 'app/app-common/component/dialog/dialog.component';
import { TabGroupComponent } from 'app/app-common/component/tabs/tab-group/tab-group.component';
import { TranslateEvent } from 'translate-go/constant';
import { TranslateFile, TranslateOnSave } from 'translate-go/interface';
import { getTranslateGO } from 'translate-go/translate-go';
import { Delay, toDelayFn } from 'ts/lib/cui/core/decorators/delay';
import ToolbarKey from 'ts/translate/toolbar.key';
import { ShrinkComponent } from '../../app-common/component/shrink/shrink.component';
import { TabGroupComponent as TabGroupComponent_1 } from '../../app-common/component/tabs/tab-group/tab-group.component';
import { TabComponent } from '../../app-common/component/tabs/tab/tab.component';
import { ImportDialogComponent } from '../import-dialog/import-dialog.component';
import { ToolTabComponent } from './tool-tab/tool-tab.component';

@Component({
  selector: 'tool-view',
  templateUrl: './tool-view.component.html',
  styleUrls: ['./tool-view.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DialogComponent, ShrinkComponent, FormsModule, TabGroupComponent_1, TabComponent, ToolTabComponent, ImportDialogComponent]
})
export class ToolViewComponent implements AfterViewInit, OnDestroy {
  public readonly ToolbarKey = ToolbarKey;

  private readonly translateGO = getTranslateGO();

  @ViewChild(DialogComponent)
  private dialog: DialogComponent;

  @ViewChild(TabGroupComponent)
  private tabGroup: TabGroupComponent;

  @ViewChild(ImportDialogComponent)
  private importDialog: ImportDialogComponent;

  public newLanguage = 'zh-TW';

  public newLanguageMessage = '';

  public newGroup = 'New';

  public languages: string[] = [];

  /** 在工具列新增，尚未有翻譯資料的語系 */
  private newLanguages: string[] = [];

  public groups: string[] = [];

  private prepardActiveGroup = '';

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
    this.init();
    this.dialog.open();
  }

  public isDisableLanguageButton(): boolean {
    return !this.newLanguage || this.languages.indexOf(this.newLanguage) != -1;
  }

  public addLanguage() {
    if (this.isDisableLanguageButton()) { return; }
    this.newLanguages.unshift(this.newLanguage);
    this.languages = [this.newLanguage, ...this.languages];
  }

  public removeLanguage(language: string) {
    if (this.languages.indexOf(language) == -1) return;
    if (!window.confirm(`${this.translateGO.get('{SureDelete}')} '${language}'?`)) {
      return;
    }
    this.newLanguages = this.newLanguages.filter(l => l != language);
    this.languages = this.languages.filter(l => l != language);
    this.translateGO.removeLanguage(language);
  }

  public isDisableGroupButton(): boolean {
    return !this.newGroup;
  }

  public addGroup() {
    const group = this.newGroup;
    if (this.groups.indexOf(group) != -1) {
      alert(group + ' does exist!');
      return;
    }
    this.groups.unshift(this.newGroup);
    this.activeTab(0);
  }

  public activeTab = toDelayFn((index: number) => {
    this.cdf.markForCheck();
    if (this.tabGroup) {
      this.tabGroup.active(index);
    }
  });

  public onGroupChange(group: string) {
    this.prepardActiveGroup = group;
  }

  public onGroupClose = (index: number, group: string) => {
    this.removeGroup(group);
  }

  public removeGroup(group: string) {
    if (!window.confirm(`${this.translateGO.get('{SureDelete}')} '${group}'?`)) {
      return;
    }
    const index = this.groups.indexOf(group);
    if (index == -1) return;
    this.translateGO.removeLanguageSource(group);
  }

  public openSourceDialog() {
    this.importDialog.open(this.languages);
  }

  public importSource = (group: string, sourceFiles: TranslateFile[]) => {
    this.prepardActiveGroup = group;
    for (const file of sourceFiles) {
      this.translateGO.load(file.language, JSON.parse(file.content), group);
    }
  };

  @Delay(50)
  public init() {
    this.cdf.markForCheck();
    const groups = this.translateGO.getGroups();
    this.groups.length = 0;
    for (const i in groups) {
      this.groups[i] = groups[i];
    }
    const languages = this.translateGO.getLanguages();
    this.newLanguages = this.newLanguages.filter(l => languages.indexOf(l) == -1);
    this.languages = [...this.newLanguages, ...languages];
    if (this.prepardActiveGroup) {
      this.activeTab(this.groups.indexOf(this.prepardActiveGroup));
      this.prepardActiveGroup = undefined;
    }
  }
}


import { AfterViewInit, ChangeDetectorRef, Component, Input, OnDestroy, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateEvent } from 'translate-go/constant';
import { TranslateOnSave, TranslateToolbar } from 'translate-go/interface';
import { getTranslateGO } from 'translate-go/translate-go';
import { toolbarText } from 'ts/translate/toolbar.text';
import { Preference } from 'ts/util/preference';
import { ToolViewComponent } from './dialog/tool-view/tool-view.component';


@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, ToolViewComponent]
})
export class AppComponent implements AfterViewInit, OnDestroy, TranslateToolbar {
  public readonly text = toolbarText;

  public readonly translateGO = getTranslateGO();

  public showToolbar = Preference.get('expanded', true);

  public languages: string[] = [];

  public currentLanguage: string;

  @ViewChild(ToolViewComponent)
  private viewDialog: ToolViewComponent;

  @Input()
  public onSave: TranslateOnSave;

  constructor(private cdf: ChangeDetectorRef) {
    this.translateGO.setLanguageMapping({
      'zh': 'zh-TW'
    });
    const space = document.createElement('div');
    space.className = 'ttb-space';
    document.body.appendChild(space);

    this.translateGO.addEventListener(TranslateEvent.SourceChanged, () => this.syncLanguage(), this);
    this.translateGO.addEventListener(TranslateEvent.LanguageChanged, () => this.syncLanguage(), this);
    this.syncLanguage();
  }

  ngAfterViewInit(): void {
    this.start();
    // 上次關閉過編輯視窗，重新整理後就不再自動開啟
    if (Preference.get('editing', true)) {
      this.openToolDialog();
    }
  }

  ngOnDestroy() {
    this.translateGO.removeAllEventListener(this);
  }

  public start() {
    this.translateGO.start();
  }

  public stop() {
    this.translateGO.stop();
  }

  public openOrClose() {
    this.showToolbar = !this.showToolbar;
    Preference.set('expanded', this.showToolbar);
  }

  public onLanguageSelected = () => {
    this.translateGO.translate(this.currentLanguage);
  }

  public openToolDialog() {
    this.viewDialog.open();
  }

  private syncLanguage() {
    this.cdf.markForCheck();
    this.languages = [...this.translateGO.getLanguages()];
    this.currentLanguage = this.translateGO.getLanguage();
  }
}

import { Delay } from 'ts/lib/cui/core/decorators/delay';
import { TabComponent } from '../tab/tab.component';
import {
  AfterViewInit,
  Component,
  ContentChildren,
  ElementRef,
  QueryList,
  ChangeDetectorRef,
  ChangeDetectionStrategy
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

@Component({
    selector: 'app-tab-group',
    templateUrl: './tab-group.component.html',
    styleUrls: ['./tab-group.component.scss'],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [NgTemplateOutlet]
})
export class TabGroupComponent implements AfterViewInit {

  @ContentChildren(TabComponent)
  public tabsRef: QueryList<TabComponent>;

  private activeIndex = 0;

  /** 等待啟用的分頁，分頁可能還沒產生 */
  private pendingValue: any;

  constructor(
    private elementRef: ElementRef,
    private cdf: ChangeDetectorRef
  ) {
  }

  ngAfterViewInit() {
    this.update();
    this.tabsRef.changes.subscribe(() => this.update());
  }

  public active(index: number) {
    const tab = this.tabsRef.get(index);
    if (!tab) { return; }
    this.cdf.markForCheck();
    this.activeIndex = index;
    this.tabsRef.forEach(v => v.active = v == tab);
    this.showLabel();
  }

  public activeByValue(value: any) {
    this.pendingValue = value;
    this.update();
  }

  /**
   * 分頁增減後維持原本啟用的分頁，已被移除時改用相同位置的分頁
   */
  @Delay(0)
  private update() {
    const tabs = this.tabsRef.toArray();
    let index = this.pendingValue == undefined ? -1 : tabs.findIndex(tab => tab.value == this.pendingValue);
    if (index != -1) {
      this.pendingValue = undefined;
    } else {
      index = tabs.findIndex(tab => tab.active);
    }
    this.active(index == -1 ? Math.min(this.activeIndex, tabs.length - 1) : index);
  }

  @Delay(50)
  private showLabel() {
    this.elementRef.nativeElement.querySelector('.ttb-tab-label.active')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

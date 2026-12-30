import {
  Component,
  Input,
  TemplateRef,
  ViewChild,
  ChangeDetectionStrategy
} from '@angular/core';

@Component({
    selector: 'app-tab',
    templateUrl: './tab.component.html',
    styleUrls: ['./tab.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: true
})
export class TabComponent<T = any> {
  @ViewChild('all', { static: true })
  public templateRef: TemplateRef<any>;
  @ViewChild('label', { static: true })
  public labelRef: TemplateRef<any>;
  /** 只在分頁啟用時顯示的操作 */
  @ViewChild('actions', { static: true })
  public actionsRef: TemplateRef<any>;

  @Input() value: T;

  public active = false;
}

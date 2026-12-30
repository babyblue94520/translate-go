import {
  ApplicationRef,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Injector,
  Input,
  OnDestroy,
  TemplateRef,
  ViewChild,
  ViewContainerRef
} from '@angular/core';
import { Overlay } from '@cui/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { DomPortalOutlet, TemplatePortal } from '@angular/cdk/portal';
import { toolbarText } from 'ts/translate/toolbar.text';


@Component({
    selector: 'app-dialog',
    templateUrl: './dialog.component.html',
    styleUrls: ['./dialog.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [CdkTrapFocus]
})
export class DialogComponent implements OnDestroy {
  /** 開啟中的視窗，Esc 只關閉最上層 */
  private static readonly opened: DialogComponent[] = [];

  public readonly text = toolbarText;

  private dialogWindow: HTMLElement;
  private outlet: DomPortalOutlet;
  /** 開啟前的焦點，關閉後還原 */
  private previousFocus: HTMLElement;

  public show = false;

  @ViewChild(TemplateRef)
  protected templateRef: TemplateRef<any>;

  @Input()
  public windowSize: '' | 'full' = '';

  @Input()
  public title = '';

  private overlay = new Overlay({
    zIndex: 10000
    , onOpen: this.doOpen.bind(this)
    , onClose: this.doClose.bind(this)
  });

  private onKeydown = (event: KeyboardEvent) => {
    if (event.key != 'Escape' || event.isComposing || event.defaultPrevented) { return; }
    if (DialogComponent.opened[DialogComponent.opened.length - 1] != this) { return; }
    event.preventDefault();
    this.close();
  }

  @Input()
  public onClose = () => { }

  constructor(
    private cdf: ChangeDetectorRef,
    private injector: Injector,
    private viewContainerRef: ViewContainerRef
  ) {
  }

  ngOnDestroy() {
    this.destroy();
  }

  public isOpen(): boolean {
    return this.show;
  }

  public open() {
    if (this.show) {
      return;
    }
    this.show = true;
    this.previousFocus = document.activeElement as HTMLElement;
    DialogComponent.opened.push(this);
    document.addEventListener('keydown', this.onKeydown);
    this.overlay.open();
  }

  public close() {
    if (!this.leave()) { return; }
    this.onClose();
    this.overlay.close();
    this.previousFocus?.focus?.();
  }

  private leave(): boolean {
    const index = DialogComponent.opened.indexOf(this);
    if (index == -1) { return false; }
    DialogComponent.opened.splice(index, 1);
    document.removeEventListener('keydown', this.onKeydown);
    return true;
  }

  /**
   * 讓overlay 呼叫的callback
  */
  private doOpen() {
    this.cdf.markForCheck();
    if (!this.outlet) {
      const wrapper = this.overlay.getElement();
      this.outlet = new DomPortalOutlet(
        wrapper
        , this.injector.get<ApplicationRef>(ApplicationRef)
        , this.injector
      );
      this.outlet.attach(new TemplatePortal(
        this.templateRef
        , this.viewContainerRef
      ));
      this.dialogWindow = wrapper.querySelector('.ttb-dialog-window');
    }

    this.dialogWindow.focus({ preventScroll: true });
  }

  /**
   * 讓overlay 呼叫的callback
   * 等待動畫結束後才移除物件
  */
  private doClose() {
    this.cdf.markForCheck();
    this.show = false;
  }

  /**
   * 移除物件
   */
  private destroy() {
    this.leave();
    if (this.outlet) {
      this.outlet.dispose();
      this.outlet = null;
    }
    if (this.overlay) {
      this.overlay.destory();
      this.overlay = null;
    }
  }

  public getClassName(): string {
    return `ttb-dialog-window ${this.windowSize} ${this.show ? 'show' : ''}`;
  }
}

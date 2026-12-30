import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, inject, Input, Output } from '@angular/core';
import { Delay } from '@cui/core';
import { toolbarText } from 'ts/translate/toolbar.text';

/**
 * 按下按鈕後變成輸入框，用於新增與重新命名
 */
@Component({
  selector: 'app-inline-input',
  templateUrl: './inline-input.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class InlineInputComponent {
  public readonly text = toolbarText;

  private readonly elementRef: ElementRef<HTMLElement> = inject(ElementRef);

  @Input() label = '';
  @Input() hint = '';
  @Input() icon = '';
  @Input() iconOnly = false;
  @Input() placeholder = '';
  @Input() initial = '';
  @Input() disabled = false;
  /** 回傳錯誤訊息，沒有錯誤時回傳空字串 */
  @Input() validate: (value: string) => string = () => '';

  @Output() readonly confirmed = new EventEmitter<string>();

  public editing = false;
  public value = '';
  public error = '';

  public open() {
    this.editing = true;
    this.value = this.initial;
    this.error = '';
    this.focus('input');
  }

  public change(value: string) {
    this.value = value;
    value = value.trim();
    this.error = value && value != this.initial ? this.validate(value) : '';
  }

  public canSubmit(): boolean {
    const value = this.value.trim();
    return !!value && value != this.initial && !this.error;
  }

  public submit(event: Event) {
    event.preventDefault();
    if (!this.canSubmit()) { return; }
    this.editing = false;
    this.confirmed.emit(this.value.trim());
  }

  public cancel(event?: Event) {
    if ((event as KeyboardEvent)?.isComposing) { return; }
    // 只取消輸入，不關閉視窗
    event?.stopPropagation();
    this.editing = false;
    this.focus('button');
  }

  @Delay(50)
  private focus(selector: string) {
    const element: HTMLElement = this.elementRef.nativeElement.querySelector(selector);
    element?.focus();
    if (element instanceof HTMLInputElement) { element.select(); }
  }
}

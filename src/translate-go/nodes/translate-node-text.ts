import TranslateNode from './translate-node';

/**
 * 有 textNode 時只處理該文字節點，否則處理整個 Element 的內容 (translateKey)
 */
export default class TranslateNodeText extends TranslateNode<HTMLElement> {

  protected initKey() {
    return this.getValue();
  }

  protected setValue(data: string) {
    if (this.textNode) {
      this.textNode.data = data;
    } else {
      this.node.innerText = data;
    }
  }

  protected getValue(): string {
    return (this.textNode ? this.textNode.data : this.node.textContent) || '';
  }
}

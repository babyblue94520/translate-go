import TranslateGO from "../translate-go";


export default abstract class TranslateNode<T extends HTMLElement = any> {
  protected readonly key;
  private originValue: string;
  /** 翻譯後實際寫入的值 */
  private translatedValue: string;

  constructor(
    private readonly translateGo: TranslateGO,
    protected readonly node: T,
    protected readonly group: string,
    key: string = '',
    protected readonly textNode?: Text
  ) {
    this.key = key ? key : this.initKey().trim();
    this.originValue = this.getValue();
  }

  public getKey(): string {
    return this.key;
  }

  public getNode(): T {
    return <any>this.textNode || this.node;
  }

  /**
   * 重新掃描到已翻譯的節點時，沿用未翻譯前的值
   */
  public inherit(prev: TranslateNode) {
    if (prev && prev.translatedValue != undefined && prev.translatedValue == this.originValue) {
      this.originValue = prev.originValue;
      this.translatedValue = prev.translatedValue;
    }
  }

  public match(): boolean {
    return this.key != this.getTranslateText();
  }

  public translate(): string {
    const text = this.getTranslateText();
    if (text) {
      if (this.getValue() != text) {
        this.setValue(text);
      }
    } else {
      this.setValue(this.originValue);
    }
    this.translatedValue = this.getValue();
    return text;
  }

  private getTranslateText(): string {
    if (this.key.length == 0) { return this.key; }
    const args = {};
    for (const name of this.node.getAttributeNames()) {
      args[name] = this.node.getAttribute(name);
    }
    return this.translateGo.get(this.key, args, this.translateGo.getLanguage(), this.group);
  }

  public alive(): boolean {
    return this.getNode().isConnected;
  }

  public destroy() {
    this.setValue(this.originValue);
  }

  protected abstract initKey(): string;
  protected abstract setValue(text: string);
  protected abstract getValue(): string;
}

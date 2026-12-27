import TranslateNode from './translate-node';
/**
 * 有 textNode 時只處理該文字節點，否則處理整個 Element 的內容 (translateKey)
 */
export default class TranslateNodeText extends TranslateNode<HTMLElement> {
    protected initKey(): string;
    protected setValue(data: string): void;
    protected getValue(): string;
}

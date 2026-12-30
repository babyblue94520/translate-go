import TranslateGO from "../translate-go";
export default abstract class TranslateNode<T extends HTMLElement = any> {
    private readonly translateGo;
    protected readonly node: T;
    protected readonly group: string;
    protected readonly textNode?: Text;
    protected key: string;
    private readonly specifiedKey;
    private originValue;
    /** 翻譯後實際寫入的值 */
    private translatedValue;
    constructor(translateGo: TranslateGO, node: T, group: string, key?: string, textNode?: Text);
    getKey(): string;
    getNode(): T;
    /**
     * 重新掃描到已翻譯的節點時，沿用未翻譯前的值
     * @returns 是否沿用
     */
    inherit(prev: TranslateNode): boolean;
    /**
     * 目前的值是否仍為翻譯後寫入的值，false 代表已被程式改成其它內容
     */
    isTranslated(): boolean;
    match(): boolean;
    translate(): string;
    /**
     * key 不含前後空白，寫回時補上，才不會與相鄰的元素黏在一起
     */
    private keepSpace;
    private getTranslateText;
    alive(): boolean;
    /**
     * 還原成未翻譯的值，已被程式改成其它內容時不覆蓋
     */
    destroy(): void;
    protected abstract initKey(): string;
    protected abstract setValue(text: string): any;
    protected abstract getValue(): string;
}

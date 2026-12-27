import TranslateNode from "./translate-node";
export default class TranslateNodePlaceholder extends TranslateNode<HTMLInputElement | HTMLTextAreaElement> {
    protected initKey(): string;
    protected setValue(text: string): void;
    protected getValue(): string;
}

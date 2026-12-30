export default class TranslateNode {
    constructor(translateGo, node, group, key = '', textNode) {
        this.translateGo = translateGo;
        this.node = node;
        this.group = group;
        this.textNode = textNode;
        this.specifiedKey = !!key;
        this.key = key ? key : this.initKey().trim();
        this.originValue = this.getValue();
    }
    getKey() {
        return this.key;
    }
    getNode() {
        return this.textNode || this.node;
    }
    /**
     * 重新掃描到已翻譯的節點時，沿用未翻譯前的值
     * @returns 是否沿用
     */
    inherit(prev) {
        if (!prev || !prev.isTranslated()) {
            return false;
        }
        this.originValue = prev.originValue;
        this.translatedValue = prev.translatedValue;
        if (!this.specifiedKey) {
            this.key = this.originValue.trim();
        }
        return true;
    }
    /**
     * 目前的值是否仍為翻譯後寫入的值，false 代表已被程式改成其它內容
     */
    isTranslated() {
        return this.translatedValue != undefined && this.translatedValue == this.getValue();
    }
    match() {
        return this.key != this.getTranslateText();
    }
    translate() {
        const text = this.getTranslateText();
        if (text) {
            const value = this.keepSpace(text);
            if (this.getValue() != value) {
                this.setValue(value);
            }
        }
        else {
            this.setValue(this.originValue);
        }
        this.translatedValue = this.getValue();
        return text;
    }
    /**
     * key 不含前後空白，寫回時補上，才不會與相鄰的元素黏在一起
     */
    keepSpace(text) {
        if (this.specifiedKey) {
            return text;
        }
        const start = this.originValue.indexOf(this.key);
        return this.originValue.slice(0, start) + text + this.originValue.slice(start + this.key.length);
    }
    getTranslateText() {
        if (this.key.length == 0) {
            return this.key;
        }
        const args = {};
        for (const name of this.node.getAttributeNames()) {
            args[name] = this.node.getAttribute(name);
        }
        return this.translateGo.getByAttributes(this.key, args, this.group);
    }
    alive() {
        return this.getNode().isConnected;
    }
    /**
     * 還原成未翻譯的值，已被程式改成其它內容時不覆蓋
     */
    destroy() {
        if (this.isTranslated()) {
            this.setValue(this.originValue);
        }
    }
}

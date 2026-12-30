import { __decorate } from "tslib";
import { Delay } from '../ts/lib/cui/core/decorators/delay';
import { EventListenerContainer } from '../ts/lib/cui/core/listener/event-listener-container';
import { TranslateConst, TranslateEvent } from './constant';
import TranslateNodePlaceholder from './nodes/translate-node-placeholder';
import TranslateNodeSubmit from './nodes/translate-node-submit';
import TranslateNodeText from './nodes/translate-node-text';
import TranslateDB from './translate-db';
// 瀏覽器的 globalThis 就是 window，伺服器端沒有 window
globalThis['getTranslateGO'] = getTranslateGO;
/**
 * 取得TranslateGO
 */
export function getTranslateGO() {
    if (globalThis[TranslateConst.Prefix]) {
        return globalThis[TranslateConst.Prefix];
    }
    else {
        return globalThis[TranslateConst.Prefix] = new TranslateGO();
    }
}
export default class TranslateGO {
    constructor() {
        this.listeners = new EventListenerContainer();
        this.ignoreMap = new Map();
        this.translateGroupMap = new Map();
        this.nodeMap = new Map();
        /** 畫面文字用到的參數名稱，這些屬性異動時要重新翻譯 */
        this.argNames = new Set();
        this.observedArgCount = 0;
        this.languageMapping = {};
        /** 伺服器端沒有 MutationObserver，不掃描畫面，只提供翻譯資料的功能 */
        this.mutationObserver = typeof MutationObserver == 'undefined' ? undefined : new MutationObserver((mutations) => {
            this.mutationObserverHandler(mutations);
        });
        this.db = new TranslateDB();
        this.language = typeof navigator == 'undefined' ? 'en-US' : navigator.language;
        this.scanning = false;
        this.languages = [];
        this.doClearRemoveNode = () => {
            this.ignoreMap.forEach((v, k, m) => {
                if (!k.isConnected) {
                    m.delete(k);
                }
            });
            this.translateGroupMap.forEach((v, k, m) => {
                if (!k.isConnected) {
                    m.delete(k);
                }
            });
            // 還原後再移除，節點重新加入畫面時才能再次翻譯
            this.nodeMap.forEach((v, k, m) => {
                if (!v.alive()) {
                    v.destroy();
                    m.delete(k);
                }
            });
        };
    }
    /**
     * 設定其它 language code 的對應
     * @param mapping {'zh':'zh-TW'}
     */
    setLanguageMapping(mapping) {
        if (!mapping)
            return;
        for (const key in mapping) {
            this.languageMapping[key] = mapping[key];
        }
        const language = this.languageMapping[this.language] || this.language;
        if (this.language != language) {
            this.translate(language);
        }
    }
    /**
     * 設定備援語系，目前語系沒有翻譯的 key 改用這個語系，不傳入則停用。
     * 備援語系的翻譯資料同樣要以 load 載入，可以在設定之後才載入
     */
    setFallbackLanguage(language) {
        if (this.fallbackLanguage == language) {
            return;
        }
        this.fallbackLanguage = language;
        if (this.scanning) {
            this.doStart();
        }
        this.listeners.dispatch(TranslateEvent.SourceChanged);
    }
    getFallbackLanguage() {
        return this.fallbackLanguage;
    }
    getLanguage() {
        return this.language;
    }
    getLanguages() {
        return this.languages;
    }
    translate(language, force = false) {
        language = this.languageMapping[language];
        if (!language)
            return;
        if (!force && this.language == language)
            return;
        this.language = language;
        this.flushMutations();
        if (this.scanning) {
            // 原語系沒有翻譯的文字不在 nodeMap，須重新掃描
            this.scanDocument();
        }
        this.updateHtmlLang();
        this.doTranslate(this.nodeMap, force);
        this.listeners.dispatch(TranslateEvent.LanguageChanged);
    }
    load(language, source, group) {
        this.doLoad(language, source, group);
        this.afterLoad();
    }
    loadAll(languageSource, group) {
        for (const language in languageSource) {
            this.doLoad(language, languageSource[language], group);
        }
        this.afterLoad();
    }
    afterLoad() {
        // 對應的語系可能在 setLanguageMapping 之後才載入
        const language = this.languageMapping[this.language];
        const change = language && language != this.language && this.languages.indexOf(language) != -1;
        if (change) {
            this.language = language;
        }
        this.doStart();
        this.listeners.dispatch(TranslateEvent.SourceChanged);
        if (change) {
            this.listeners.dispatch(TranslateEvent.LanguageChanged);
        }
    }
    doLoad(language, source, group = TranslateConst.DefaultGroup) {
        if (this.languages.indexOf(language) == -1) {
            this.languages.push(language);
            this.languageMapping[language] = language;
        }
        this.db.load(language, source, group);
    }
    removeLanguageSource(group) {
        this.db.removeLanguageSource(group);
        this.listeners.dispatch(TranslateEvent.SourceChanged);
    }
    /**
     * 移除語系與其所有翻譯資料，移除的是目前語系時改用剩餘的第一個語系
     */
    removeLanguage(language) {
        const index = this.languages.indexOf(language);
        if (index == -1) {
            return;
        }
        this.languages.splice(index, 1);
        delete this.languageMapping[language];
        this.db.removeLanguage(language);
        if (this.language == language && this.languages.length > 0) {
            this.translate(this.languages[0]);
        }
        this.updateHtmlLang();
        this.listeners.dispatch(TranslateEvent.SourceChanged);
    }
    clearSource() {
        this.db = new TranslateDB();
        this.languages.length = 0;
    }
    isScanning() {
        return this.scanning;
    }
    start() {
        if (this.scanning) {
            return;
        }
        this.doStart();
    }
    stop() {
        this.removeEvents();
        this.scanning = false;
        this.restoreHtmlLang();
        this.clear();
    }
    addEventListener(event, callback, target) {
        this.listeners.addListener(event, callback, target);
    }
    removeEventListener(event, callback) {
        this.listeners.removeListener(event, callback);
    }
    removeAllEventListener(target) {
        this.listeners.removeAllListener(target);
    }
    get(key, args = {}, language = this.language, group) {
        return this.db.get(key, args, language, group, this.resolveFallback());
    }
    /**
     * 翻譯畫面上的元素，以元素的屬性作為參數，由 TranslateNode 使用
     * @internal
     */
    getByAttributes(key, attributes, group) {
        const names = new Set();
        const text = this.db.get(key, attributes, this.language, group, this.resolveFallback(), names);
        names.forEach(name => {
            // 大寫開頭或含空白的是翻譯 key，不會是屬性
            if (/^[^A-Z\s]\S*$/.test(name)) {
                this.argNames.add(name).add(name.toLowerCase());
            }
        });
        return text;
    }
    getNotFoundKeys() {
        return this.db.getNotFoundKeys();
    }
    getGroups() {
        return this.db.getGroups();
    }
    getGroupSource() {
        return this.db.getGroupSource();
    }
    getLanguageSource(group) {
        return this.db.getLanguageSource(group);
    }
    resolveFallback() {
        return this.languageMapping[this.fallbackLanguage] || this.fallbackLanguage;
    }
    /**
     * 讓 html lang 與畫面的語系一致，目前語系與備援語系都沒有載入時不改
     */
    updateHtmlLang() {
        if (!this.scanning) {
            return;
        }
        const language = [this.language, this.resolveFallback()].find(v => this.languages.indexOf(v) != -1);
        if (!language) {
            this.restoreHtmlLang();
            return;
        }
        const html = document.documentElement;
        if (this.originHtmlLang === undefined) {
            this.originHtmlLang = html.getAttribute('lang');
        }
        this.htmlLang = language;
        if (html.getAttribute('lang') != language) {
            html.setAttribute('lang', language);
        }
    }
    /**
     * 還原 html lang，已被程式改成其它語系時不覆蓋
     */
    restoreHtmlLang() {
        if (this.originHtmlLang === undefined) {
            return;
        }
        const html = document.documentElement;
        if (html.getAttribute('lang') == this.htmlLang) {
            if (this.originHtmlLang === null) {
                html.removeAttribute('lang');
            }
            else {
                html.setAttribute('lang', this.originHtmlLang);
            }
        }
        this.originHtmlLang = undefined;
    }
    doStart() {
        if (!this.mutationObserver) {
            return;
        }
        this.flushMutations();
        this.removeEvents();
        this.scanning = true;
        this.updateHtmlLang();
        this.scanDocument();
        this.doTranslate(this.nodeMap, true);
    }
    scanDocument() {
        this.scan(document.head);
        this.scan(document.body);
    }
    /**
     * disconnect 會捨棄尚未處理的異動，須先處理
     */
    flushMutations() {
        if (!this.mutationObserver) {
            return;
        }
        this.mutationObserverHandler(this.mutationObserver.takeRecords());
    }
    mutationObserverHandler(mutations) {
        const map = new Map();
        const scans = new Set();
        const ignores = new Set();
        const argTargets = new Set();
        let removed = false;
        mutations.forEach((mutation) => {
            const target = mutation.target;
            switch (mutation.type) {
                case 'attributes':
                    if (this.argNames.has(mutation.attributeName)) {
                        argTargets.add(target);
                    }
                    switch (mutation.attributeName.toLowerCase()) {
                        case TranslateConst.TranslateKey:
                            if (!target.getAttribute(TranslateConst.TranslateKey)) {
                                this.nodeMap.delete(target);
                            }
                            scans.add(target);
                            break;
                        case TranslateConst.IgnoreAttributeName:
                            ignores.add(target);
                            scans.add(target);
                            break;
                        case TranslateConst.TranslateGroup:
                        case 'placeholder':
                            scans.add(target);
                            break;
                        case 'value':
                        case 'type':
                            this.scanValue(target, map);
                            break;
                    }
                    break;
                case 'characterData':
                    scans.add(target);
                    break;
                case 'childList':
                    removed = removed || mutation.removedNodes.length > 0;
                    if (target.getAttribute(TranslateConst.TranslateKey)) {
                        scans.add(target);
                    }
                    else {
                        mutation.addedNodes.forEach(node => scans.add(node));
                    }
                    break;
            }
        });
        this.resetIgnore(ignores);
        scans.forEach(node => {
            // 上層已在掃描範圍內就不用重複掃描
            if (node.isConnected && !this.isInside(node.parentNode, scans)) {
                this.scan(node, map);
            }
        });
        argTargets.forEach(element => this.scanArgs(element, map));
        if (map.size > 0) {
            this.doTranslate(map);
        }
        else if (this.argNames.size != this.observedArgCount) {
            this.addEvents();
        }
        if (map.size > 0 || removed) {
            this.clearRemoveNode();
        }
    }
    isInside(node, targets) {
        for (; node; node = node.parentNode) {
            if (targets.has(node)) {
                return true;
            }
        }
        return false;
    }
    /**
     * nottranslate 異動後，重新判斷該範圍是否忽略，改為忽略的還原成未翻譯的內容
     */
    resetIgnore(targets) {
        if (targets.size == 0) {
            return;
        }
        [this.ignoreMap, this.translateGroupMap].forEach((map) => {
            map.forEach((v, k, m) => {
                if (this.isInside(k, targets)) {
                    m.delete(k);
                }
            });
        });
        this.nodeMap.forEach((v, k, m) => {
            if (k.isConnected && this.isInside(k, targets)
                && this.ignore(k instanceof Text ? this.getParent(k) : k)) {
                v.destroy();
                m.delete(k);
            }
        });
    }
    /**
     * 監聽 Element 新增跟異動事件
     */
    addEvents() {
        if (this.scanning) {
            this.observedArgCount = this.argNames.size;
            this.mutationObserver.observe(document.documentElement, {
                attributeFilter: ['value', 'type', 'placeholder', TranslateConst.TranslateKey, TranslateConst.TranslateGroup, TranslateConst.IgnoreAttributeName, ...this.argNames],
                attributes: true,
                childList: true,
                characterData: true,
                subtree: true
            });
        }
    }
    /**
     * 移除 Element 新增跟異動事件
     */
    removeEvents() {
        var _a;
        (_a = this.mutationObserver) === null || _a === void 0 ? void 0 : _a.disconnect();
    }
    /**
     * input 的 value 或 type 異動
     */
    scanValue(target, map) {
        if (!(target instanceof HTMLInputElement) || !target.isConnected || this.ignore(target)) {
            return;
        }
        const key = target.type == 'submit' ? target.getAttribute(TranslateConst.TranslateKey) : '';
        this.addNode(new TranslateNodeSubmit(this, target, this.findGroup(target), key), map);
    }
    /**
     * 參數異動，只影響使用該元素屬性的文字，不用掃描下層元素
     */
    scanArgs(element, map) {
        if (!element.isConnected || this.ignore(element)) {
            return;
        }
        if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
            || element.getAttribute(TranslateConst.TranslateKey)) {
            this.scan(element, map);
            return;
        }
        element.childNodes.forEach(child => {
            if (child instanceof Text) {
                this.scanText(child, map);
            }
        });
    }
    scan(node, map) {
        // node is Text
        if (node instanceof Text) {
            this.scanText(node, map);
        }
        else if (node.nodeType == 1) {
            if (this.ignore(node)) {
                return;
            }
            const element = node;
            const key = element.getAttribute(TranslateConst.TranslateKey);
            if (element instanceof HTMLInputElement) {
                if (element.tagName == 'INPUT'
                    && element.value != undefined
                    && ((element === null || element === void 0 ? void 0 : element.type) || '').toLowerCase() == 'submit') {
                    // find sumbit button
                    this.addNode(new TranslateNodeSubmit(this, element, this.findGroup(element), key), map);
                }
                else {
                    this.scanPlaceholder(element, key, map);
                }
            }
            else {
                if (key) {
                    this.addNode(new TranslateNodeText(this, element, this.findGroup(element), key), map);
                }
                else {
                    if (element instanceof HTMLTextAreaElement) {
                        this.scanPlaceholder(element, key, map);
                    }
                    element.childNodes.forEach((child) => {
                        this.scan(child, map);
                    });
                }
            }
        }
    }
    scanPlaceholder(element, key, map) {
        // 已翻譯的 placeholder 被清空時也要處理，才不會再蓋回翻譯
        if (element.placeholder || this.nodeMap.has(element)) {
            this.addNode(new TranslateNodePlaceholder(this, element, this.findGroup(element), key), map);
        }
    }
    scanText(node, map) {
        const parent = this.getParent(node);
        if (parent.getAttribute(TranslateConst.TranslateKey)) {
            // 由指定 key 的 Element 整個處理
            this.scan(parent, map);
            return;
        }
        const prev = this.nodeMap.get(node);
        if (prev && prev.isTranslated()) {
            // 只有畫面異動時才需要重新判斷群組
            if (!map) {
                return;
            }
        }
        else if (node.data.indexOf('{') == -1) {
            if (prev) {
                this.nodeMap.delete(node);
            }
            return;
        }
        if (this.ignore(parent)) {
            return;
        }
        this.addNode(new TranslateNodeText(this, parent, this.findGroup(parent), '', node), map);
    }
    addNode(translateNode, map) {
        const node = translateNode.getNode();
        const prev = this.nodeMap.get(node);
        // input 的 value 與 placeholder 是不同的翻譯對象，不可互相沿用
        const same = prev && prev.constructor == translateNode.constructor;
        if ((same && translateNode.inherit(prev)) || translateNode.match()) {
            this.nodeMap.set(node, translateNode);
            if (map) {
                map.set(node, translateNode);
            }
        }
        else if (same) {
            this.nodeMap.delete(node);
        }
    }
    ignore(node) {
        if (node) {
            if (this.ignoreMap.get(node)) {
                return true;
            }
            if (this.translateGroupMap.get(node)) {
                return false;
            }
            if (node == document.documentElement) {
                return false;
            }
            if (node.nodeType == 1) {
                const element = node;
                if (TranslateConst.IgnoreTagArray[element.tagName]) {
                    return true;
                }
                const value = element.getAttribute(TranslateConst.IgnoreAttributeName);
                if (value == undefined || value == 'false') {
                    const ignore = this.ignore(this.getParent(element));
                    if (ignore) {
                        this.ignoreMap.set(element, true);
                    }
                    else {
                        this.translateGroupMap.set(element, element.getAttribute(TranslateConst.TranslateGroup) || TranslateConst.DefaultGroup);
                    }
                    return ignore;
                }
                else {
                    this.ignoreMap.set(element, true);
                    return true;
                }
            }
        }
        return true;
    }
    findGroup(element) {
        while (element && element != document.documentElement) {
            const group = element.getAttribute(TranslateConst.TranslateGroup);
            if (group) {
                return group;
            }
            element = this.getParent(element);
        }
        return undefined;
    }
    getParent(element) {
        if (element) {
            if (element.parentElement != undefined) {
                return element.parentElement;
            }
            if (element.parentNode != undefined) {
                return element.parentNode;
            }
        }
        return undefined;
    }
    doTranslate(map, force = false) {
        this.removeEvents();
        if (force) {
            this.db.clearCache();
        }
        map.forEach((v, k, m) => {
            if (v.alive()) {
                v.translate();
            }
            else {
                v.destroy();
                m.delete(k);
            }
        });
        this.addEvents();
    }
    clearRemoveNode() {
        this.doClearRemoveNode();
    }
    clear() {
        this.nodeMap.forEach(node => {
            node.destroy();
        });
        this.nodeMap.clear();
        this.ignoreMap.clear();
        this.translateGroupMap.clear();
        this.argNames.clear();
    }
}
__decorate([
    Delay(10000, 30000)
], TranslateGO.prototype, "clearRemoveNode", null);

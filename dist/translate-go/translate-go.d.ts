import { TranslateEvent } from './constant';
import { TranslateArgs, TranslateGroupSource, TranslateLanguageSource, TranslateSource } from './interface';
/**
 * 取得TranslateGO
 */
export declare function getTranslateGO(): TranslateGO;
export default class TranslateGO {
    private readonly listeners;
    private readonly ignoreMap;
    private readonly translateGroupMap;
    private readonly nodeMap;
    /** 畫面文字用到的參數名稱，這些屬性異動時要重新翻譯 */
    private readonly argNames;
    private observedArgCount;
    private readonly languageMapping;
    /** 伺服器端沒有 MutationObserver，不掃描畫面，只提供翻譯資料的功能 */
    private readonly mutationObserver;
    private db;
    private language;
    private fallbackLanguage;
    /** 翻譯前的 html lang，undefined 代表尚未改過，null 代表原本沒有設定 */
    private originHtmlLang;
    private htmlLang;
    private scanning;
    private languages;
    /**
     * 設定其它 language code 的對應
     * @param mapping {'zh':'zh-TW'}
     */
    setLanguageMapping(mapping: {
        [key: string]: string;
    }): void;
    /**
     * 設定備援語系，目前語系沒有翻譯的 key 改用這個語系，不傳入則停用。
     * 備援語系的翻譯資料同樣要以 load 載入，可以在設定之後才載入
     */
    setFallbackLanguage(language?: string): void;
    getFallbackLanguage(): string;
    getLanguage(): string;
    getLanguages(): string[];
    translate(language: string, force?: boolean): void;
    load(language: string, source: TranslateSource, group?: string): void;
    loadAll(languageSource: TranslateLanguageSource, group?: string): void;
    private afterLoad;
    private doLoad;
    removeLanguageSource(group: string): void;
    /**
     * 移除語系與其所有翻譯資料，移除的是目前語系時改用剩餘的第一個語系
     */
    removeLanguage(language: string): void;
    clearSource(): void;
    isScanning(): boolean;
    start(): void;
    stop(): void;
    addEventListener(event: TranslateEvent, callback: Function, target?: any): void;
    removeEventListener(event: TranslateEvent, callback: Function): void;
    removeAllEventListener(target: any): void;
    get(key: string, args?: TranslateArgs, language?: string, group?: string): string;
    /**
     * 翻譯畫面上的元素，以元素的屬性作為參數，由 TranslateNode 使用
     * @internal
     */
    getByAttributes(key: string, attributes: TranslateArgs, group?: string): string;
    getNotFoundKeys(): TranslateLanguageSource;
    getGroups(): string[];
    getGroupSource(): TranslateGroupSource;
    getLanguageSource(group: string): TranslateLanguageSource;
    private resolveFallback;
    /**
     * 讓 html lang 與畫面的語系一致，目前語系與備援語系都沒有載入時不改
     */
    private updateHtmlLang;
    /**
     * 還原 html lang，已被程式改成其它語系時不覆蓋
     */
    private restoreHtmlLang;
    private doStart;
    private scanDocument;
    /**
     * disconnect 會捨棄尚未處理的異動，須先處理
     */
    private flushMutations;
    private mutationObserverHandler;
    private isInside;
    /**
     * nottranslate 異動後，重新判斷該範圍是否忽略，改為忽略的還原成未翻譯的內容
     */
    private resetIgnore;
    /**
     * 監聽 Element 新增跟異動事件
     */
    private addEvents;
    /**
     * 移除 Element 新增跟異動事件
     */
    private removeEvents;
    /**
     * input 的 value 或 type 異動
     */
    private scanValue;
    /**
     * 參數異動，只影響使用該元素屬性的文字，不用掃描下層元素
     */
    private scanArgs;
    private scan;
    private scanPlaceholder;
    private scanText;
    private addNode;
    private ignore;
    private findGroup;
    private getParent;
    private doTranslate;
    private clearRemoveNode;
    private doClearRemoveNode;
    private clear;
}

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
    private readonly languageMapping;
    /** 伺服器端沒有 MutationObserver，不掃描畫面，只提供翻譯資料的功能 */
    private readonly mutationObserver;
    private db;
    private language;
    private scanning;
    private languages;
    /**
     * 設定其它 language code 的對應
     * @param mapping {'zh':'zh-TW'}
     */
    setLanguageMapping(mapping: {
        [key: string]: string;
    }): void;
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
    getNotFoundKeys(): TranslateLanguageSource;
    getGroups(): string[];
    getGroupSource(): TranslateGroupSource;
    getLanguageSource(group: string): TranslateLanguageSource;
    private doStart;
    private scanDocument;
    /**
     * disconnect 會捨棄尚未處理的異動，須先處理
     */
    private flushMutations;
    private mutationObserverHandler;
    private isInside;
    /**
     * nottranslate 異動後，重新判斷該範圍是否忽略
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

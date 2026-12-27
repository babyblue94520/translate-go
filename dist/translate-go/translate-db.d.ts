import { TranslateArgs, TranslateGroupSource, TranslateLanguageSource, TranslateSource } from "./interface";
export default class TranslateDB {
    private readonly keyRegexp;
    private readonly nestRegexp;
    private readonly groups;
    private readonly notFoundKeys;
    private readonly groupSource;
    private cacheResult;
    load(language: string, source: TranslateSource, group: string): void;
    getNotFoundKeys(): TranslateLanguageSource;
    get(key: string, args: TranslateArgs, language: string, group?: string): string;
    getGroups(): string[];
    getGroupSource(): TranslateGroupSource;
    getLanguageSource(group: string): TranslateLanguageSource;
    removeLanguageSource(group: string): void;
    /**
     * 移除所有群組中該語系的翻譯資料
     */
    removeLanguage(language: string): void;
    clearCache(): void;
    private updateGroups;
    /**
     * 依序使用第一個能翻譯的群組，全部群組都無法翻譯才算找不到
     */
    private resolveAll;
    private resolve;
    private getCache;
    private getSource;
    private getNotFoundSource;
}

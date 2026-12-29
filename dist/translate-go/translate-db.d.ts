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
    /**
     * @param fallback 備援語系，language 沒有翻譯的 key 改用這個語系
     * @param names 以元素屬性作為參數時傳入，收集解析過程中查過的 key，並支援駝峰參數
     */
    get(key: string, args: TranslateArgs, language: string, group?: string, fallback?: string, names?: Set<string>): string;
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
     * 依序使用第一個能翻譯的群組，全部群組都無法翻譯才算找不到。
     * 所有群組都沒有目前語系的翻譯時，才使用備援語系
     */
    private resolveAll;
    private resolve;
    /**
     * HTML 的屬性名稱一律是小寫，{userName} 要對應到 username。
     * 大寫開頭的是翻譯 key，例如 {Name} 不可被 name 屬性取代
     */
    private getCamelCaseArg;
    private getCache;
    private getSource;
    private getNotFoundSource;
}

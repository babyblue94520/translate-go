import { TranslateArgs, TranslateGroupSource, TranslateLanguageSource, TranslateSource } from "./interface";

interface Resolved {
  text: string;
  /** 解析過程中查過的 key，參數含有其中任何一個時不可使用快取 */
  names: string[];
  /** 找不到翻譯的 key */
  misses: string[];
}

interface ResolvedCache {
  [group: string]: { [language: string]: { [key: string]: Resolved } };
}

export default class TranslateDB {
  private readonly keyRegexp = new RegExp('([^$]?)\{([^{}]+)}', 'g');
  private readonly nestRegexp = /\{[^{}]+}/;

  private readonly groups = [];
  private readonly notFoundKeys: TranslateLanguageSource = {};
  private readonly groupSource: TranslateGroupSource = {};

  private cacheResult: ResolvedCache = {};

  public load(language: string, source: TranslateSource, group: string) {
    const target = this.getSource(group, language);
    const notFound = this.getNotFoundSource(language);
    for (const key in source) {
      target[key] = source[key];
      delete notFound[key];
    }
    this.clearCache();
    this.updateGroups();
  }

  public getNotFoundKeys(): TranslateLanguageSource {
    return this.notFoundKeys;
  }

  public get(key: string, args: TranslateArgs = {}, language: string, group?: string): string {
    if (!key) {
      console.warn(key, 'translate source not found.');
      return key;
    }
    if (typeof key != 'string') {
      console.warn('key must be a string.');
      return key;
    }
    if (key.indexOf('{') == -1) { return key; }

    const result = group ? this.resolve(key, args, language, group) : this.resolveAll(key, args, language);
    if (result.misses.length > 0) {
      const notFound = this.getNotFoundSource(language);
      for (const name of result.misses) {
        notFound[name] = name;
      }
    }
    return result.text;
  }

  public getGroups(): string[] {
    return this.groups;
  }

  public getGroupSource(): TranslateGroupSource {
    return this.groupSource;
  }

  public getLanguageSource(group: string): TranslateLanguageSource {
    return this.groupSource[group];
  }

  public removeLanguageSource(group: string) {
    delete this.groupSource[group];
    delete this.cacheResult[group];
    this.updateGroups();
  }

  /**
   * 移除所有群組中該語系的翻譯資料
   */
  public removeLanguage(language: string) {
    for (const group in this.groupSource) {
      delete this.groupSource[group][language];
    }
    delete this.notFoundKeys[language];
    this.clearCache();
  }

  public clearCache() {
    this.cacheResult = {};
  }

  private updateGroups() {
    this.groups.length = 0;
    for (const group in this.groupSource) {
      this.groups.push(group);
    }
    this.groups.sort();
  }

  /**
   * 依序使用第一個能翻譯的群組，全部群組都無法翻譯才算找不到
   */
  private resolveAll(key: string, args: TranslateArgs, language: string): Resolved {
    const misses = [];
    for (const group in this.groupSource) {
      const result = this.resolve(key, args, language, group);
      if (result.text != key) return result;
      misses.push(...result.misses);
    }
    return { text: key, names: [], misses: misses };
  }

  private resolve(key: string, args: TranslateArgs, language: string, group: string): Resolved {
    const cache = this.getCache(group, language);
    const cached = cache[key];
    if (cached && !cached.names.some(name => args[name] != undefined)) { return cached; }

    const source = this.groupSource[group]?.[language] || {};
    const result: Resolved = { text: key, names: [], misses: [] };
    let useArgs = false;
    // 已展開過的巢狀 key，避免循環參照
    const expanded = {};
    let nestedNames: string[];
    do {
      nestedNames = [];
      result.text = result.text.replace(this.keyRegexp, (match, prefix, name) => {
        if (expanded[name]) { return match; }
        result.names.push(name);
        let text = args[name];
        if (text != undefined) {
          useArgs = true;
        } else {
          text = source[name];
          if (!text) {
            result.misses.push(name);
            return match;
          }
        }
        if (this.nestRegexp.test(text)) {
          nestedNames.push(name);
        }
        return prefix + text;
      });
      for (const name of nestedNames) {
        expanded[name] = true;
      }
    } while (nestedNames.length > 0);

    if (!useArgs) {
      cache[key] = result;
    }
    return result;
  }

  private getCache(group: string, language: string): { [key: string]: Resolved } {
    const temp = (this.cacheResult[group] || (this.cacheResult[group] = {}));
    return temp[language] || (temp[language] = {});
  }

  private getSource(group: string, language: string): TranslateSource {
    const temp = (this.groupSource[group] || (this.groupSource[group] = {}));
    return temp[language] || (temp[language] = {});
  }

  private getNotFoundSource(language: string): TranslateSource {
    return this.notFoundKeys[language] || (this.notFoundKeys[language] = {});
  }
}

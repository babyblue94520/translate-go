import { TranslateArgs, TranslateGroupSource, TranslateLanguageSource, TranslateSource } from "./interface";

interface Resolved {
  text: string;
  /** 解析過程中查過的 key，參數含有其中任何一個時不可使用快取 */
  names: string[];
  /** 目前語系找不到翻譯的 key，包含改用備援語系的 */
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

  /**
   * @param fallback 備援語系，language 沒有翻譯的 key 改用這個語系
   * @param names 以元素屬性作為參數時傳入，收集解析過程中查過的 key，並支援駝峰參數
   */
  public get(key: string, args: TranslateArgs = {}, language: string, group?: string, fallback?: string, names?: Set<string>): string {
    if (!key) {
      console.warn(key, 'translate source not found.');
      return key;
    }
    if (typeof key != 'string') {
      console.warn('key must be a string.');
      return key;
    }
    if (key.indexOf('{') == -1) { return key; }

    const isAttribute = !!names;
    if (fallback == language) { fallback = undefined; }
    const result = group
      ? this.resolve(key, args, language, group, isAttribute, fallback)
      : this.resolveAll(key, args, language, isAttribute, fallback);
    if (names) {
      result.names.forEach(name => names.add(name));
    }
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
   * 依序使用第一個能翻譯的群組，全部群組都無法翻譯才算找不到。
   * 所有群組都沒有目前語系的翻譯時，才使用備援語系
   */
  private resolveAll(key: string, args: TranslateArgs, language: string, isAttribute: boolean, fallback?: string): Resolved {
    const names = [];
    const misses = [];
    for (const group in this.groupSource) {
      const result = this.resolve(key, args, language, group, isAttribute);
      if (result.text != key) {
        return fallback && result.misses.length > 0
          ? this.resolve(key, args, language, group, isAttribute, fallback)
          : result;
      }
      names.push(...result.names);
      misses.push(...result.misses);
    }
    if (fallback) {
      for (const group in this.groupSource) {
        const result = this.resolve(key, args, language, group, isAttribute, fallback);
        if (result.text != key) return result;
      }
    }
    return { text: key, names: names, misses: misses };
  }

  private resolve(key: string, args: TranslateArgs, language: string, group: string, isAttribute: boolean, fallback?: string): Resolved {
    const cache = this.getCache(group, fallback ? `${language}|${fallback}` : language);
    const cached = cache[key];
    if (cached && !cached.names.some(name =>
      args[name] != undefined || (isAttribute && this.getCamelCaseArg(args, name) != undefined)
    )) { return cached; }

    const source = this.groupSource[group]?.[language] || {};
    const fallbackSource = this.groupSource[group]?.[fallback] || {};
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
        let isArg = text != undefined;
        if (!isArg) {
          text = source[name];
          if (!text) {
            text = fallbackSource[name];
            if (!text && isAttribute) {
              text = this.getCamelCaseArg(args, name);
              isArg = text != undefined;
            }
            // 使用備援語系時，仍要記錄目前語系缺少翻譯
            if (!isArg) { result.misses.push(name); }
          }
        }
        if (isArg) {
          useArgs = true;
        } else if (!text) {
          return match;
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

  /**
   * HTML 的屬性名稱一律是小寫，{userName} 要對應到 username。
   * 大寫開頭的是翻譯 key，例如 {Name} 不可被 name 屬性取代
   */
  private getCamelCaseArg(args: TranslateArgs, name: string): string {
    return /^[a-z]/.test(name) ? args[name.toLowerCase()] : undefined;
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

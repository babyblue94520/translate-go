export default class TranslateDB {
    constructor() {
        this.keyRegexp = new RegExp('([^$]?)\{([^{}]+)}', 'g');
        this.nestRegexp = /\{[^{}]+}/;
        this.groups = [];
        this.notFoundKeys = {};
        this.groupSource = {};
        this.cacheResult = {};
    }
    load(language, source, group) {
        const target = this.getSource(group, language);
        const notFound = this.getNotFoundSource(language);
        for (const key in source) {
            target[key] = source[key];
            delete notFound[key];
        }
        this.clearCache();
        this.updateGroups();
    }
    getNotFoundKeys() {
        return this.notFoundKeys;
    }
    /**
     * @param fallback 備援語系，language 沒有翻譯的 key 改用這個語系
     * @param names 以元素屬性作為參數時傳入，收集解析過程中查過的 key，並支援駝峰參數
     */
    get(key, args = {}, language, group, fallback, names) {
        if (!key) {
            console.warn(key, 'translate source not found.');
            return key;
        }
        if (typeof key != 'string') {
            console.warn('key must be a string.');
            return key;
        }
        if (key.indexOf('{') == -1) {
            return key;
        }
        const isAttribute = !!names;
        if (fallback == language) {
            fallback = undefined;
        }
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
    getGroups() {
        return this.groups;
    }
    getGroupSource() {
        return this.groupSource;
    }
    getLanguageSource(group) {
        return this.groupSource[group];
    }
    removeLanguageSource(group) {
        delete this.groupSource[group];
        delete this.cacheResult[group];
        this.updateGroups();
    }
    /**
     * 移除所有群組中該語系的翻譯資料
     */
    removeLanguage(language) {
        for (const group in this.groupSource) {
            delete this.groupSource[group][language];
        }
        delete this.notFoundKeys[language];
        this.clearCache();
    }
    clearCache() {
        this.cacheResult = {};
    }
    updateGroups() {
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
    resolveAll(key, args, language, isAttribute, fallback) {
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
                if (result.text != key)
                    return result;
            }
        }
        return { text: key, names: names, misses: misses };
    }
    resolve(key, args, language, group, isAttribute, fallback) {
        var _a, _b;
        const cache = this.getCache(group, fallback ? `${language}|${fallback}` : language);
        const cached = cache[key];
        if (cached && !cached.names.some(name => args[name] != undefined || (isAttribute && this.getCamelCaseArg(args, name) != undefined))) {
            return cached;
        }
        const source = ((_a = this.groupSource[group]) === null || _a === void 0 ? void 0 : _a[language]) || {};
        const fallbackSource = ((_b = this.groupSource[group]) === null || _b === void 0 ? void 0 : _b[fallback]) || {};
        const result = { text: key, names: [], misses: [] };
        let useArgs = false;
        // 已展開過的巢狀 key，避免循環參照
        const expanded = {};
        let nestedNames;
        do {
            nestedNames = [];
            result.text = result.text.replace(this.keyRegexp, (match, prefix, name) => {
                if (expanded[name]) {
                    return match;
                }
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
                        if (!isArg) {
                            result.misses.push(name);
                        }
                    }
                }
                if (isArg) {
                    useArgs = true;
                }
                else if (!text) {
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
    getCamelCaseArg(args, name) {
        return /^[a-z]/.test(name) ? args[name.toLowerCase()] : undefined;
    }
    getCache(group, language) {
        const temp = (this.cacheResult[group] || (this.cacheResult[group] = {}));
        return temp[language] || (temp[language] = {});
    }
    getSource(group, language) {
        const temp = (this.groupSource[group] || (this.groupSource[group] = {}));
        return temp[language] || (temp[language] = {});
    }
    getNotFoundSource(language) {
        return this.notFoundKeys[language] || (this.notFoundKeys[language] = {});
    }
}

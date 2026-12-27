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
    get(key, args = {}, language, group) {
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
        const result = group ? this.resolve(key, args, language, group) : this.resolveAll(key, args, language);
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
     * 依序使用第一個能翻譯的群組，全部群組都無法翻譯才算找不到
     */
    resolveAll(key, args, language) {
        const misses = [];
        for (const group in this.groupSource) {
            const result = this.resolve(key, args, language, group);
            if (result.text != key)
                return result;
            misses.push(...result.misses);
        }
        return { text: key, names: [], misses: misses };
    }
    resolve(key, args, language, group) {
        var _a;
        const cache = this.getCache(group, language);
        const cached = cache[key];
        if (cached && !cached.names.some(name => args[name] != undefined)) {
            return cached;
        }
        const source = ((_a = this.groupSource[group]) === null || _a === void 0 ? void 0 : _a[language]) || {};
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
                if (text != undefined) {
                    useArgs = true;
                }
                else {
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

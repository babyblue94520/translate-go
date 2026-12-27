import { Delay } from '../ts/lib/cui/core/decorators/delay';
import { EventListenerContainer } from '../ts/lib/cui/core/listener/event-listener-container';
import { TranslateConst, TranslateEvent } from './constant';
import { TranslateArgs, TranslateGroupSource, TranslateLanguageSource, TranslateSource } from './interface';
import TranslateNode from './nodes/translate-node';
import TranslateNodePlaceholder from './nodes/translate-node-placeholder';
import TranslateNodeSubmit from './nodes/translate-node-submit';
import TranslateNodeText from './nodes/translate-node-text';
import TranslateDB from './translate-db';


window['getTranslateGO'] = getTranslateGO;

/**
 * 取得TranslateGO
 */
export function getTranslateGO(): TranslateGO {
  if (window[TranslateConst.Prefix]) {
    return window[TranslateConst.Prefix];
  } else {
    return window[TranslateConst.Prefix] = new TranslateGO();
  }
}

export default class TranslateGO {
  private readonly listeners = new EventListenerContainer<TranslateEvent, Function>();
  private readonly ignoreMap = new Map<Node, boolean>();
  private readonly translateGroupMap = new Map<Node, string>();
  private readonly nodeMap = new Map<Node, TranslateNode>();

  private readonly languageMapping = {};

  private readonly mutationObserver = new MutationObserver((mutations) => {
    this.mutationObserverHandler(mutations);
  });

  private db: TranslateDB = new TranslateDB();

  private language = navigator.language;
  private scanning = false;
  private languages = [];


  /**
   * 設定其它 language code 的對應
   * @param mapping {'zh':'zh-TW'}
   */
  public setLanguageMapping(mapping: { [key: string]: string }): void {
    if (!mapping) return;
    for (const key in mapping) {
      this.languageMapping[key] = mapping[key];
    }
    const language = this.languageMapping[this.language] || this.language;
    if (this.language != language) {
      this.translate(language);
    }
  }

  public getLanguage(): string {
    return this.language;
  }
  public getLanguages(): string[] {
    return this.languages;
  }

  public translate(language: string, force = false) {
    language = this.languageMapping[language];
    if (!language) return;
    if (!force && this.language == language) return;
    this.language = language;
    this.flushMutations();
    if (this.scanning) {
      // 原語系沒有翻譯的文字不在 nodeMap，須重新掃描
      this.scanDocument();
    }
    this.doTranslate(this.nodeMap, force);
    this.listeners.dispatch(TranslateEvent.LanguageChanged);
  }

  public load(language: string, source: TranslateSource, group?: string) {
    this.doLoad(language, source, group);
    this.afterLoad();
  }

  public loadAll(languageSource: TranslateLanguageSource, group?: string) {
    for (const language in languageSource) {
      this.doLoad(language, languageSource[language], group);
    }
    this.afterLoad();
  }

  private afterLoad() {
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

  private doLoad(language: string, source: TranslateSource, group: string = TranslateConst.DefaultGroup) {
    if (this.languages.indexOf(language) == -1) {
      this.languages.push(language);
      this.languageMapping[language] = language;
    }
    this.db.load(language, source, group);
  }

  public removeLanguageSource(group: string) {
    this.db.removeLanguageSource(group);
    this.listeners.dispatch(TranslateEvent.SourceChanged);
  }

  public clearSource() {
    this.db = new TranslateDB();
    this.languages.length = 0;
  }

  public isScanning(): boolean {
    return this.scanning;
  }

  public start() {
    if (this.scanning) { return; }
    this.doStart();
  }

  public stop() {
    this.removeEvents();
    this.scanning = false;
    this.clear();
  }

  public addEventListener(event: TranslateEvent, callback: Function, target?: any) {
    this.listeners.addListener(event, callback, target);
  }

  public removeEventListener(event: TranslateEvent, callback: Function) {
    this.listeners.removeListener(event, callback);
  }

  public removeAllEventListener(target: any) {
    this.listeners.removeAllListener(target);
  }


  public get(key: string, args: TranslateArgs = {}, language: string = this.language, group?: string): string {
    return this.db.get(key, args, language, group);
  }

  public getNotFoundKeys(): TranslateLanguageSource {
    return this.db.getNotFoundKeys();
  }

  public getGroups(): string[] {
    return this.db.getGroups();
  }

  public getGroupSource(): TranslateGroupSource {
    return this.db.getGroupSource();
  }

  public getLanguageSource(group: string): TranslateLanguageSource {
    return this.db.getLanguageSource(group);
  }

  private doStart() {
    this.flushMutations();
    this.removeEvents();
    this.scanning = true;
    this.scanDocument();
    this.doTranslate(this.nodeMap, true);
  }

  private scanDocument() {
    this.scan(document.head);
    this.scan(document.body);
  }

  /**
   * disconnect 會捨棄尚未處理的異動，須先處理
   */
  private flushMutations() {
    this.mutationObserverHandler(this.mutationObserver.takeRecords());
  }

  private mutationObserverHandler(mutations: MutationRecord[]) {
    const map = new Map<Node, TranslateNode>();
    const scans = new Set<Node>();
    const ignores = new Set<Node>();
    let removed = false;
    mutations.forEach((mutation) => {
      const target = mutation.target;
      switch (mutation.type) {
        case 'attributes':
          switch (mutation.attributeName.toLowerCase()) {
            case TranslateConst.TranslateKey:
              if (!(<HTMLElement>target).getAttribute(TranslateConst.TranslateKey)) {
                this.nodeMap.delete(target);
              }
              scans.add(target);
              break;
            case TranslateConst.IgnoreAttributeName:
              ignores.add(target);
              scans.add(target);
              break;
            default:
              this.scanValue(target, map);
          }
          break;
        case 'characterData':
          scans.add(target);
          break;
        case 'childList':
          removed = removed || mutation.removedNodes.length > 0;
          if ((<HTMLElement>target).getAttribute(TranslateConst.TranslateKey)) {
            scans.add(target);
          } else {
            mutation.addedNodes.forEach(node => scans.add(node));
          }
          break;
      }
    });
    this.resetIgnore(ignores);
    scans.forEach(node => {
      // 上層已在掃描範圍內就不用重複掃描
      if (node.isConnected && !this.isInside(node.parentNode, scans)) {
        this.scan(<HTMLElement>node, map);
      }
    });
    if (map.size > 0) {
      this.doTranslate(map);
    }
    if (map.size > 0 || removed) {
      this.clearRemoveNode();
    }
  }

  private isInside(node: Node, targets: Set<Node>): boolean {
    for (; node; node = node.parentNode) {
      if (targets.has(node)) { return true; }
    }
    return false;
  }

  /**
   * nottranslate 異動後，重新判斷該範圍是否忽略
   */
  private resetIgnore(targets: Set<Node>) {
    if (targets.size == 0) { return; }
    [this.ignoreMap, this.translateGroupMap].forEach((map: Map<Node, any>) => {
      map.forEach((v, k, m) => {
        if (this.isInside(k, targets)) { m.delete(k); }
      });
    });
    this.nodeMap.forEach((v, k, m) => {
      if (k.isConnected && this.isInside(k, targets)
        && this.ignore(k instanceof Text ? this.getParent(k) : <HTMLElement>k)) {
        m.delete(k);
      }
    });
  }

  /**
   * 監聽 Element 新增跟異動事件
   */
  private addEvents() {
    if (this.scanning) {
      this.mutationObserver.observe(document.documentElement, {
        attributeFilter: ['value', 'type', TranslateConst.TranslateKey, TranslateConst.IgnoreAttributeName]
        , attributes: true
        , childList: true
        , characterData: true
        , subtree: true
      });
    }
  }

  /**
   * 移除 Element 新增跟異動事件
   */
  private removeEvents() {
    this.mutationObserver.disconnect();
  }

  /**
   * input 的 value 或 type 異動
   */
  private scanValue(target: Node, map: Map<Node, TranslateNode>) {
    if (!(target instanceof HTMLInputElement) || !target.isConnected || this.ignore(target)) { return; }
    const key = target.type == 'submit' ? target.getAttribute(TranslateConst.TranslateKey) : '';
    this.addNode(new TranslateNodeSubmit(this, target, this.findGroup(target), key), map);
  }

  private scan(node: HTMLElement, map?: Map<Node, TranslateNode>) {
    // node is Text
    if (node instanceof Text) {
      this.scanText(node, map);
    } else if (node.nodeType == 1) {
      if (this.ignore(node)) { return; }
      const element = <HTMLElement>node;
      const key = element.getAttribute(TranslateConst.TranslateKey);
      if (element instanceof HTMLInputElement) {
        if (
          element.tagName == 'INPUT'
          && element.value != undefined
          && (element?.type || '').toLowerCase() == 'submit'
        ) {
          // find sumbit button
          this.addNode(new TranslateNodeSubmit(this, element, this.findGroup(element), key), map);
        } else if (element.placeholder != undefined && element.placeholder != '') {
          // find input or textarea placeholder
          this.addNode(new TranslateNodePlaceholder(this, element, this.findGroup(element), key), map);
        }
      } else {
        if (key) {
          this.addNode(new TranslateNodeText(this, element, this.findGroup(element), key), map);
        } else {
          element.childNodes.forEach((child) => {
            this.scan(<HTMLElement>child, map);
          });
        }
      }
    }
  }

  private scanText(node: Text, map?: Map<Node, TranslateNode>) {
    const parent = this.getParent(node);
    if (parent.getAttribute(TranslateConst.TranslateKey)) {
      // 由指定 key 的 Element 整個處理
      this.scan(parent, map);
      return;
    }
    if (node.data.indexOf('{') == -1 || this.ignore(parent)) { return; }
    this.addNode(new TranslateNodeText(this, parent, this.findGroup(parent), '', node), map);
  }

  private addNode(translateNode: TranslateNode, map?: Map<Node, TranslateNode>) {
    if (translateNode.match()) {
      translateNode.inherit(this.nodeMap.get(translateNode.getNode()));
      this.nodeMap.set(translateNode.getNode(), translateNode);
      if (map) {
        map.set(translateNode.getNode(), translateNode);
      }
    }
  }

  private ignore(node: HTMLElement): boolean {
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
        const element = <HTMLElement>node;
        if (TranslateConst.IgnoreTagArray[element.tagName]) {
          return true;
        }
        const value = element.getAttribute(TranslateConst.IgnoreAttributeName);
        if (value == undefined || value == 'false') {
          const ignore = this.ignore(this.getParent(element));
          if (ignore) {
            this.ignoreMap.set(element, true);
          } else {
            this.translateGroupMap.set(element, element.getAttribute(TranslateConst.TranslateGroup) || TranslateConst.DefaultGroup);
          }
          return ignore;
        } else {
          this.ignoreMap.set(element, true);
          return true;
        }
      }
    }
    return true;
  }

  private findGroup(element: HTMLElement): string {
    while (element && element != document.documentElement) {
      const group = element.getAttribute(TranslateConst.TranslateGroup);
      if (group) {
        return group;
      }
      element = this.getParent(element);
    }
    return undefined;
  }

  private getParent(element: Node): HTMLElement {
    if (element) {
      if (element.parentElement != undefined) {
        return element.parentElement;
      }
      if (element.parentNode != undefined) {
        return element.parentNode as HTMLElement;
      }
    }
    return undefined;
  }

  private doTranslate(map: Map<Node, TranslateNode>, force = false) {
    this.removeEvents();
    if (force) {
      this.db.clearCache();
    }
    const t = Date.now();
    map.forEach((v, k, m) => {
      if (v.alive()) {
        v.translate();
      } else {
        v.destroy();
        m.delete(k);
      }
    });
    console.debug('translate count:', map.size, ' time:', Date.now() - t);
    this.addEvents();
  }

  @Delay(10000, 30000)
  private clearRemoveNode() {
    this.doClearRemoveNode();
  }

  private doClearRemoveNode = () => {
    const ignoreSize = this.ignoreMap.size;
    this.ignoreMap.forEach((v, k, m) => {
      if (!k.isConnected) {
        m.delete(k);
      }
    });

    const translateSize = this.translateGroupMap.size;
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
    console.debug('translate clear ignore size '
      , ignoreSize, '>', this.ignoreMap.size
      , ' translate size '
      , translateSize, '>', this.translateGroupMap.size
    );
  }

  private clear() {
    this.nodeMap.forEach(node => {
      node.destroy();
    });
    this.nodeMap.clear();
    this.ignoreMap.clear();
    this.translateGroupMap.clear();
  }
}

import { TranslateEvent } from '../translate-go/constant';
import TranslateGO, { getTranslateGO } from '../translate-go/translate-go';

/** 等待 MutationObserver 處理完成 */
const flush = () => new Promise(resolve => setTimeout(resolve, 0));

describe('TranslateGO', () => {
  let go: TranslateGO;
  let box: HTMLElement;

  beforeEach(() => {
    // 工具列測試使用的全域 TranslateGO 會監聽同一個頁面，先停止才不會互相影響
    getTranslateGO().stop();
    box = document.createElement('div');
    document.body.appendChild(box);
    go = new TranslateGO();
    go.load('en', { A: 'a-en', B: 'b-en', Nest: '[{A}]', Loop1: '{Loop2}', Loop2: '{Loop1}', Hi: 'hi {name}' }, 'main');
    go.load('zh-TW', { A: 'a-zh', B: 'b-zh' }, 'main');
    go.translate('en');
  });

  afterEach(() => {
    go.stop();
    box.remove();
  });

  async function render(html: string): Promise<HTMLElement> {
    box.innerHTML = html;
    await flush();
    return box.firstElementChild as HTMLElement;
  }

  describe('get', () => {
    it('translates plain, nested, cyclic and argument keys', () => {
      expect(go.get('{A} and {B}')).toBe('a-en and b-en');
      expect(go.get('{Nest}')).toBe('[a-en]');
      expect(go.get('{Hi}', { name: 'Bob' })).toBe('hi Bob');
      expect(go.get('{Hi}', { name: 'Amy' })).toBe('hi Amy');
      expect(go.get('no key')).toBe('no key');
      expect(go.get('{Loop1}')).toContain('Loop');
    });

    it('uses arguments even when the key was resolved without them before', () => {
      expect(go.get('{name}')).toBe('{name}');
      expect(go.get('{name}', { name: 'Bob' })).toBe('Bob');
      expect(go.get('{A}')).toBe('a-en');
      expect(go.get('{A}', { A: 'arg' })).toBe('arg');
      expect(go.get('{A}')).toBe('a-en');
    });

    it('does not report a key as missing when another group has it', () => {
      go.load('en', { Other: 'other' }, 'second');
      expect(go.get('{Other}')).toBe('other');
      expect(go.getNotFoundKeys()['en']?.['Other']).toBeUndefined();
      go.get('{Missing}');
      expect(go.getNotFoundKeys()['en']['Missing']).toBe('Missing');
    });

    it('does not create a group by reading it', () => {
      go.get('{A}', {}, 'en', 'ghost');
      expect(Object.keys(go.getGroupSource())).toEqual(['main']);
    });

    it('forgets a removed group', () => {
      go.load('en', { G: 'g' }, 'gone');
      expect(go.get('{G}', {}, 'en', 'gone')).toBe('g');
      go.removeLanguageSource('gone');
      expect(go.get('{G}', {}, 'en', 'gone')).toBe('{G}');
      expect(go.getGroups()).toEqual(['main']);
    });
  });

  describe('language', () => {
    it('applies a mapping that was set before the source is loaded', () => {
      const other = new TranslateGO();
      let changed = 0;
      other.addEventListener(TranslateEvent.LanguageChanged, () => changed++);
      other.setLanguageMapping({ [navigator.language]: 'xx' });
      other.load('xx', { A: 'mapped' });
      expect(other.getLanguage()).toBe('xx');
      expect(other.get('{A}')).toBe('mapped');
      expect(changed).toBe(1);
      other.stop();
    });

    it('translates text whose key only exists in the new language', async () => {
      go.load('fr', { OnlyFr: 'fr' }, 'main');
      await render('<p>{OnlyFr}</p>');
      expect(box.textContent).toBe('{OnlyFr}');
      go.translate('fr');
      expect(box.textContent).toBe('fr');
    });

    it('removes a language completely', async () => {
      await render('<p>{A}</p>');
      let changed = 0;
      go.addEventListener(TranslateEvent.SourceChanged, () => changed++);
      go.removeLanguage('en');
      expect(go.getLanguages()).toEqual(['zh-TW']);
      expect(go.getLanguageSource('main')['en']).toBeUndefined();
      expect(go.getLanguage()).toBe('zh-TW');
      expect(box.textContent).toBe('a-zh');
      expect(changed).toBe(1);
      go.translate('en');
      expect(go.getLanguage()).toBe('zh-TW');
      go.load('en', { A: 'again' }, 'main');
      go.translate('en');
      expect(box.textContent).toBe('again');
    });

    it('does not lose DOM changes made right before translate()', async () => {
      box.innerHTML = '<p>{A}</p>';
      go.translate('zh-TW');
      await flush();
      expect(box.textContent).toBe('a-zh');
    });
  });

  describe('DOM', () => {
    it('translates text, submit, placeholder, translateKey and group', async () => {
      go.load('en', { A: 'group-a' }, 'g2');
      await render('<p>{A}</p><input type="submit" value="{A}"><input placeholder="{B}">'
        + '<i translateKey="{B}">x</i><p translateGroup="g2">{A}</p><p notTranslate>{A}</p>');
      expect(box.querySelector('p').textContent).toBe('a-en');
      expect(box.querySelectorAll('input')[0].value).toBe('a-en');
      expect(box.querySelectorAll('input')[1].placeholder).toBe('b-en');
      expect(box.querySelector('i').textContent).toBe('b-en');
      expect(box.querySelectorAll('p')[1].textContent).toBe('group-a');
      expect(box.querySelectorAll('p')[2].textContent).toBe('{A}');
    });

    it('keeps the whitespace around a text', async () => {
      const html = '1. {A} <b>x</b>\n {B}\u00a0<i>{A}</i> {Late} ';
      const el = await render(`<p>${html}</p>`);
      const late = ' {Late} ';
      expect(el.textContent).toBe(`1. a-en x\n b-en\u00a0a-en${late}`);

      go.translate('zh-TW');
      expect(el.textContent).toBe(`1. a-zh x\n b-zh\u00a0a-zh${late}`);

      // 目前語系沒有翻譯時顯示 key，空白仍要保留
      go.load('zh-TW', { Late: 'late-zh' }, 'main');
      expect(el.textContent).toBe('1. a-zh x\n b-zh\u00a0a-zh late-zh ');
      go.translate('en');
      expect(el.textContent).toBe(`1. a-en x\n b-en\u00a0a-en${late}`);

      // 重新掃描時不會重複加上空白
      go.start();
      (el.firstChild as Text).data = '  {B}  ';
      await flush();
      expect(el.textContent).toBe(`  b-en  x\n b-en\u00a0a-en${late}`);

      go.stop();
      expect(el.textContent).toBe('  {B}  x\n {B}\u00a0{A} {Late} ');
    });

    it('keeps the whitespace around placeholders and submit values', async () => {
      await render('<input placeholder=" {A} "><input type="submit" value=" {A} "><p translateKey="{A}"> old </p>');
      const [input, submit] = Array.from(box.querySelectorAll('input'));
      expect(input.placeholder).toBe(' a-en ');
      expect(submit.value).toBe(' a-en ');
      // 指定 key 時取代整個內容，不沿用原本的空白
      expect(box.querySelector('p').textContent).toBe('a-en');
    });

    it('translates a key loaded after the text was already seen', async () => {
      const el = await render('<p>{Late}</p>');
      expect(el.textContent).toBe('{Late}');
      go.load('en', { Late: 'late' }, 'main');
      expect(el.textContent).toBe('late');
    });

    it('keeps siblings inserted before a translated text', async () => {
      const el = await render('<p>{A}</p>');
      const span = document.createElement('span');
      span.textContent = 'keep';
      el.insertBefore(span, el.firstChild);
      await flush();
      go.translate('zh-TW');
      expect(span.isConnected).toBeTrue();
      expect(el.textContent).toBe('keepa-zh');
    });

    it('keeps framework comment anchors', async () => {
      const el = await render('<p><!--anchor-->{A}</p>');
      const anchor = el.firstChild;
      el.insertBefore(document.createElement('b'), anchor);
      await flush();
      go.translate('zh-TW');
      expect(anchor.isConnected).toBeTrue();
      expect(el.textContent).toBe('a-zh');
    });

    it('does not bring back a removed text', async () => {
      const el = await render('<p>{A}</p>');
      el.firstChild.remove();
      await flush();
      go.translate('zh-TW');
      expect(el.textContent).toBe('');
    });

    it('translates changed text data', async () => {
      const el = await render('<p>{A}</p>');
      (el.firstChild as Text).data = '{B}';
      await flush();
      expect(el.textContent).toBe('b-en');
      go.translate('zh-TW');
      expect(el.textContent).toBe('b-zh');
    });

    it('translates textarea placeholders and later placeholder changes', async () => {
      await render('<input placeholder="x"><textarea placeholder="{A}">text</textarea>');
      const input = box.querySelector('input'), textarea = box.querySelector('textarea');
      expect(textarea.placeholder).toBe('a-en');
      expect(textarea.value).toBe('text');
      input.placeholder = '{A}';
      textarea.placeholder = '{B}';
      await flush();
      expect([input.placeholder, textarea.placeholder]).toEqual(['a-en', 'b-en']);
      go.translate('zh-TW');
      expect([input.placeholder, textarea.placeholder]).toEqual(['a-zh', 'b-zh']);
      go.stop();
      expect([input.placeholder, textarea.placeholder]).toEqual(['{A}', '{B}']);
    });

    it('follows a changed translateGroup', async () => {
      go.load('en', { A: 'g2-a', Only2: 'only' }, 'g2');
      const el = await render('<div translateGroup="main"><p>{A}</p><p>{Only2}</p><input placeholder="{A}"></div>');
      expect(el.textContent).toBe('a-en{Only2}');
      el.setAttribute('translateGroup', 'g2');
      await flush();
      expect(el.textContent).toBe('g2-aonly');
      expect(el.querySelector('input').placeholder).toBe('g2-a');
      go.stop();
      expect(el.textContent).toBe('{A}{Only2}');
    });

    it('keeps plain content that replaced a translated one', async () => {
      const el = await render('<div><p>{A}</p><input placeholder="{A}"><input type="submit" value="{A}"></div>');
      const inputs = el.querySelectorAll('input');
      (el.querySelector('p').firstChild as Text).data = 'Bob';
      inputs[0].placeholder = 'Bob';
      inputs[1].setAttribute('value', 'Bob');
      inputs[1].value = 'Bob';
      await flush();
      go.translate('zh-TW');
      expect([el.textContent, inputs[0].placeholder, inputs[1].value]).toEqual(['Bob', 'Bob', 'Bob']);
    });

    it('follows a changed translateKey', async () => {
      const el = await render('<p translateKey="{A}">x</p>');
      el.setAttribute('translateKey', '{B}');
      await flush();
      expect(el.textContent).toBe('b-en');
      go.translate('zh-TW');
      expect(el.textContent).toBe('b-zh');
    });

    it('survives value and type changes on elements that are not inputs', async () => {
      const errors = [];
      const onError = window.onerror;
      window.onerror = (message) => { errors.push(message); return true; };
      await render('<progress max="9"></progress><div></div>');
      box.querySelector('progress').setAttribute('value', '3');
      box.querySelector('div').setAttribute('value', '3');
      const p = document.createElement('p');
      p.textContent = '{A}';
      box.appendChild(p);
      await flush();
      window.onerror = onError;
      expect(errors).toEqual([]);
      expect(p.textContent).toBe('a-en');
    });

    it('translates a changed submit value unless it is ignored', async () => {
      await render('<input type="submit" value="x"><div notTranslate><input type="submit" value="x"></div>');
      const inputs = box.querySelectorAll('input');
      inputs.forEach(input => input.setAttribute('value', '{A}'));
      await flush();
      expect(inputs[0].value).toBe('a-en');
      expect(inputs[1].value).toBe('{A}');
    });

    it('follows notTranslate being added and removed', async () => {
      const el = await render('<div><p>{A}</p></div>');
      el.setAttribute('notTranslate', '');
      await flush();
      go.translate('zh-TW');
      expect(el.textContent).toBe('{A}');
      el.querySelector('p').textContent = '{B}';
      await flush();
      expect(el.textContent).toBe('{B}');
      el.removeAttribute('notTranslate');
      await flush();
      expect(el.textContent).toBe('b-zh');
    });

    it('restores the original content when notTranslate is added', async () => {
      const el = await render('<div>{A} <input placeholder="{A}"><input type="submit" value="{A}"><p translateKey="{A}">old</p><i>{A}</i></div>');
      const [input, submit] = Array.from(el.querySelectorAll('input'));
      const read = () => [el.firstChild.textContent, input.placeholder, submit.value, el.querySelector('p').textContent, el.querySelector('i').textContent];
      expect(read()).toEqual(['a-en ', 'a-en', 'a-en', 'a-en', 'a-en']);

      // 已被程式改成其它內容的不還原
      el.querySelector('i').textContent = 'plain';
      el.setAttribute('notTranslate', '');
      await flush();
      expect(read()).toEqual(['{A} ', '{A}', '{A}', 'old', 'plain']);

      // 忽略期間切換語系，移除後以新的語系翻譯
      go.translate('zh-TW');
      expect(read()).toEqual(['{A} ', '{A}', '{A}', 'old', 'plain']);
      el.removeAttribute('notTranslate');
      await flush();
      expect(read()).toEqual(['a-zh ', 'a-zh', 'a-zh', 'a-zh', 'plain']);

      el.setAttribute('notTranslate', '');
      await flush();
      expect(read()).toEqual(['{A} ', '{A}', '{A}', 'old', 'plain']);
    });

    it('translates an element that was detached while being scanned', async () => {
      const el = document.createElement('div');
      box.appendChild(el);
      el.innerHTML = '<p>{A}</p>';
      el.remove();
      await flush();
      box.appendChild(el);
      await flush();
      expect(el.textContent).toBe('a-en');
    });

    it('restores the original content on stop', async () => {
      await render('<p>{A}</p><i translateKey="{B}">origin</i>');
      go.translate('zh-TW');
      go.load('en', { C: 'c' }, 'main');
      go.stop();
      expect(box.querySelector('p').textContent).toBe('{A}');
      expect(box.querySelector('i').textContent).toBe('origin');
    });

    it('releases detached nodes', async () => {
      const before = (go as any).nodeMap.size;
      await render('<p>{A}</p>');
      expect((go as any).nodeMap.size).toBe(before + 1);
      box.innerHTML = '';
      await flush();
      (go as any).doClearRemoveNode();
      expect((go as any).nodeMap.size).toBe(before);
    });

    it('scans only what was added', async () => {
      const scan = spyOn(go as any, 'scanText').and.callThrough();
      for (let i = 0; i < 200; i++) {
        const p = document.createElement('p');
        p.textContent = '{A}';
        box.appendChild(p);
      }
      await flush();
      expect(box.textContent).toBe('a-en'.repeat(200));
      expect(scan.calls.count()).toBeLessThan(1000);
    });
  });

  describe('attribute arguments', () => {
    it('follows changed, added and removed arguments', async () => {
      const el = await render('<p name="Bob">{Hi}</p>');
      expect(el.textContent).toBe('hi Bob');
      el.setAttribute('name', 'Amy');
      await flush();
      expect(el.textContent).toBe('hi Amy');
      el.removeAttribute('name');
      await flush();
      expect(el.textContent).toBe('hi {name}');
      el.setAttribute('name', 'Eve');
      await flush();
      expect(el.textContent).toBe('hi Eve');
      go.stop();
      expect(el.textContent).toBe('{Hi}');
    });

    it('translates a bare argument that is set after the text was seen', async () => {
      const el = await render('<p>arg1 = {arg1}</p>');
      expect(el.textContent).toBe('arg1 = {arg1}');
      el.setAttribute('arg1', 'true');
      await flush();
      expect(el.textContent).toBe('arg1 = true');
    });

    it('follows arguments of translateKey, placeholder and submit', async () => {
      await render('<i translateKey="{Hi}" name="Bob"></i><input placeholder="{Hi}" name="Bob">'
        + '<textarea placeholder="{Hi}" name="Bob"></textarea><input type="submit" value="{Hi}" name="Bob">');
      const [key, input, textarea, submit] = Array.from(box.children) as HTMLInputElement[];
      const texts = () => [key.textContent, input.placeholder, textarea.placeholder, submit.value];
      expect(texts()).toEqual(Array(4).fill('hi Bob'));
      Array.from(box.children).forEach(el => el.setAttribute('name', 'Amy'));
      await flush();
      expect(texts()).toEqual(Array(4).fill('hi Amy'));
    });

    it('follows an argument that only the new language uses', async () => {
      go.load('zh-TW', { Hi: '{title} 您好' }, 'main');
      const el = await render('<p name="Bob" title="T1">{Hi}</p>');
      go.translate('zh-TW');
      expect(el.textContent).toBe('T1 您好');
      el.setAttribute('title', 'T2');
      await flush();
      expect(el.textContent).toBe('T2 您好');
    });

    it('only updates the element itself and respects notTranslate', async () => {
      await render('<p name="Bob">{Hi}<b>{Hi}</b></p><p notTranslate name="Bob">{Hi}</p>');
      Array.from(box.children).forEach(el => el.setAttribute('name', 'Amy'));
      await flush();
      expect(box.children[0].textContent).toBe('hi Amyhi {name}');
      expect(box.children[1].textContent).toBe('{Hi}');
    });

    it('keeps plain content that replaced a translated one', async () => {
      const el = await render('<p name="Bob">{Hi}</p>');
      el.firstChild.nodeValue = 'plain';
      el.setAttribute('name', 'Amy');
      await flush();
      expect(el.textContent).toBe('plain');
    });

    it('supports camelCase arguments', async () => {
      go.load('en', { Order: '{userName} has {orderCount}' }, 'main');
      const el = await render('<p userName="Bob" orderCount="1">{Order}</p>');
      expect(el.textContent).toBe('Bob has 1');
      el.setAttribute('orderCount', '2');
      await flush();
      expect(el.textContent).toBe('Bob has 2');
      const other = document.createElement('p');
      other.textContent = '{Order}';
      box.appendChild(other);
      await flush();
      expect(other.textContent).toBe('{userName} has {orderCount}');
    });

    it('does not let attributes replace keys that differ in case', async () => {
      go.load('en', { Name: 'name-en', userName: 'user-en' }, 'main');
      await render('<p name="Bob">{Name}</p><p username="Bob">{userName}</p><p type="t">{Type}</p>');
      expect(Array.from(box.children).map(el => el.textContent)).toEqual(['name-en', 'user-en', '{Type}']);
      expect(go.getNotFoundKeys()['en']['Type']).toBe('Type');
      expect(go.get('{fullName}', { fullname: 'Bob' })).toBe('{fullName}');
    });
  });

  describe('fallback language', () => {
    beforeEach(() => {
      go.load('en', { OnlyEn: 'only-en', Mix: 'mix {A}', Empty: 'empty-en' }, 'main');
      go.load('zh-TW', { Empty: '' }, 'main');
      go.translate('zh-TW');
    });

    it('is off by default', () => {
      expect(go.get('{OnlyEn}')).toBe('{OnlyEn}');
      expect(go.get('{Empty}')).toBe('{Empty}');
    });

    it('is used for missing and empty keys only', () => {
      go.setFallbackLanguage('en');
      expect(go.get('{OnlyEn}')).toBe('only-en');
      expect(go.get('{Empty}')).toBe('empty-en');
      expect(go.get('{A} {OnlyEn}')).toBe('a-zh only-en');
      expect(go.get('{Mix}')).toBe('mix a-zh');
      expect(go.get('{Hi}', { name: 'Bob' })).toBe('hi Bob');
      expect(go.get('{Nowhere}')).toBe('{Nowhere}');
      expect(go.get('{OnlyEn}', {}, 'zh-TW', 'main')).toBe('only-en');
    });

    it('still reports the key as missing in the current language', () => {
      go.setFallbackLanguage('en');
      go.get('{OnlyEn}');
      go.get('{A}');
      expect(go.getNotFoundKeys()['zh-TW']['OnlyEn']).toBe('OnlyEn');
      expect(go.getNotFoundKeys()['zh-TW']['A']).toBeUndefined();
      go.load('zh-TW', { OnlyEn: 'zh' }, 'main');
      expect(go.get('{OnlyEn}')).toBe('zh');
      expect(go.getNotFoundKeys()['zh-TW']['OnlyEn']).toBeUndefined();
    });

    it('prefers the current language of another group', () => {
      go.load('zh-TW', { OnlyEn: 'second-zh' }, 'second');
      go.setFallbackLanguage('en');
      expect(go.get('{OnlyEn}')).toBe('second-zh');
      expect(go.getNotFoundKeys()['zh-TW']?.['OnlyEn']).toBeUndefined();
    });

    it('updates the page when it is set, loaded later and turned off', async () => {
      const el = await render('<p name="Bob">{OnlyFr} {Hi}</p>');
      expect(el.textContent).toBe('{OnlyFr} {Hi}');
      let changed = 0;
      go.addEventListener(TranslateEvent.SourceChanged, () => changed++);
      go.setFallbackLanguage('fr');
      go.setFallbackLanguage('fr');
      expect(changed).toBe(1);
      go.load('fr', { OnlyFr: 'fr', Hi: 'salut {name}' }, 'main');
      expect(el.textContent).toBe('fr salut Bob');
      go.setFallbackLanguage('en');
      expect(el.textContent).toBe('{OnlyFr} hi Bob');
      go.setFallbackLanguage(undefined);
      expect(el.textContent).toBe('{OnlyFr} {Hi}');
    });

    it('accepts a mapped language and survives clearSource', () => {
      go.setLanguageMapping({ 'en-US': 'en' });
      go.setFallbackLanguage('en-US');
      expect(go.get('{OnlyEn}')).toBe('only-en');
      go.clearSource();
      go.load('en', { New: 'new-en' }, 'main');
      expect(go.get('{New}')).toBe('new-en');
    });
  });

  describe('html lang', () => {
    const html = document.documentElement;
    let origin: string;

    beforeEach(() => {
      go.stop();
      origin = html.getAttribute('lang');
      html.lang = 'ja';
    });

    afterEach(() => {
      go.stop();
      if (origin == null) {
        html.removeAttribute('lang');
      } else {
        html.setAttribute('lang', origin);
      }
    });

    it('follows the language and is restored on stop', () => {
      go.translate('zh-TW');
      expect(html.lang).toBe('ja');
      go.start();
      expect(html.lang).toBe('zh-TW');
      let seen: string;
      go.addEventListener(TranslateEvent.LanguageChanged, () => seen = html.lang);
      go.translate('en');
      expect(seen).toBe('en');
      go.stop();
      expect(html.lang).toBe('ja');
      html.removeAttribute('lang');
      go.start();
      go.stop();
      expect(html.hasAttribute('lang')).toBe(false);
    });

    it('is not touched when the shown language is unknown, and uses the fallback', () => {
      const other = new TranslateGO();
      other.load('xx', { A: 'a' });
      expect(other.getLanguage()).toBe(navigator.language);
      expect(html.lang).toBe('ja');
      other.setFallbackLanguage('xx');
      expect(html.lang).toBe('xx');
      other.setFallbackLanguage(undefined);
      expect(html.lang).toBe('ja');
      other.stop();
    });

    it('does not overwrite a value set by the page on stop', () => {
      go.start();
      html.lang = 'ko';
      go.stop();
      expect(html.lang).toBe('ko');
    });
  });
});

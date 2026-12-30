# TranslateGO
## 純前端多語系輔助工具
### [NPM](https://www.npmjs.com/package/translate-go)

### [DEMO](https://babyblue94520.github.io/translate-go/dist/)

### [Toolbar DEMO](https://babyblue94520.github.io/translate-go/dist/lib/demo.html)

## 前言

&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;本身是Java後端開發工程師，碰過一些多語系的架構設計，老實說真的很麻煩，很多前後端程式都必須依賴原開發專案多語架構下去開發，就連原本沒有多語系的專案要導入多語系，也需要大改，於是開發這個純前端的多語套件，只要 __translate-go.js__ 加上自行翻譯的語言包，就可以讓專案有多語的功能！

## 目的

利用TranslateGO快速搜尋需要被翻譯的文字，再利用[TranslateGO ToolBar](https://babyblue94520.github.io/translate-go/dist/)快速製作多語系JS檔、TS檔。  

## 翻譯範圍

1. Text
2. Input、Textarea placeholder
3. Input submit

## 一. 安裝

### JavaScript

從 npm 套件的 `dist/lib/` 取得檔案，放進專案目錄。

__一般使用__

```html
<script src="js/translate-go.min.js"></script>
<script>
  var translateGO = TranslateModule.getTranslateGO();
  // 載入翻譯資料，載入後會自動開始監聽並翻譯畫面
  translateGO.load('en', { Test: 'Test' });
  translateGO.load('zh-TW', { Test: '測試' });
  // 切換語系，只能切換到已載入的語系
  translateGO.translate('zh-TW');
</script>
```

__開發模式__

`translate-toolbar.js` 已包含 TranslateGO，並提供全域的 `getTranslateGO()`。放在 `</body>` 之前：

```html
<link rel="stylesheet" href="css/translate-toolbar.css">
<script src="js/translate-toolbar.js"></script>
<script>
  var translateGO = getTranslateGO();
  translateGO.load('zh-TW', { Test: '測試' });
  translateGO.translate('zh-TW');
  // 產生 translate-toolbar element
  document.body.appendChild(document.createElement('translate-toolbar'));
</script>
```

### Angular TypeScript

安裝

```
npm install translate-go@latest
```

__一般使用__

在啟動時執行的 *.ts，例如 main.ts：

```TypeScript
import { getTranslateGO } from 'translate-go';

const translateGO = getTranslateGO();
translateGO.load('zh-TW', { Test: '測試' });
translateGO.translate('zh-TW');
```

__開發模式__

在 __angular.json__ 加入工具列，正式環境要清空：

```json
{
  "architect": {
    "build": {
      "options": {
        "styles": ["node_modules/translate-go/dist/lib/translate-toolbar.css"],
        "scripts": ["node_modules/translate-go/dist/lib/translate-toolbar.js"]
      },
      "configurations": {
        "production": {
          "styles": [],
          "scripts": []
        }
      }
    }
  }
}
```

專案原本的 `styles`、`scripts` 要保留在兩邊的設定中。接著產生工具列：

```TypeScript
document.body.appendChild(document.createElement('translate-toolbar'));
```

### 預設語系

預設使用瀏覽器的語系 (`navigator.language`)。載入翻譯資料後，用 `translate()` 指定語系。

瀏覽器的語系與翻譯資料的語系代碼不同時，可以設定對應：

```TypeScript
translateGO.setLanguageMapping({ 'zh': 'zh-TW', 'en-US': 'en' });
```

### 備援語系

目前語系沒有翻譯的 key，預設會顯示原本的 key。設定備援語系後，改為顯示備援語系的翻譯：

```TypeScript
translateGO.load('en', { Test: 'Test', Hello: 'Hello' });
translateGO.load('zh-TW', { Test: '測試' });
translateGO.setFallbackLanguage('en');
translateGO.translate('zh-TW');

translateGO.get('{Test} {Hello}'); // '測試 Hello'
```

備援語系的翻譯資料也要載入，可以在設定之後才載入。改用備援語系的 key 仍會列在 `getNotFoundKeys()`。

### html lang

開始監聽後，`<html lang>` 會跟著目前語系更新，`stop()` 時還原。目前語系沒有載入而使用備援語系時，會設為備援語系。

### 伺服器端渲染 (SSR)

伺服器端可以匯入並使用 `load`、`loadAll`、`get`，但不會掃描與翻譯畫面，HTML 中的 `{Test}` 由瀏覽器載入翻譯資料後處理。

同一個程序的所有請求共用同一個 TranslateGO，取得翻譯時要指定語系，不要用 `translate()` 切換：

```TypeScript
translateGO.get('{Test}', {}, 'zh-TW');
```

套件須由打包工具 (例如 Angular CLI) 一起打包，Node.js 無法直接匯入。

## 二. 翻譯工具列  

在開發模式下，左下角會出現工具列，利用該工具編輯翻譯檔

1. __開始 / 停止__：
	* 開始：監聽畫面的新增、修改與移除並翻譯。
	* 停止：停止監聽，還原成未翻譯的原文。

2. __編輯__：
	* 開啟編輯翻譯資料的視窗。有未儲存的變更時，按鈕上會顯示圓點。
	* 視窗第一次會自動開啟，關閉後重新整理就不再自動開啟。

3. __語系__：
	* 列出已載入的語系，選擇後切換畫面。

4. __收合 / 展開__：
	* 收合後只留一個按鈕。

工具列的介面在中文語系顯示中文，其他語系顯示英文。介面文字不會加入翻譯資料，因此語系選單只列出專案自己載入的語系。

### 編輯翻譯資料

* 點選儲存格直接編輯。Enter 移到下一列，Tab 移到下一格，Shift+Enter 換行，Esc 取消。
* 黃底是還沒翻譯的內容，左側有色條的是未儲存的變更。__只看缺漏__ 可篩選出缺少翻譯的 key。
* __批次編輯__：複製整欄到別處翻譯，再貼回來。分隔線要保留，段數與列數不符時不會套用。
* key 空白或重複時不能儲存。
* 儲存前的變更在關閉視窗後仍會保留，重新整理頁面才會遺失。
* __匯入__：可拖曳多個 JSON 檔，檔名為 `群組.語系.json` 時自動帶入群組與語系。
* __下載__：產生 key 的 TS 檔與各語系的 JSON 檔，可複製、個別下載或全部下載。

預設儲存到頁面上的 TranslateGO。要存到後端時，設定工具列的 `onSave`，會收到新增、修改與刪除的內容，存檔後再由專案載入新的翻譯資料：

```JavaScript
var toolbar = document.createElement('translate-toolbar');
toolbar.onSave = function (changes) {
  // changes.adds、changes.modifies、changes.removes
};
document.body.appendChild(toolbar);
```

## 三. 加載翻譯檔案

加載已產生的翻譯資料，反覆搜尋是否有遺漏的。

```TypeScript
import { getTranslateGO } from 'translate-go';

const translateGO = getTranslateGO();
// 一次載入多個語系
translateGO.loadAll({
  'en': { Test: 'Test', Hello: 'Hello {name}' },
  'zh-TW': { Test: '測試', Hello: '{name} 您好' }
});
translateGO.translate('zh-TW');

// 在程式中取得翻譯
translateGO.get('{Test}'); // '測試'
translateGO.get('{Hello}', { name: 'Clare' }); // 'Clare 您好'

// 找不到翻譯的 key
translateGO.getNotFoundKeys();
```

## 四. 開始使用:

1. HTML

	```html
	<div>{Test}</div>
	<!--or -->
	<div translateKey="{Test}"></div>
	```

2. input、textarea placeholder

	```html
	<input placeholder="{Test}">
	<textarea placeholder="{Test}"></textarea>
	```

3. input submit 

	```html
	<input type="submit" value="{Test}">
	```

4. 不需要翻譯的區塊

	```html
	<div notTranslate>
		<div>
	  <!--... -->
		</div>
	</div>
	```

5. Arguments

	```html
  <!--arg1 = true-->
  <div arg1="true">arg1 = {arg1}</div>
	```

	屬性變更後會重新翻譯。HTML 的屬性名稱不分大小寫，參數可以用駝峰命名，但要以小寫開頭：

	```html
	<!-- Order: '{userName} 您好' -->
	<div userName="Clare">{Order}</div>
	```



## TranslateGO 功能：

[TranslateGO](src/translate-go/translate-go.ts)

1. __translate__

	直接翻譯語言包裡有的文字。
    
    ```JavaScript
    translateGO.translate('zh-TW');
    ```

2. __start__

	監聽所有DOM增加、減少和改變的事件，動態翻譯文字。  
    
    ```JavaScript
    translateGO.start();
    ```

3. __stop__

	停止監聽DOM insert、modify和remove事件。  
	
    ```JavaScript
    translateGO.stop();
    ```
		
4. __load__

	重新載入翻譯資料，如果沒有傳入翻譯資料，則自動載入當前 window.__translateGO_開頭的翻譯資料

    ```JavaScript
    translateGO.load("zh-TW",{"key":"text"});
    ```

5. __get__

	  取得當前語系的文字。  

    ```JavaScript
    translateGO.get('{Test}');//return '測試';
    ```

6. __getLanguage__

	  取得當前語系。  
 	
    ```JavaScript
    translateGO.getLanguage();//return 'zh-TW';
    ```

7. __addEventListener__

    監聽事件 [TranslateEvent](src/translate-go/translate.interface.ts)

  * __sourceLoaded__:

    在 __translateGO.load__ 時觸發。

  * __languageChanged__:
  
    在 __translateGO.translate__ 時，而且語系有改變，才觸發。

8. __setLanguageMapping__

    增加對應表，讓 __zh__ 也能使用 __zh-TW__ 的翻譯資源。

    ```JavaScript
    translateGO.setLanguageMapping({
      "zh":"zh-TW"
    });
    ```

9. __removeLanguage__

    移除語系與其所有翻譯資料，移除的是目前語系時，改用剩餘的第一個語系。

    ```JavaScript
    translateGO.removeLanguage('zh-TW');
    ```

10. __setFallbackLanguage__

    設定備援語系，不傳入則停用。

    ```JavaScript
    translateGO.setFallbackLanguage('en');
    ```

11. 不翻譯的區塊

	```html
	<div notTranslate>{Test}</div>
	```

	翻譯後才加上 `notTranslate` 會還原成原本的內容，移除後重新翻譯。

## 五. 開發

需要 Node.js 22.22.3、24.15 或 26 以上版本。

| 指令 | 用途 |
|---|---|
| `npm start` | 啟動示範頁 http://localhost:4300 |
| `npm test` | 執行測試 |
| `npm run lint` | 檢查程式碼，只列出問題，不修改檔案 |
| `npm run lib` | 產生 `dist/lib/translate-go.min.js` |
| `npm run package` | 產生所有發佈檔案 |

發佈新版：修改 `package.json` 的版本，執行 `npm run package`，提交並推送到 master，再執行 `npm publish`。推送後 GitHub Actions 會以版本號建立 tag，並用上一版之後的提交訊息產生 release note。

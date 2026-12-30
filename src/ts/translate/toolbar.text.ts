import { computed, signal } from '@angular/core';
import { TranslateEvent } from 'translate-go/constant';
import { getTranslateGO } from 'translate-go/translate-go';

const en = {
  Title: 'Translations',
  Close: 'Close',
  Cancel: 'Cancel',
  Confirm: 'Confirm',
  Import: 'Import',
  Download: 'Download',
  Copy: 'Copy',
  Copied: 'Copied',

  Toolbar: 'Translation toolbar',
  Start: 'Start translating the page',
  Stop: 'Stop and restore the original text',
  Edit: 'Edit',
  EditTitle: 'Edit translations',
  Unsaved: 'Unsaved changes',
  Collapse: 'Collapse toolbar',
  Expand: 'Expand toolbar',
  SwitchLanguage: 'Switch language',
  NotLoaded: (language: string) => `${language} (not loaded)`,

  Languages: 'Languages',
  Language: 'Language',
  AddLanguage: 'Add language',
  Group: 'Group',
  AddGroup: 'Add group',
  RenameGroup: 'Rename group',
  RenameLocked: 'Save or reset the changes before renaming',
  RemoveGroup: 'Delete group',
  Exists: 'Already exists',
  NoGroup: 'No translations yet',
  NoGroupHint: 'Add a group, or import existing JSON files.',
  RemoveLanguage: (language: string) => `Delete language ${language}`,
  SureRemoveLanguage: (language: string) => `Delete language "${language}" and its translations in every group?`,
  SureRemoveGroup: (group: string) => `Delete group "${group}" and all its translations?`,
  SureOverwrite: (group: string) => `Group "${group}" has unsaved changes. Importing will discard them. Continue?`,

  Search: 'Search keys or translations',
  OnlyMissing: 'Missing only',
  Batch: 'Batch edit',
  BatchHint: 'Copy a column to translate it elsewhere, then paste it back. Keep the divider lines: each part maps to one row shown below.',
  BatchMismatch: (parts: number, rows: number) => `Not applied: ${parts} parts for ${rows} rows`,
  Save: 'Save',
  Reset: 'Reset',
  AddRow: 'Add key',
  RemoveRow: (key: string) => `Delete ${key}`,
  RowRemoved: (key: string) => `Deleted "${key}"`,
  Undo: 'Undo',
  Sort: (name: string) => `Sort by ${name}`,
  CopyColumn: (name: string) => `Copy column ${name}`,
  Missing: 'Missing',
  MissingCount: (count: number) => `${count} missing`,
  Count: (shown: number, total: number) => shown == total ? `${total} rows` : `${shown} of ${total} rows`,
  InvalidKey: 'Keys must be filled in and unique before saving',
  Saved: 'Saved',
  Submitted: 'Changes submitted',
  EditHint: 'Enter: next row · Tab: next cell · Shift+Enter: new line · Esc: cancel',
  NoRow: 'This group has no keys yet',
  NoMatch: 'No matching rows',

  ImportTitle: 'Import translations',
  SelectFiles: 'Select files',
  DropHint: 'or drop JSON files here. A name like group.language.json fills in the fields.',
  InvalidJson: 'Not a valid JSON file',
  InvalidFormat: 'Only a flat { "key": "text" } object is supported',
  KeyCount: (count: number) => `${count} keys`,

  DownloadTitle: (group: string) => `Download ${group}`,
  ClassName: 'Key class name',
  CommentLanguage: 'Comment language',
  DownloadAll: (count: number) => `Download all ${count} files`,
  DownloadFile: 'Download this file',
};

type ToolbarText = typeof en;

const zhTW: ToolbarText = {
  Title: '翻譯資料',
  Close: '關閉',
  Cancel: '取消',
  Confirm: '確定',
  Import: '匯入',
  Download: '下載',
  Copy: '複製',
  Copied: '已複製',

  Toolbar: '翻譯工具列',
  Start: '開始翻譯畫面',
  Stop: '停止並還原成原文',
  Edit: '編輯',
  EditTitle: '編輯翻譯資料',
  Unsaved: '有未儲存的變更',
  Collapse: '收合工具列',
  Expand: '展開工具列',
  SwitchLanguage: '切換語系',
  NotLoaded: language => `${language}（未載入）`,

  Languages: '語系',
  Language: '語系',
  AddLanguage: '新增語系',
  Group: '群組',
  AddGroup: '新增群組',
  RenameGroup: '重新命名群組',
  RenameLocked: '請先儲存或還原變更，再重新命名',
  RemoveGroup: '刪除群組',
  Exists: '已經存在',
  NoGroup: '還沒有翻譯資料',
  NoGroupHint: '新增群組，或匯入現有的 JSON 檔。',
  RemoveLanguage: language => `刪除語系 ${language}`,
  SureRemoveLanguage: language => `確定要刪除語系「${language}」與所有群組中的翻譯嗎？`,
  SureRemoveGroup: group => `確定要刪除群組「${group}」與其中的翻譯嗎？`,
  SureOverwrite: group => `群組「${group}」有未儲存的變更，匯入後會遺失。確定要繼續嗎？`,

  Search: '搜尋 key 或翻譯',
  OnlyMissing: '只看缺漏',
  Batch: '批次編輯',
  BatchHint: '複製整欄到別處翻譯，再貼回來。請保留分隔線，每一段對應下方顯示的一列。',
  BatchMismatch: (parts, rows) => `未套用：內容有 ${parts} 段，資料有 ${rows} 列`,
  Save: '儲存',
  Reset: '還原',
  AddRow: '新增 key',
  RemoveRow: key => `刪除 ${key}`,
  RowRemoved: key => `已刪除「${key}」`,
  Undo: '復原',
  Sort: name => `依 ${name} 排序`,
  CopyColumn: name => `複製 ${name} 整欄`,
  Missing: '未翻譯',
  MissingCount: count => `缺 ${count}`,
  Count: (shown, total) => shown == total ? `共 ${total} 筆` : `顯示 ${shown} / ${total} 筆`,
  InvalidKey: 'key 空白或重複，修正後才能儲存',
  Saved: '已儲存',
  Submitted: '已送出變更',
  EditHint: 'Enter 下一列 · Tab 下一格 · Shift+Enter 換行 · Esc 取消',
  NoRow: '這個群組還沒有 key',
  NoMatch: '沒有符合的資料',

  ImportTitle: '匯入翻譯資料',
  SelectFiles: '選擇檔案',
  DropHint: '或將 JSON 檔拖曳到這裡。檔名為「群組.語系.json」時會自動帶入。',
  InvalidJson: '不是有效的 JSON 檔',
  InvalidFormat: '只支援單層的 { "key": "文字" } 格式',
  KeyCount: count => `${count} 個 key`,

  DownloadTitle: group => `下載 ${group}`,
  ClassName: 'Key 類別名稱',
  CommentLanguage: '註解語系',
  DownloadAll: count => `下載全部 ${count} 個檔案`,
  DownloadFile: '下載此檔案',
};

const language = signal(getTranslateGO().getLanguage());
getTranslateGO().addEventListener(TranslateEvent.LanguageChanged, () => {
  language.set(getTranslateGO().getLanguage());
});

/**
 * 工具列自己的文字，跟著目前語系切換。
 * 不載入 TranslateGO，才不會混進使用端的翻譯資料，停止翻譯時也能正常顯示
 */
export const toolbarText = computed<ToolbarText>(() => /^zh/i.test(language()) ? zhTW : en);

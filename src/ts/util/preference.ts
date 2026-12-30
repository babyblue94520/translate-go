const PREFIX = 'translate-toolbar.';

/**
 * 記住工具列的操作狀態，無法使用 localStorage 時改用預設值
 */
export const Preference = {
  get(name: string, defaultValue: boolean): boolean {
    try {
      const value = localStorage.getItem(PREFIX + name);
      return value == null ? defaultValue : value == 'true';
    } catch {
      return defaultValue;
    }
  },
  set(name: string, value: boolean): void {
    try {
      localStorage.setItem(PREFIX + name, String(value));
    } catch {
      // 只影響下次開啟的狀態
    }
  }
};

// ACU Visualizer 测试版外部环境桥接模块
// 来源：public/acu_visualizer/acu_visualizer-test.js 中 getCore()、getIsolationKey() 的环境访问逻辑。
// 迁移原则：只封装访问方式，不改变原插件运行逻辑，不夹带优化。

export function getCore() {
  const w = window.parent || window;
  return {
    $: window.jQuery || w.jQuery,
    getDB: () => w.AutoCardUpdaterAPI || window.AutoCardUpdaterAPI,
  };
}

export function getParentWindow() {
  return window.parent || window;
}

export function getSillyTavern() {
  try {
    let ST = window.SillyTavern || (window.parent ? window.parent.SillyTavern : null);
    if (!ST && window.top && window.top.SillyTavern) ST = window.top.SillyTavern;
    return ST || null;
  } catch (e) {
    return window.SillyTavern || null;
  }
}

export function getCurrentChatId() {
  let chatId = '';
  try {
    const ST = getSillyTavern();
    if (ST) {
      if (typeof ST.getCurrentChatId === 'function') {
        chatId = ST.getCurrentChatId() || '';
      } else if (ST.chatId) {
        chatId = ST.chatId || '';
      }
    }
  } catch (e) {
    console.warn('[ACU] 获取聊天ID失败:', e);
  }
  return chatId;
}

export function getIsolationKey() {
  const chatId = getCurrentChatId();
  return chatId ? `chat_${chatId}` : '';
}

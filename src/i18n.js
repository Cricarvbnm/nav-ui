export const LANG_KEY = 'nav-lang';

export const MESSAGES = {
  en: {
    defaultTitle: 'Service Topology',
    quickLinksLabel: 'Quick links',
    searchPlaceholder: 'Search node / port (/)',
    searchLabel: 'Search nodes',
    layerFiltersLabel: 'Edge layer filters',
    themeTitle: 'Toggle dark / light theme',
    themeLabel: 'Toggle theme',
    langToggle: '中文',
    langTitle: 'Switch language',
    langLabel: 'Switch language',
    loading: 'Loading topology and computing ELK layout…',
    loadFailed: (err) => `Failed to load topology: ${err}`,
    layoutFailed: (err) => `ELK layout failed: ${err}`,
    showLabels: 'Labels',
    showLabelsTitle: 'Always show edge labels',
    relayout: 'Reset',
    relayoutTitle: 'Recompute orthogonal ELK layout',
    relayoutToast: 'Recomputed orthogonal ELK layout',
    copied: (text) => `Copied: ${text}`,
    clickToCopy: (target) => `Click to copy ${target}`,
    openWebUi: 'Open WebUI',
    openWebUiArrow: 'Open WebUI ↗',
    openInternalTool: 'Open tool page',
    openInternalToolArrow: 'Open tool page ↗',
    drawerLabel: 'Details panel',
    closeTitle: 'Close (Esc)',
    closeLabel: 'Close details',
    zoneDefaultTag: 'Host',
    zoneNetworks: 'Networks & Addresses',
    zoneDomain: (host) => `Host: ${host}`,
    zoneIp: (ip) => `IP: ${ip}`,
    zoneServices: (count) => `Services (${count})`,
    noSummary: 'No description',
    deployment: 'Deployment',
    host: 'Host',
    portOrPath: 'Port / Path',
    runtime: 'Runtime',
    endpoints: 'Endpoints (click to copy)',
    outbound: 'Outbound dependencies',
    inbound: 'Inbound dependencies',
    none: 'None',
  },
  zh: {
    defaultTitle: '服务拓扑',
    quickLinksLabel: '快捷入口',
    searchPlaceholder: '搜索节点 / 端口 (/)',
    searchLabel: '搜索节点',
    layerFiltersLabel: '连线图层过滤',
    themeTitle: '切换暗色 / 浅色主题',
    themeLabel: '切换主题',
    langToggle: 'EN',
    langTitle: '切换语言',
    langLabel: '切换语言',
    loading: '正在加载拓扑数据并计算 ELK 布局…',
    loadFailed: (err) => `加载失败：${err}`,
    layoutFailed: (err) => `ELK 布局失败：${err}`,
    showLabels: '标签',
    showLabelsTitle: '常显连线标签',
    relayout: '重排',
    relayoutTitle: '按 ELK 重新计算正交避障布线',
    relayoutToast: '已按 ELK 重新正交布线',
    copied: (text) => `已复制: ${text}`,
    clickToCopy: (target) => `点击复制 ${target}`,
    openWebUi: '打开 WebUI',
    openWebUiArrow: '打开 WebUI ↗',
    openInternalTool: '打开工具页',
    openInternalToolArrow: '打开工具页 ↗',
    drawerLabel: '详情面板',
    closeTitle: '关闭 (Esc)',
    closeLabel: '关闭详情',
    zoneDefaultTag: '设备',
    zoneNetworks: '所属网络与地址',
    zoneDomain: (host) => `域名：${host}`,
    zoneIp: (ip) => `IP：${ip}`,
    zoneServices: (count) => `包含服务（${count}）`,
    noSummary: '暂无备注',
    deployment: '部署信息',
    host: '所属设备',
    portOrPath: '端口/路径',
    runtime: '运行方式',
    endpoints: '地址与端口（点击复制）',
    outbound: '出向依赖（它依赖谁）',
    inbound: '入向依赖（谁依赖它）',
    none: '无',
  },
};

export function normalizeLang(value) {
  if (typeof value !== 'string') return null;
  const lower = value.trim().toLowerCase();
  if (lower.startsWith('zh')) return 'zh';
  if (lower.startsWith('en')) return 'en';
  return null;
}

export function getSavedLang() {
  try {
    return normalizeLang(localStorage.getItem(LANG_KEY));
  } catch {
    return null;
  }
}

export function detectInitialLang(metaLang = null) {
  const saved = getSavedLang();
  if (saved) return saved;
  const configured = normalizeLang(metaLang);
  if (configured) return configured;
  if (typeof navigator !== 'undefined') {
    return normalizeLang(navigator.language) || 'en';
  }
  return 'en';
}

export function createTranslator(lang) {
  const dict = MESSAGES[lang] || MESSAGES.en;
  return (key, ...args) => {
    const val = dict[key] ?? MESSAGES.en[key] ?? key;
    return typeof val === 'function' ? val(...args) : val;
  };
}

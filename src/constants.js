export const THEME_KEY = 'nav-theme';

export const SERVICE_NODE_W = 248;
export const SERVICE_NODE_H = 92;

export const ZONE_PAD_X = 24;
export const ZONE_PAD_BOTTOM = 24;

export function computeZoneTopPadding(zone) {
  const netCount = zone.networks?.length || 0;
  const hasGateway = Boolean(zone.gateway);
  return 56 + netCount * 24 + (hasGateway ? 58 : 0) + 16;
}

export const EXPOSURE_META = {
  public: { label: '公网', cls: 'exp-public' },
  tailscale: { label: 'Tailscale', cls: 'exp-tailscale' },
  lan: { label: 'LAN', cls: 'exp-lan' },
  local: { label: '本地', cls: 'exp-local' },
  storage: { label: '存储', cls: 'exp-storage' },
};

export function getExposureMeta(exposure) {
  return EXPOSURE_META[exposure] || { label: exposure || '未知', cls: 'exp-local' };
}

export function isLightTheme() {
  const forced = document.documentElement.dataset.theme;
  if (forced === 'light') return true;
  if (forced === 'dark') return false;
  return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches);
}

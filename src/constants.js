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

export const BADGE_TONES = new Set(['orange', 'green', 'blue', 'sky', 'purple', 'neutral']);

export function resolveBadge(badgeKey, badgeDefs = null) {
  if (!badgeKey) return null;
  const key = String(badgeKey);
  const def = badgeDefs?.[key];

  if (typeof def === 'string' && def.trim()) {
    return { label: def.trim(), cls: 'tone-neutral' };
  }
  if (def && typeof def === 'object') {
    const label = typeof def.label === 'string' && def.label.trim() ? def.label.trim() : key;
    const tone = BADGE_TONES.has(def.tone) ? def.tone : 'neutral';
    return { label, cls: `tone-${tone}` };
  }
  return { label: key, cls: 'tone-neutral' };
}

export function resolveToneClass(toneOrBadgeKey, badgeDefs = null) {
  if (BADGE_TONES.has(toneOrBadgeKey)) {
    return `tone-${toneOrBadgeKey}`;
  }
  const def = toneOrBadgeKey && badgeDefs ? badgeDefs[toneOrBadgeKey] : null;
  if (def && typeof def === 'object' && BADGE_TONES.has(def.tone)) {
    return `tone-${def.tone}`;
  }
  return 'tone-neutral';
}

export function isLightTheme() {
  const forced = document.documentElement.dataset.theme;
  if (forced === 'light') return true;
  if (forced === 'dark') return false;
  return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches);
}

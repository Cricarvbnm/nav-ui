import { parse as parseYaml } from 'yaml';

export const RUNTIME_TOPOLOGY_URL = './topology.yaml';
export const EXAMPLE_TOPOLOGY_EN_URL = './topology.example.yaml';
export const EXAMPLE_TOPOLOGY_ZH_URL = './topology.example.zh-CN.yaml';

export function getExampleUrl(lang) {
  return lang === 'zh' ? EXAMPLE_TOPOLOGY_ZH_URL : EXAMPLE_TOPOLOGY_EN_URL;
}

/**
 * Parse and validate a topology YAML document.
 * Rejects empty responses and HTML fallback pages (e.g. SPA catch-all 200 responses).
 */
export function parseTopologyYaml(text) {
  if (typeof text !== 'string') {
    throw new Error('Topology payload must be text');
  }
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('Topology YAML is empty');
  }
  const lowerHead = trimmed.slice(0, 64).toLowerCase();
  if (lowerHead.startsWith('<!doctype') || lowerHead.startsWith('<html')) {
    throw new Error('Received HTML instead of topology YAML');
  }
  const data = parseYaml(trimmed);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Topology YAML must be a mapping object');
  }
  if (!Array.isArray(data.zones)) {
    throw new Error('Topology YAML must define a "zones" array');
  }
  return data;
}

async function fetchCandidates(candidates, fetchImpl) {
  let lastError = null;
  for (const url of candidates) {
    try {
      const res = await fetchImpl(url, { cache: 'no-store' });
      if (!res.ok) {
        lastError = new Error(`${url}: HTTP ${res.status}`);
        continue;
      }
      const text = await res.text();
      return { data: parseTopologyYaml(text), source: url };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('Failed to load topology YAML');
}

/**
 * Load runtime ./topology.yaml, falling back to the localized example YAML for dev or demos.
 */
export async function loadTopology({ fetchImpl = globalThis.fetch, lang = 'en' } = {}) {
  const candidates =
    lang === 'zh'
      ? [RUNTIME_TOPOLOGY_URL, EXAMPLE_TOPOLOGY_ZH_URL, EXAMPLE_TOPOLOGY_EN_URL]
      : [RUNTIME_TOPOLOGY_URL, EXAMPLE_TOPOLOGY_EN_URL];

  const { data, source } = await fetchCandidates(candidates, fetchImpl);
  return {
    data,
    source,
    isExample: source !== RUNTIME_TOPOLOGY_URL,
  };
}

/**
 * Load the bundled example topology YAML for the requested language.
 */
export async function loadExampleTopology(lang = 'en', fetchImpl = globalThis.fetch) {
  const candidates =
    lang === 'zh' ? [EXAMPLE_TOPOLOGY_ZH_URL, EXAMPLE_TOPOLOGY_EN_URL] : [EXAMPLE_TOPOLOGY_EN_URL];

  const { data } = await fetchCandidates(candidates, fetchImpl);
  return data;
}

import { parse as parseYaml } from 'yaml';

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

/**
 * Load runtime ./topology.yaml, falling back to ./topology.example.yaml for local dev or demos.
 */
export async function loadTopology(fetchImpl = globalThis.fetch) {
  const candidates = ['./topology.yaml', './topology.example.yaml'];
  let lastError = null;

  for (const url of candidates) {
    try {
      const res = await fetchImpl(url, { cache: 'no-store' });
      if (!res.ok) {
        lastError = new Error(`${url}: HTTP ${res.status}`);
        continue;
      }
      const text = await res.text();
      return parseTopologyYaml(text);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Failed to load topology YAML');
}

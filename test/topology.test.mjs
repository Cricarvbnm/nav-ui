import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  EXAMPLE_TOPOLOGY_EN_URL,
  EXAMPLE_TOPOLOGY_ZH_URL,
  RUNTIME_TOPOLOGY_URL,
  loadExampleTopology,
  loadTopology,
  parseTopologyYaml,
} from '../src/topology.js';
import { MESSAGES } from '../src/i18n.js';
import { resolveBadge, resolveToneClass } from '../src/constants.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXAMPLE_PATH = path.resolve(__dirname, '../public/topology.example.yaml');
const EXAMPLE_ZH_PATH = path.resolve(__dirname, '../public/topology.example.zh-CN.yaml');
const EXAMPLE_YAML = readFileSync(EXAMPLE_PATH, 'utf8');
const EXAMPLE_ZH_YAML = readFileSync(EXAMPLE_ZH_PATH, 'utf8');

describe('parseTopologyYaml', () => {
  it('parses the bundled English and Chinese example YAML files cleanly', () => {
    for (const sample of [EXAMPLE_YAML, EXAMPLE_ZH_YAML]) {
      const data = parseTopologyYaml(sample);
      assert.equal(typeof data.meta?.title, 'string');
      assert.ok(Array.isArray(data.zones));
      assert.ok(data.zones.length >= 2);
      assert.ok(Array.isArray(data.edges));
      assert.ok(data.edges.length >= 1);
    }
  });

  it('rejects empty text, HTML fallback responses, non-objects, and missing zones', () => {
    assert.throws(() => parseTopologyYaml(''), /empty/);
    assert.throws(() => parseTopologyYaml('<!doctype html><html></html>'), /HTML/);
    assert.throws(() => parseTopologyYaml('<html><body>404</body></html>'), /HTML/);
    assert.throws(() => parseTopologyYaml('- item1\n- item2\n'), /mapping object/);
    assert.throws(() => parseTopologyYaml('meta:\n  title: No zones\n'), /zones/);
  });
});

describe('loadTopology', () => {
  it('loads ./topology.yaml directly when valid', async () => {
    const calls = [];
    const mockFetch = async (url) => {
      calls.push(url);
      return new Response('meta:\n  title: Live\nzones: []\n', { status: 200 });
    };
    const res = await loadTopology({ fetchImpl: mockFetch, lang: 'zh' });
    assert.deepEqual(calls, [RUNTIME_TOPOLOGY_URL]);
    assert.equal(res.source, RUNTIME_TOPOLOGY_URL);
    assert.equal(res.isExample, false);
    assert.equal(res.data.meta.title, 'Live');
  });

  it('falls back to localized example YAML on 404 or SPA HTML response', async () => {
    const callsZh = [];
    const resZh = await loadTopology({
      lang: 'zh',
      fetchImpl: async (url) => {
        callsZh.push(url);
        if (url === RUNTIME_TOPOLOGY_URL) return new Response('not found', { status: 404 });
        return new Response(EXAMPLE_ZH_YAML, { status: 200 });
      },
    });
    assert.deepEqual(callsZh, [RUNTIME_TOPOLOGY_URL, EXAMPLE_TOPOLOGY_ZH_URL]);
    assert.equal(resZh.source, EXAMPLE_TOPOLOGY_ZH_URL);
    assert.equal(resZh.isExample, true);
    assert.ok(resZh.data.zones.length >= 2);

    const callsEn = [];
    const resEn = await loadTopology({
      lang: 'en',
      fetchImpl: async (url) => {
        callsEn.push(url);
        if (url === RUNTIME_TOPOLOGY_URL) {
          return new Response('<!doctype html><html></html>', { status: 200 });
        }
        return new Response(EXAMPLE_YAML, { status: 200 });
      },
    });
    assert.deepEqual(callsEn, [RUNTIME_TOPOLOGY_URL, EXAMPLE_TOPOLOGY_EN_URL]);
    assert.equal(resEn.source, EXAMPLE_TOPOLOGY_EN_URL);
    assert.equal(resEn.isExample, true);
    assert.ok(resEn.data.zones.length >= 2);
  });

  it('loads the matching example YAML via loadExampleTopology', async () => {
    const calls = [];
    const mockFetch = async (url) => {
      calls.push(url);
      return new Response(url === EXAMPLE_TOPOLOGY_ZH_URL ? EXAMPLE_ZH_YAML : EXAMPLE_YAML, {
        status: 200,
      });
    };

    const zhData = await loadExampleTopology('zh', mockFetch);
    const enData = await loadExampleTopology('en', mockFetch);
    assert.deepEqual(calls, [EXAMPLE_TOPOLOGY_ZH_URL, EXAMPLE_TOPOLOGY_EN_URL]);
    assert.equal(zhData.meta.title, 'Homelab 服务拓扑');
    assert.equal(enData.meta.title, 'Homelab Topology');
  });
});

describe('i18n and badges', () => {
  it('keeps en and zh message dictionaries aligned', () => {
    const enKeys = Object.keys(MESSAGES.en).sort();
    const zhKeys = Object.keys(MESSAGES.zh).sort();
    assert.deepEqual(zhKeys, enKeys);
  });

  it('resolves badges and tones from config without hardcoded domain labels', () => {
    const badgeDefs = {
      vpn: { label: 'Mesh VPN', tone: 'green' },
      prod: { label: 'Production', tone: 'invalid-tone' },
      simple: 'Simple Label',
    };

    assert.equal(resolveBadge('', badgeDefs), null);
    assert.equal(resolveBadge(null, badgeDefs), null);
    assert.deepEqual(resolveBadge('vpn', badgeDefs), {
      label: 'Mesh VPN',
      cls: 'tone-green',
    });
    assert.deepEqual(resolveBadge('prod', badgeDefs), {
      label: 'Production',
      cls: 'tone-neutral',
    });
    assert.deepEqual(resolveBadge('simple', badgeDefs), {
      label: 'Simple Label',
      cls: 'tone-neutral',
    });
    assert.deepEqual(resolveBadge('custom', badgeDefs), {
      label: 'custom',
      cls: 'tone-neutral',
    });

    assert.equal(resolveToneClass('orange', badgeDefs), 'tone-orange');
    assert.equal(resolveToneClass('vpn', badgeDefs), 'tone-green');
    assert.equal(resolveToneClass('unknown', badgeDefs), 'tone-neutral');
  });
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { loadTopology, parseTopologyYaml } from '../src/topology.js';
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
    const data = await loadTopology(mockFetch);
    assert.deepEqual(calls, ['./topology.yaml']);
    assert.equal(data.meta.title, 'Live');
  });

  it('falls back to ./topology.example.yaml on 404 or SPA HTML response', async () => {
    const calls404 = [];
    const data404 = await loadTopology(async (url) => {
      calls404.push(url);
      if (url === './topology.yaml') return new Response('not found', { status: 404 });
      return new Response(EXAMPLE_YAML, { status: 200 });
    });
    assert.deepEqual(calls404, ['./topology.yaml', './topology.example.yaml']);
    assert.ok(data404.zones.length >= 2);

    const callsHtml = [];
    const dataHtml = await loadTopology(async (url) => {
      callsHtml.push(url);
      if (url === './topology.yaml') {
        return new Response('<!doctype html><html></html>', { status: 200 });
      }
      return new Response(EXAMPLE_YAML, { status: 200 });
    });
    assert.deepEqual(callsHtml, ['./topology.yaml', './topology.example.yaml']);
    assert.ok(dataHtml.zones.length >= 2);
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

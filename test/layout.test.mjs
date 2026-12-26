import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parseTopologyYaml } from '../src/topology.js';
import { buildElkLayout } from '../src/layout/elkLayout.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXAMPLE_PATH = path.resolve(__dirname, '../public/topology.example.yaml');
const example = parseTopologyYaml(readFileSync(EXAMPLE_PATH, 'utf8'));

describe('buildElkLayout', () => {
  it('places parent zone nodes before child service nodes with positive dimensions and routed edges', async () => {
    const res = await buildElkLayout(example);
    assert.ok(res.nodes.length > 0);
    assert.ok(res.edges.length > 0);

    const seenZones = new Set();
    for (const node of res.nodes) {
      assert.ok(node.style.width > 0);
      assert.ok(node.style.height > 0);
      if (node.type === 'zone') {
        seenZones.add(node.id);
      } else {
        assert.ok(seenZones.has(node.parentId), `child ${node.id} must appear after parent`);
      }
    }

    for (const edge of res.edges) {
      assert.ok(Array.isArray(edge.data.points));
      assert.ok(edge.data.points.length >= 2);
    }
  });

  it('filters edges based on activeLayers', async () => {
    const storageOnly = await buildElkLayout(example, new Set(['storage']));
    assert.ok(storageOnly.edges.length > 0);
    assert.ok(storageOnly.edges.every((e) => e.data.edgeType === 'storage'));

    const empty = await buildElkLayout(example, new Set());
    assert.equal(empty.edges.length, 0);
  });
});

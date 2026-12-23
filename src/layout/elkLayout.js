import ELK from 'elkjs/lib/elk.bundled.js';
import {
  SERVICE_NODE_W,
  SERVICE_NODE_H,
  ZONE_PAD_X,
  ZONE_PAD_BOTTOM,
  computeZoneTopPadding,
} from '../constants.js';

const elk = new ELK();

/**
 * Compute compound orthogonal layout with ELK.js and return React Flow nodes + routed edges.
 * Edge section coordinates are translated into absolute canvas space so OrthogonalEdge can
 * render exact obstacle-avoiding polylines with rounded corners.
 */
export async function buildElkLayout(topology, activeLayers = null) {
  const zones = topology.zones || [];
  const allEdges = topology.edges || [];
  const visibleEdges = activeLayers
    ? allEdges.filter((e) => activeLayers.has(e.type))
    : allEdges;

  const nodeIds = new Set();
  const nodeMetaMap = new Map();
  const zoneMetaMap = new Map();

  for (const zone of zones) {
    zoneMetaMap.set(zone.id, zone);
    for (const n of zone.nodes || []) {
      nodeIds.add(n.id);
      nodeMetaMap.set(n.id, { ...n, zoneId: zone.id });
    }
  }

  const elkEdges = visibleEdges
    .map((e, idx) => ({ ...e, __idx: idx }))
    .filter((e) => nodeIds.has(e.from) && nodeIds.has(e.to))
    .map((e) => ({
      id: `e-${e.__idx}-${e.from}-${e.to}`,
      sources: [e.from],
      targets: [e.to],
      __raw: e,
    }));

  const graph = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
      'elk.edgeRouting': 'ORTHOGONAL',
      'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
      'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
      'elk.layered.mergeEdges': 'false',
      'elk.layered.separateConnectedComponents': 'true',
      'elk.spacing.nodeNode': '26',
      'elk.layered.spacing.nodeNodeBetweenLayers': '48',
      'elk.spacing.edgeNode': '20',
      'elk.spacing.edgeEdge': '14',
      'elk.layered.spacing.edgeNodeBetweenLayers': '22',
      'elk.layered.spacing.edgeEdgeBetweenLayers': '14',
      'elk.padding': '[top=28,left=28,bottom=28,right=28]',
    },
    children: zones.map((zone) => {
      const topPad = computeZoneTopPadding(zone);
      return {
        id: zone.id,
        layoutOptions: {
          'elk.algorithm': 'layered',
          'elk.direction': 'RIGHT',
          'elk.edgeRouting': 'ORTHOGONAL',
          'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
          'elk.spacing.nodeNode': '24',
          'elk.layered.spacing.nodeNodeBetweenLayers': '44',
          'elk.spacing.edgeNode': '18',
          'elk.spacing.edgeEdge': '12',
          'elk.padding': `[top=${topPad},left=${ZONE_PAD_X},bottom=${ZONE_PAD_BOTTOM},right=${ZONE_PAD_X}]`,
        },
        children: (zone.nodes || []).map((n) => ({
          id: n.id,
          width: SERVICE_NODE_W,
          height: SERVICE_NODE_H,
        })),
      };
    }),
    edges: elkEdges.map(({ id, sources, targets }) => ({ id, sources, targets })),
  };

  const laidOut = await elk.layout(graph);

  // Build absolute offset lookup for each container (zone)
  const zonePosMap = new Map();
  const absNodePosMap = new Map();
  const rfZones = [];
  const rfChildren = [];

  for (const ez of laidOut.children || []) {
    const zone = zoneMetaMap.get(ez.id);
    if (!zone) continue;
    const zx = ez.x || 0;
    const zy = ez.y || 0;
    zonePosMap.set(ez.id, { x: zx, y: zy });

    rfZones.push({
      id: zone.id,
      type: 'zone',
      position: { x: zx, y: zy },
      style: { width: ez.width, height: ez.height },
      data: { zone },
      draggable: true,
      selectable: true,
      zIndex: 0,
    });

    for (const en of ez.children || []) {
      const meta = nodeMetaMap.get(en.id);
      if (!meta) continue;
      absNodePosMap.set(en.id, {
        x: zx + (en.x || 0),
        y: zy + (en.y || 0),
        width: en.width || SERVICE_NODE_W,
        height: en.height || SERVICE_NODE_H,
      });

      rfChildren.push({
        id: en.id,
        type: 'service',
        parentId: zone.id,
        extent: 'parent',
        position: { x: en.x || 0, y: en.y || 0 },
        style: { width: en.width || SERVICE_NODE_W, height: en.height || SERVICE_NODE_H },
        data: { node: meta, zoneId: zone.id },
        draggable: true,
        selectable: true,
        zIndex: 5,
      });
    }
  }

  // Build React Flow edges with ELK absolute points
  const edgeLookup = new Map(elkEdges.map((e) => [e.id, e.__raw]));
  const rfEdges = (laidOut.edges || []).map((ee) => {
    const raw = edgeLookup.get(ee.id);
    const containerOffset =
      ee.container && ee.container !== 'root'
        ? zonePosMap.get(ee.container) || { x: 0, y: 0 }
        : { x: 0, y: 0 };

    const sec = ee.sections?.[0];
    const points = sec
      ? [
          { x: sec.startPoint.x + containerOffset.x, y: sec.startPoint.y + containerOffset.y },
          ...(sec.bendPoints || []).map((p) => ({
            x: p.x + containerOffset.x,
            y: p.y + containerOffset.y,
          })),
          { x: sec.endPoint.x + containerOffset.x, y: sec.endPoint.y + containerOffset.y },
        ]
      : [];

    const srcAbs = absNodePosMap.get(raw.from);
    const tgtAbs = absNodePosMap.get(raw.to);

    return {
      id: ee.id,
      source: raw.from,
      target: raw.to,
      type: 'orthogonal',
      zIndex: 10,
      data: {
        edgeType: raw.type,
        label: raw.label || '',
        points,
        expectedSourcePos: srcAbs ? { x: srcAbs.x, y: srcAbs.y } : null,
        expectedTargetPos: tgtAbs ? { x: tgtAbs.x, y: tgtAbs.y } : null,
      },
    };
  });

  // React Flow requires parent nodes to appear before their children
  return {
    nodes: [...rfZones, ...rfChildren],
    edges: rfEdges,
    zonePosMap,
    absNodePosMap,
  };
}

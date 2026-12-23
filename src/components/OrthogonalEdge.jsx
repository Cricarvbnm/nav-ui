import React from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  useInternalNode,
} from '@xyflow/react';

function buildRoundedPolyline(points, radius = 8) {
  if (!points || points.length < 2) return '';
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const l1 = Math.hypot(v1x, v1y);

    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l2 = Math.hypot(v2x, v2y);

    if (l1 < 1 || l2 < 1) {
      d += ` L ${curr.x} ${curr.y}`;
      continue;
    }

    const r = Math.min(radius, l1 / 2, l2 / 2);
    const p1x = curr.x - (v1x / l1) * r;
    const p1y = curr.y - (v1y / l1) * r;
    const p2x = curr.x + (v2x / l2) * r;
    const p2y = curr.y + (v2y / l2) * r;

    d += ` L ${p1x} ${p1y} Q ${curr.x} ${curr.y} ${p2x} ${p2y}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

function polylineMidpoint(points) {
  let total = 0;
  const segs = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const len = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
    segs.push({ a: points[i], b: points[i + 1], len });
    total += len;
  }
  let target = total / 2;
  for (const s of segs) {
    if (target <= s.len || s.len === 0) {
      const t = s.len === 0 ? 0.5 : target / s.len;
      return {
        x: s.a.x + (s.b.x - s.a.x) * t,
        y: s.a.y + (s.b.y - s.a.y) * t,
      };
    }
    target -= s.len;
  }
  return points[Math.floor(points.length / 2)];
}

export function OrthogonalEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}) {
  const srcInternal = useInternalNode(source);
  const tgtInternal = useInternalNode(target);

  const color = data?.color || '#94a3b8';
  const dashed = Boolean(data?.dashed);
  const isActive = Boolean(data?.isActive);
  const isDimmed = Boolean(data?.isDimmed);
  const showLabel = Boolean(data?.showLabel && data?.label);
  const edgeType = data?.edgeType || 'service';

  const expectedSrc = data?.expectedSourcePos;
  const expectedTgt = data?.expectedTargetPos;
  const curSrc = srcInternal?.internals?.positionAbsolute;
  const curTgt = tgtInternal?.internals?.positionAbsolute;

  const moved =
    !data?.points?.length ||
    (expectedSrc &&
      curSrc &&
      (Math.abs(curSrc.x - expectedSrc.x) > 2 || Math.abs(curSrc.y - expectedSrc.y) > 2)) ||
    (expectedTgt &&
      curTgt &&
      (Math.abs(curTgt.x - expectedTgt.x) > 2 || Math.abs(curTgt.y - expectedTgt.y) > 2));

  let edgePath = '';
  let labelX = 0;
  let labelY = 0;

  if (!moved) {
    edgePath = buildRoundedPolyline(data.points, 8);
    const mid = polylineMidpoint(data.points);
    labelX = mid.x;
    labelY = mid.y;
  } else {
    const [p, lx, ly] = getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      borderRadius: 8,
    });
    edgePath = p;
    labelX = lx;
    labelY = ly;
  }

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        className={[
          'ortho-edge-path',
          isActive && 'active',
          isDimmed && 'dimmed',
        ]
          .filter(Boolean)
          .join(' ')}
        style={{
          stroke: color,
          strokeWidth: isActive ? 2.5 : 1.7,
          strokeDasharray: isActive ? '7 5' : dashed ? '5 4' : undefined,
        }}
        markerEnd={`url(#arrow-${edgeType})`}
      />
      {showLabel && (
        <EdgeLabelRenderer>
          <div
            className="edge-label-pill nodrag nopan"
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              borderColor: color,
            }}
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

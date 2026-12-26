import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { resolveBadge } from '../constants.js';

export function ServiceNode({ data }) {
  const {
    node,
    isSelected,
    isNeighbor,
    isDimmed,
    isSearchHit,
    badges,
    t,
    onSelectNode,
    onHoverNode,
  } = data;

  const badge = resolveBadge(node.badge, badges);

  return (
    <div
      className={[
        'svc-card',
        isSelected && 'selected',
        isNeighbor && 'neighbor',
        isDimmed && 'dimmed',
        isSearchHit && 'search-hit',
      ]
        .filter(Boolean)
        .join(' ')}
      onMouseEnter={() => onHoverNode?.(node.id)}
      onMouseLeave={() => onHoverNode?.(null)}
      onClick={(e) => {
        e.stopPropagation();
        onSelectNode?.(node.id);
      }}
    >
      <Handle
        id="t-top"
        type="target"
        position={Position.Top}
        className="svc-handle"
        isConnectable={false}
      />
      <Handle
        id="s-top"
        type="source"
        position={Position.Top}
        className="svc-handle"
        isConnectable={false}
      />
      <Handle
        id="t-right"
        type="target"
        position={Position.Right}
        className="svc-handle"
        isConnectable={false}
      />
      <Handle
        id="s-right"
        type="source"
        position={Position.Right}
        className="svc-handle"
        isConnectable={false}
      />
      <Handle
        id="t-bottom"
        type="target"
        position={Position.Bottom}
        className="svc-handle"
        isConnectable={false}
      />
      <Handle
        id="s-bottom"
        type="source"
        position={Position.Bottom}
        className="svc-handle"
        isConnectable={false}
      />
      <Handle
        id="t-left"
        type="target"
        position={Position.Left}
        className="svc-handle"
        isConnectable={false}
      />
      <Handle
        id="s-left"
        type="source"
        position={Position.Left}
        className="svc-handle"
        isConnectable={false}
      />

      <div className="svc-row-top">
        <span className="svc-name" title={node.name}>
          {node.name}
        </span>
        <div className="svc-actions">
          {badge && <span className={`badge ${badge.cls}`}>{badge.label}</span>}
          {node.url && (
            <a
              className="svc-open nodrag"
              href={node.url}
              title={node.internalUrl ? t('openInternalTool') : t('openWebUi')}
              target={node.internalUrl ? undefined : '_blank'}
              rel={node.internalUrl ? undefined : 'noopener noreferrer'}
              onClick={(e) => e.stopPropagation()}
            >
              ↗
            </a>
          )}
        </div>
      </div>

      <div className="svc-port" title={node.port}>
        {node.port}
      </div>
      <div className="svc-role" title={node.role}>
        {node.role}
      </div>
    </div>
  );
}

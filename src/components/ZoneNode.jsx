import React from 'react';
import { resolveBadge, resolveToneClass } from '../constants.js';

export function ZoneNode({ data }) {
  const {
    zone,
    isSelected,
    gatewaySelected,
    gatewayDimmed,
    badges,
    t,
    onSelectZone,
    onSelectGateway,
    onHoverNode,
    onCopy,
  } = data;

  const networks = zone.networks || [];
  const gw = zone.gateway;
  const gwBadge = gw ? resolveBadge(gw.badge, badges) : null;

  return (
    <div className={`zone-card${isSelected ? ' selected' : ''}`}>
      <div
        className="zone-head"
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone?.(zone.id);
        }}
      >
        <div className="zone-title-row">
          <span className="zone-title">{zone.title}</span>
          {zone.tag && <span className="zone-tag">{zone.tag}</span>}
        </div>

        {networks.length > 0 && (
          <div className="zone-nets nodrag">
            {networks.map((net, idx) => {
              const toneCls = resolveToneClass(net.tone || net.badge, badges);
              const target = net.host || net.ip || '';
              return (
                <button
                  key={`${net.scope}-${idx}`}
                  type="button"
                  className="zone-net-row"
                  title={t('clickToCopy', target)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCopy?.(target);
                  }}
                >
                  <span className={`badge ${toneCls}`}>{net.scope}</span>
                  <span className="zone-net-host">{net.host || net.ip}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {gw && (
        <div
          className={`zone-gateway nodrag${gatewaySelected ? ' selected' : ''}${gatewayDimmed ? ' dimmed' : ''}`}
          onMouseEnter={() => onHoverNode?.(gw.id)}
          onMouseLeave={() => onHoverNode?.(null)}
          onClick={(e) => {
            e.stopPropagation();
            onSelectGateway?.(gw.id);
          }}
        >
          <div className="zone-gw-main">
            <span className="zone-gw-name">{gw.name}</span>
            <span className="zone-gw-sub">
              {gw.port} · {gw.role}
            </span>
          </div>
          {gwBadge && <span className={`badge ${gwBadge.cls}`}>{gwBadge.label}</span>}
        </div>
      )}
    </div>
  );
}

import React from 'react';
import { getExposureMeta } from '../constants.js';

export function ZoneNode({ data }) {
  const {
    zone,
    isSelected,
    gatewaySelected,
    gatewayDimmed,
    onSelectZone,
    onSelectGateway,
    onHoverNode,
    onCopy,
  } = data;

  const networks = zone.networks || [];
  const gw = zone.gateway;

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
              const exp = getExposureMeta(net.kind);
              const target = net.host || net.ip || '';
              return (
                <button
                  key={`${net.scope}-${idx}`}
                  type="button"
                  className="zone-net-row"
                  title={`点击复制 ${target}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCopy?.(target);
                  }}
                >
                  <span className={`badge ${exp.cls}`}>{net.scope}</span>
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
            <span className="zone-gw-sub">{gw.port} · {gw.role}</span>
          </div>
          <span className={`badge ${getExposureMeta(gw.exposure).cls}`}>
            {getExposureMeta(gw.exposure).label}
          </span>
        </div>
      )}
    </div>
  );
}

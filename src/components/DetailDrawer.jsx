import React from 'react';
import { resolveBadge, resolveToneClass } from '../constants.js';

export function DetailDrawer({
  selected,
  topology,
  nodeMap,
  zoneMap,
  badges,
  t,
  onClose,
  onCopy,
  onFocusNode,
}) {
  const isOpen = Boolean(selected);

  let badgeMeta = null;
  let title = '';
  let content = null;

  if (selected?.type === 'zone') {
    const zone = zoneMap.get(selected.id);
    if (zone) {
      badgeMeta = { label: zone.tag || t('zoneDefaultTag'), cls: 'tone-neutral' };
      title = zone.title;
      content = (
        <>
          <div className="drawer-section">
            <h3>{t('zoneNetworks')}</h3>
            <div className="endpoint-list">
              {(zone.networks || []).map((net, idx) => {
                const toneCls = resolveToneClass(net.tone || net.badge, badges);
                return (
                  <div key={`${net.scope}-${idx}`} className="net-detail-card">
                    <div className="net-detail-head">
                      <span className={`badge ${toneCls}`}>{net.scope}</span>
                    </div>
                    {net.host && (
                      <button type="button" className="pill-copy" onClick={() => onCopy(net.host)}>
                        {t('zoneDomain', net.host)}
                      </button>
                    )}
                    {net.ip && (
                      <button type="button" className="pill-copy" onClick={() => onCopy(net.ip)}>
                        {t('zoneIp', net.ip)}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="drawer-section">
            <h3>{t('zoneServices', (zone.nodes?.length || 0) + (zone.gateway ? 1 : 0))}</h3>
            <div className="dep-list">
              {zone.gateway && (
                <button
                  type="button"
                  className="dep-item"
                  onClick={() => onFocusNode(zone.gateway.id)}
                >
                  <span>{zone.gateway.name}</span>
                  <span className="dep-label">{zone.gateway.port}</span>
                </button>
              )}
              {(zone.nodes || []).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className="dep-item"
                  onClick={() => onFocusNode(n.id)}
                >
                  <span>{n.name}</span>
                  <span className="dep-label">{n.port}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      );
    }
  } else if (selected?.type === 'node') {
    const node = nodeMap.get(selected.id);
    if (node) {
      const zone = zoneMap.get(node.zoneId);
      badgeMeta = resolveBadge(node.badge, badges);
      title = node.name;

      const outbound = (topology?.edges || []).filter((e) => e.from === node.id);
      const inbound = (topology?.edges || []).filter((e) => e.to === node.id);

      content = (
        <>
          {node.url && (
            <a
              className="btn-primary"
              href={node.url}
              target={node.internalUrl ? undefined : '_blank'}
              rel={node.internalUrl ? undefined : 'noopener noreferrer'}
            >
              {node.internalUrl ? t('openInternalToolArrow') : t('openWebUiArrow')}
            </a>
          )}

          <div className="drawer-section">
            <p className="drawer-summary">{node.summary || node.role || t('noSummary')}</p>
          </div>

          <div className="drawer-section">
            <h3>{t('deployment')}</h3>
            <dl className="drawer-kv">
              <dt>{t('host')}</dt>
              <dd>{zone ? zone.title : node.zoneId}</dd>
              <dt>{t('portOrPath')}</dt>
              <dd>{node.port || '-'}</dd>
              <dt>{t('runtime')}</dt>
              <dd>{node.runtime || '-'}</dd>
            </dl>
          </div>

          {node.endpoints?.length > 0 && (
            <div className="drawer-section">
              <h3>{t('endpoints')}</h3>
              <div className="endpoint-list">
                {node.endpoints.map((ep) => (
                  <button key={ep} type="button" className="pill-copy" onClick={() => onCopy(ep)}>
                    {ep}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="drawer-section">
            <h3>{t('outbound')}</h3>
            {outbound.length === 0 ? (
              <div className="empty-hint">{t('none')}</div>
            ) : (
              <div className="dep-list">
                {outbound.map((edge, idx) => {
                  const other = nodeMap.get(edge.to);
                  if (!other) return null;
                  const tLabel = topology.edgeTypes?.[edge.type]?.label || edge.type;
                  return (
                    <button
                      key={`out-${idx}`}
                      type="button"
                      className="dep-item"
                      onClick={() => onFocusNode(other.id)}
                    >
                      <span>{other.name}</span>
                      <span className="dep-label">
                        {edge.label ? `${tLabel} · ${edge.label}` : tLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="drawer-section">
            <h3>{t('inbound')}</h3>
            {inbound.length === 0 ? (
              <div className="empty-hint">{t('none')}</div>
            ) : (
              <div className="dep-list">
                {inbound.map((edge, idx) => {
                  const other = nodeMap.get(edge.from);
                  if (!other) return null;
                  const tLabel = topology.edgeTypes?.[edge.type]?.label || edge.type;
                  return (
                    <button
                      key={`in-${idx}`}
                      type="button"
                      className="dep-item"
                      onClick={() => onFocusNode(other.id)}
                    >
                      <span>{other.name}</span>
                      <span className="dep-label">
                        {edge.label ? `${tLabel} · ${edge.label}` : tLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </>
      );
    }
  }

  return (
    <aside
      className={`drawer${isOpen ? ' open' : ''}`}
      aria-label={t('drawerLabel')}
      aria-hidden={!isOpen}
    >
      <div className="drawer-head">
        <div className="drawer-title-wrap">
          {badgeMeta && <span className={`badge ${badgeMeta.cls}`}>{badgeMeta.label}</span>}
          <h2>{title}</h2>
        </div>
        <button
          type="button"
          className="icon-btn"
          title={t('closeTitle')}
          aria-label={t('closeLabel')}
          onClick={onClose}
        >
          ✕
        </button>
      </div>
      <div className="drawer-body">{content}</div>
    </aside>
  );
}

import React from 'react';
import { getExposureMeta } from '../constants.js';

export function DetailDrawer({
  selected,
  topology,
  nodeMap,
  zoneMap,
  onClose,
  onCopy,
  onFocusNode,
}) {
  const isOpen = Boolean(selected);

  let badgeMeta = { label: '', cls: 'exp-local' };
  let title = '';
  let content = null;

  if (selected?.type === 'zone') {
    const zone = zoneMap.get(selected.id);
    if (zone) {
      badgeMeta = { label: zone.tag || '设备', cls: 'exp-local' };
      title = zone.title;
      content = (
        <>
          <div className="drawer-section">
            <h3>所属网络与地址（含 IP）</h3>
            <div className="endpoint-list">
              {(zone.networks || []).map((net, idx) => {
                const exp = getExposureMeta(net.kind);
                return (
                  <div key={`${net.scope}-${idx}`} className="net-detail-card">
                    <div className="net-detail-head">
                      <span className={`badge ${exp.cls}`}>{net.scope}</span>
                    </div>
                    {net.host && (
                      <button
                        type="button"
                        className="pill-copy"
                        onClick={() => onCopy(net.host)}
                      >
                        域名：{net.host}
                      </button>
                    )}
                    {net.ip && (
                      <button
                        type="button"
                        className="pill-copy"
                        onClick={() => onCopy(net.ip)}
                      >
                        IP：{net.ip}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="drawer-section">
            <h3>包含服务（{(zone.nodes?.length || 0) + (zone.gateway ? 1 : 0)}）</h3>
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
      badgeMeta = getExposureMeta(node.exposure);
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
              rel={node.internalUrl ? undefined : 'noopener'}
            >
              {node.internalUrl ? '打开独立工具页 ↗' : '打开 WebUI ↗'}
            </a>
          )}

          <div className="drawer-section">
            <p className="drawer-summary">{node.summary || node.role || '暂无备注'}</p>
          </div>

          <div className="drawer-section">
            <h3>部署信息</h3>
            <dl className="drawer-kv">
              <dt>所属设备</dt>
              <dd>{zone ? zone.title : node.zoneId}</dd>
              <dt>端口/路径</dt>
              <dd>{node.port || '-'}</dd>
              <dt>运行方式</dt>
              <dd>{node.runtime || '-'}</dd>
            </dl>
          </div>

          {node.endpoints?.length > 0 && (
            <div className="drawer-section">
              <h3>地址与端口（点击复制）</h3>
              <div className="endpoint-list">
                {node.endpoints.map((ep) => (
                  <button
                    key={ep}
                    type="button"
                    className="pill-copy"
                    onClick={() => onCopy(ep)}
                  >
                    {ep}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="drawer-section">
            <h3>出向依赖（它依赖谁）</h3>
            {outbound.length === 0 ? (
              <div className="empty-hint">无</div>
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
            <h3>入向依赖（谁依赖它）</h3>
            {inbound.length === 0 ? (
              <div className="empty-hint">无</div>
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
    <aside className={`drawer${isOpen ? ' open' : ''}`} aria-label="详情面板" aria-hidden={!isOpen}>
      <div className="drawer-head">
        <div className="drawer-title-wrap">
          {badgeMeta.label && <span className={`badge ${badgeMeta.cls}`}>{badgeMeta.label}</span>}
          <h2>{title}</h2>
        </div>
        <button
          type="button"
          className="icon-btn"
          title="关闭 (Esc)"
          aria-label="关闭详情"
          onClick={onClose}
        >
          ✕
        </button>
      </div>
      <div className="drawer-body">{content}</div>
    </aside>
  );
}

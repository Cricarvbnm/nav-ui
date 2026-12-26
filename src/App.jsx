import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  ControlButton,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { THEME_KEY, isLightTheme } from './constants.js';
import {
  LANG_KEY,
  createTranslator,
  detectInitialLang,
  getSavedLang,
  normalizeLang,
} from './i18n.js';
import { loadExampleTopology, loadTopology } from './topology.js';
import { buildElkLayout } from './layout/elkLayout.js';
import { ZoneNode } from './components/ZoneNode.jsx';
import { ServiceNode } from './components/ServiceNode.jsx';
import { OrthogonalEdge } from './components/OrthogonalEdge.jsx';
import { DetailDrawer } from './components/DetailDrawer.jsx';

const nodeTypes = {
  zone: ZoneNode,
  service: ServiceNode,
};

const edgeTypes = {
  orthogonal: OrthogonalEdge,
};

function TopologyApp() {
  const { fitView, setCenter } = useReactFlow();
  const [topology, setTopology] = useState(null);
  const [error, setError] = useState('');
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [activeLayers, setActiveLayers] = useState(new Set());
  const [selected, setSelected] = useState(null); // { type: 'node' | 'zone', id }
  const [hoverId, setHoverId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showLabels, setShowLabels] = useState(false);
  const [light, setLight] = useState(() => isLightTheme());
  const [lang, setLang] = useState(() => detectInitialLang());
  const [toast, setToast] = useState('');
  const [layoutVersion, setLayoutVersion] = useState(0);

  const searchRef = useRef(null);
  const toastTimerRef = useRef(null);
  const initialLangRef = useRef(lang);
  const usingExampleRef = useRef(false);
  const exampleReqRef = useRef(0);

  const t = useMemo(() => createTranslator(lang), [lang]);
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  }, [lang]);

  useEffect(() => {
    if (topology?.meta?.title) {
      document.title = topology.meta.title;
    } else {
      document.title = t('defaultTitle');
    }
  }, [topology, t]);

  const showToast = useCallback((text) => {
    setToast(text);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 1400);
  }, []);

  const copyText = useCallback(
    async (text) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(t('copied', text));
      } catch {
        showToast(text);
      }
    },
    [showToast, t],
  );

  // Load runtime ./topology.yaml (falling back to localized example YAML in dev or demo mode)
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const { data, isExample } = await loadTopology({ lang: initialLangRef.current });
        if (cancelled) return;
        usingExampleRef.current = isExample;
        const metaLang = normalizeLang(data.meta?.lang);
        if (!getSavedLang() && metaLang) {
          setLang(metaLang);
        }
        const initialLayers = new Set();
        for (const [k, cfg] of Object.entries(data.edgeTypes || {})) {
          if (cfg.enabled !== false) initialLayers.add(k);
        }
        setTopology(data);
        setActiveLayers(initialLayers);
      } catch (err) {
        if (!cancelled) setError(String(err));
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const { nodeMap, zoneMap } = useMemo(() => {
    const nm = new Map();
    const zm = new Map();
    for (const z of topology?.zones || []) {
      zm.set(z.id, z);
      if (z.gateway) nm.set(z.gateway.id, { ...z.gateway, zoneId: z.id, isGateway: true });
      for (const n of z.nodes || []) nm.set(n.id, { ...n, zoneId: z.id });
    }
    return { nodeMap: nm, zoneMap: zm };
  }, [topology]);

  // Run ELK compound orthogonal layout whenever topology, layers, or manual reset changes
  useEffect(() => {
    if (!topology) return;
    let cancelled = false;
    buildElkLayout(topology, activeLayers)
      .then((res) => {
        if (cancelled) return;
        setNodes(res.nodes);
        setEdges(res.edges);
        requestAnimationFrame(() => {
          fitView({ padding: 0.08, duration: 220 });
        });
      })
      .catch((err) => {
        if (!cancelled) setError(tRef.current('layoutFailed', String(err)));
      });
    return () => {
      cancelled = true;
    };
  }, [topology, activeLayers, layoutVersion, fitView, setNodes, setEdges]);

  const edgeColor = useCallback(
    (typeKey) => {
      const cfg = topology?.edgeTypes?.[typeKey];
      if (!cfg) return '#94a3b8';
      return light ? cfg.colorLight : cfg.colorDark;
    },
    [topology, light],
  );

  // Derive focus highlight state
  const focusId = hoverId || (selected?.type === 'node' ? selected.id : null);

  const relatedIds = useMemo(() => {
    const set = new Set();
    if (!focusId) return set;
    set.add(focusId);
    for (const e of topology?.edges || []) {
      if (!activeLayers.has(e.type)) continue;
      if (e.from === focusId) set.add(e.to);
      if (e.to === focusId) set.add(e.from);
    }
    return set;
  }, [focusId, topology, activeLayers]);

  const searchHits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const hits = new Set();
    if (!q) return hits;
    for (const [id, n] of nodeMap.entries()) {
      const hay = [n.name, n.port, n.role, n.summary, n.runtime, ...(n.endpoints || [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (hay.includes(q)) hits.add(id);
    }
    return hits;
  }, [searchQuery, nodeMap]);

  const handleSelectNode = useCallback((id) => {
    setSelected({ type: 'node', id });
  }, []);

  const handleSelectZone = useCallback((id) => {
    setSelected({ type: 'zone', id });
  }, []);

  const handleFocusNode = useCallback(
    (id) => {
      const meta = nodeMap.get(id);
      if (!meta) return;
      setSelected({ type: 'node', id });
      const rfNode = nodes.find((n) => n.id === id);
      if (rfNode) {
        const parent = rfNode.parentId ? nodes.find((n) => n.id === rfNode.parentId) : null;
        const cx = (parent?.position.x || 0) + rfNode.position.x + (rfNode.style?.width || 248) / 2;
        const cy = (parent?.position.y || 0) + rfNode.position.y + (rfNode.style?.height || 92) / 2;
        setCenter(cx, cy, { zoom: 1.05, duration: 280 });
      }
    },
    [nodeMap, nodes, setCenter],
  );

  // Inject live visual states into rendered nodes & edges without re-running ELK
  const displayNodes = useMemo(
    () =>
      nodes.map((n) => {
        if (n.type === 'zone') {
          const gw = n.data.zone.gateway;
          return {
            ...n,
            data: {
              ...n.data,
              isSelected: selected?.type === 'zone' && selected.id === n.id,
              gatewaySelected: Boolean(gw && selected?.type === 'node' && selected.id === gw.id),
              gatewayDimmed: Boolean(gw && focusId && !relatedIds.has(gw.id)),
              badges: topology?.badges,
              t,
              onSelectZone: handleSelectZone,
              onSelectGateway: handleSelectNode,
              onHoverNode: setHoverId,
              onCopy: copyText,
            },
          };
        }
        return {
          ...n,
          data: {
            ...n.data,
            isSelected: selected?.type === 'node' && selected.id === n.id,
            isNeighbor: Boolean(focusId && n.id !== focusId && relatedIds.has(n.id)),
            isDimmed: Boolean(focusId && !relatedIds.has(n.id)),
            isSearchHit: searchHits.has(n.id),
            badges: topology?.badges,
            t,
            onSelectNode: handleSelectNode,
            onHoverNode: setHoverId,
          },
        };
      }),
    [
      nodes,
      selected,
      focusId,
      relatedIds,
      searchHits,
      topology,
      t,
      handleSelectZone,
      handleSelectNode,
      copyText,
    ],
  );

  const displayEdges = useMemo(
    () =>
      edges.map((e) => {
        const typeCfg = topology?.edgeTypes?.[e.data?.edgeType] || {};
        const connected = Boolean(focusId && (e.source === focusId || e.target === focusId));
        return {
          ...e,
          data: {
            ...e.data,
            color: edgeColor(e.data?.edgeType),
            dashed: Boolean(typeCfg.dashed),
            isActive: connected,
            isDimmed: Boolean(focusId && !connected),
            showLabel: showLabels || connected,
          },
        };
      }),
    [edges, topology, focusId, showLabels, edgeColor],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (ev) => {
      if (ev.key === '/' && document.activeElement !== searchRef.current) {
        ev.preventDefault();
        searchRef.current?.focus();
      } else if (ev.key === 'Escape') {
        if (searchQuery) setSearchQuery('');
        searchRef.current?.blur();
        setSelected(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchQuery]);

  const toggleLayer = (key) => {
    setActiveLayers((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleTheme = () => {
    const next = light ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore storage errors
    }
    setLight(next === 'light');
  };

  const toggleLang = () => {
    const next = lang === 'zh' ? 'en' : 'zh';
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // ignore storage errors
    }
    setLang(next);

    if (usingExampleRef.current) {
      const reqId = exampleReqRef.current + 1;
      exampleReqRef.current = reqId;
      loadExampleTopology(next)
        .then((nextData) => {
          if (exampleReqRef.current === reqId) {
            setTopology(nextData);
          }
        })
        .catch(() => {
          // Keep currently displayed example if localized reload fails
        });
    }
  };

  const handleRelayout = () => {
    setLayoutVersion((v) => v + 1);
    showToast(t('relayoutToast'));
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand">
            <span className="brand-dot" aria-hidden="true" />
            <span>{topology?.meta?.title || t('defaultTitle')}</span>
          </div>
          <nav className="quick-links" aria-label={t('quickLinksLabel')}>
            {(topology?.quickLinks || []).map((link) => (
              <a
                key={link.label}
                className={`qlink${link.internal ? ' internal' : ''}`}
                href={link.url}
                target={link.internal ? undefined : '_blank'}
                rel={link.internal ? undefined : 'noopener noreferrer'}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="topbar-right">
          <input
            ref={searchRef}
            className="search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchHits.size > 0) {
                handleFocusNode(Array.from(searchHits)[0]);
              }
            }}
            placeholder={t('searchPlaceholder')}
            autoComplete="off"
            spellCheck="false"
            aria-label={t('searchLabel')}
          />

          <div className="layer-filters" aria-label={t('layerFiltersLabel')}>
            {Object.entries(topology?.edgeTypes || {}).map(([key, cfg]) => {
              const active = activeLayers.has(key);
              return (
                <button
                  key={key}
                  type="button"
                  className={`layer-btn${active ? ' active' : ''}`}
                  style={{ '--swatch': edgeColor(key) }}
                  onClick={() => toggleLayer(key)}
                >
                  <span className="layer-swatch" />
                  {cfg.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="text-btn"
            title={t('langTitle')}
            aria-label={t('langLabel')}
            onClick={toggleLang}
          >
            {t('langToggle')}
          </button>

          <button
            type="button"
            className="icon-btn"
            title={t('themeTitle')}
            aria-label={t('themeLabel')}
            onClick={toggleTheme}
          >
            ◐
          </button>
        </div>
      </header>

      <main className="canvas-wrap">
        {error ? (
          <div className="canvas-status">{t('loadFailed', error)}</div>
        ) : !topology ? (
          <div className="canvas-status">{t('loading')}</div>
        ) : (
          <ReactFlow
            nodes={displayNodes}
            edges={displayEdges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onPaneClick={() => setSelected(null)}
            minZoom={0.25}
            maxZoom={2.2}
            fitView
            fitViewOptions={{ padding: 0.08 }}
            colorMode={light ? 'light' : 'dark'}
            nodesConnectable={false}
          >
            {/* SVG arrow marker definitions shared by all orthogonal edges */}
            <svg style={{ position: 'absolute', width: 0, height: 0 }} aria-hidden="true">
              <defs>
                {Object.keys(topology.edgeTypes || {}).map((key) => (
                  <marker
                    key={key}
                    id={`arrow-${key}`}
                    viewBox="0 0 10 10"
                    refX="8.5"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill={edgeColor(key)} />
                  </marker>
                ))}
              </defs>
            </svg>

            <Background
              variant={BackgroundVariant.Dots}
              gap={22}
              size={1.25}
              color="var(--bg-grid)"
            />
            <Controls showInteractive={false}>
              <ControlButton
                className={`ctrl-text-btn${showLabels ? ' active' : ''}`}
                title={t('showLabelsTitle')}
                onClick={() => setShowLabels((v) => !v)}
              >
                {t('showLabels')}
              </ControlButton>
              <ControlButton
                className="ctrl-text-btn"
                title={t('relayoutTitle')}
                onClick={handleRelayout}
              >
                {t('relayout')}
              </ControlButton>
            </Controls>
            <MiniMap
              pannable
              zoomable
              nodeColor={(n) => (n.type === 'zone' ? 'rgba(148,163,184,0.22)' : 'var(--accent)')}
            />
          </ReactFlow>
        )}
      </main>

      <DetailDrawer
        selected={selected}
        topology={topology}
        nodeMap={nodeMap}
        zoneMap={zoneMap}
        badges={topology?.badges}
        t={t}
        onClose={() => setSelected(null)}
        onCopy={copyText}
        onFocusNode={handleFocusNode}
      />

      <div className={`toast${toast ? ' show' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ReactFlowProvider>
      <TopologyApp />
    </ReactFlowProvider>
  );
}

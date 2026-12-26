# nav-ui

[English](README.md) | [简体中文](README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![CI](https://github.com/Cricarvbnm/nav-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/Cricarvbnm/nav-ui/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Demo-GitHub%20Pages-success)](https://cricarvbnm.github.io/nav-ui/)
[![Nix Flake](https://img.shields.io/badge/Nix-Flake-5277C3?logo=nixos&logoColor=white)](flake.nix)

基于 **Vite**、**React Flow** 与 **ELK.js** 的 Homelab 服务拓扑导航页。只需一份带注释的 YAML 文件即可描述主机、网关、服务和依赖关系，自动生成正交避障的交互式架构图。

**[在线演示 →](https://cricarvbnm.github.io/nav-ui/)**

## 特性

- **YAML 配置驱动**：在支持注释的 `topology.yaml` 中统一维护 `meta`、`quickLinks`、`badges`、`edgeTypes`、`zones` 与 `edges`。
- **自动正交布线**：基于 `elkjs` 自动计算主机容器与服务节点位置，连线自动避障并带圆角，支持一键重排。
- **交互式浏览**：悬停或点击节点高亮直连依赖、按连线类型过滤图层、按 `/` 快速搜索名称/端口/地址，并在右侧抽屉查看出入向依赖。
- **纯静态零后端**：使用相对路径（`base: './'`）构建到 `dist/`，可直接托管在 Caddy、Nginx 或 GitHub Pages。
- **双语与主题**：内置中文 / 英文切换（支持 `meta.lang` 与浏览器语言自动识别）以及暗色 / 浅色主题切换。

## 快速开始

需要 Node.js >= 20 与 `pnpm`。

```bash
pnpm install
cp public/topology.example.zh-CN.yaml public/topology.yaml
# 按需编辑 public/topology.yaml
pnpm dev
```

检查与构建：

```bash
pnpm lint
pnpm format:check
pnpm test
pnpm build
```

## 配置说明

运行时应用会优先请求 `./topology.yaml`；若不存在或无法解析为 YAML，则自动回退到 `./topology.example.yaml`（方便本地开发与在线演示）。

最小示例：

```yaml
meta:
  title: 我的 Homelab
  lang: zh # 可选："en" 或 "zh"

badges:
  vpn:
    label: VPN
    tone: green # orange, green, blue, sky, purple, neutral

edgeTypes:
  service:
    label: 业务调用
    colorDark: '#34d399'
    colorLight: '#059669'

zones:
  - id: home
    title: 家庭服务器
    nodes:
      - id: web
        name: Caddy
        badge: vpn
        port: ':443'
        role: 反向代理
        url: https://home.example.ts.net
      - id: media
        name: Jellyfin
        badge: vpn
        port: ':8096'
        role: 媒体服务器

edges:
  - from: web
    to: media
    type: service
    label: 反代
```

完整字段说明（包括 `quickLinks`、`networks`、Zone 内嵌 `gateway` 以及自定义 `badges` 文案与色板）请直接查阅带中文注释的 [public/topology.example.zh-CN.yaml](public/topology.example.zh-CN.yaml)（英文版见 [public/topology.example.yaml](public/topology.example.yaml)）。

## 部署

### Caddy

托管 `dist/` 并放入你的 `topology.yaml`：

```caddyfile
nav.example.ts.net {
    root * /srv/nav-ui/dist
    file_server
}
```

可将 `topology.yaml` 直接放在 `/srv/nav-ui/dist/topology.yaml`，或单独存放并通过 `handle /topology.yaml` 路由。

### Nginx

```nginx
server {
    server_name nav.example.ts.net;
    root /srv/nav-ui/dist;
    index index.html;

    location /topology.yaml {
        add_header Cache-Control "no-store";
    }
}
```

### 静态同步更新

```bash
pnpm build
rsync -av --delete --exclude topology.yaml dist/ /srv/nav-ui/
```

### Nix Flake

直接构建静态产物：

```bash
nix build github:Cricarvbnm/nav-ui
```

或在你的 Flake 中通过 Overlay 引入：

```nix
inputs.nav-ui.url = "github:Cricarvbnm/nav-ui";
# overlays = [ inputs.nav-ui.overlays.default ];
# 之后直接使用 pkgs.nav-ui
```

### GitHub Pages

仓库已内置 [.github/workflows/pages.yml](.github/workflows/pages.yml)。Fork 后在 **Settings → Pages → Source** 中选择 **GitHub Actions**，每次推送到 `main` 即可自动构建并发布演示页。

## 许可证

[MIT](LICENSE)

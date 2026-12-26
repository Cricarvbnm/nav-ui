# nav-ui

[English](README.md) | [简体中文](README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![CI](https://github.com/Cricarvbnm/nav-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/Cricarvbnm/nav-ui/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Demo-GitHub%20Pages-success)](https://cricarvbnm.github.io/nav-ui/)
[![Nix Flake](https://img.shields.io/badge/Nix-Flake-5277C3?logo=nixos&logoColor=white)](flake.nix)

An interactive homelab service topology navigation UI built with **Vite**, **React Flow**, and **ELK.js**. Describe hosts, gateways, services, and dependencies in a single annotated YAML file and get an automatic orthogonal architecture diagram.

**[Live Demo →](https://cricarvbnm.github.io/nav-ui/)**

## Features

- **YAML-driven topology**: Configure `meta`, `quickLinks`, `badges`, `edgeTypes`, `zones`, and `edges` in a single comment-friendly `topology.yaml`.
- **Automatic orthogonal layout**: Compound host-and-service layout powered by `elkjs`, with obstacle-avoiding rounded orthogonal edges and one-click reset.
- **Interactive exploration**: Hover or click any node to highlight direct neighbors, filter by edge layer, search by name/port/endpoint (`/`), and inspect inbound/outbound dependencies in the detail drawer.
- **Zero-backend static bundle**: Builds to plain static files in `dist/` using relative paths (`base: './'`), ready for Caddy, Nginx, or GitHub Pages.
- **Bilingual & themed**: Built-in `en` / `zh` UI toggle (respects `meta.lang` and browser language) plus dark / light theme switching.

## Quick Start

Requires Node.js >= 20 and `pnpm`.

```bash
pnpm install
cp public/topology.example.yaml public/topology.yaml
# Edit public/topology.yaml with your own hosts and services
pnpm dev
```

Build and verify:

```bash
pnpm lint
pnpm format:check
pnpm test
pnpm build
```

## Configuration

At runtime, the app fetches `./topology.yaml` and falls back to `./topology.example.yaml` if unavailable (handy for local development and demos).

Minimal example:

```yaml
meta:
  title: My Homelab
  lang: en # optional: "en" or "zh"

badges:
  vpn:
    label: VPN
    tone: green # orange, green, blue, sky, purple, neutral

edgeTypes:
  service:
    label: Service
    colorDark: '#34d399'
    colorLight: '#059669'

zones:
  - id: home
    title: Home Server
    nodes:
      - id: web
        name: Caddy
        badge: vpn
        port: ':443'
        role: Reverse proxy
        url: https://home.example.ts.net
      - id: media
        name: Jellyfin
        badge: vpn
        port: ':8096'
        role: Media server

edges:
  - from: web
    to: media
    type: service
    label: proxy
```

See the fully annotated [public/topology.example.yaml](public/topology.example.yaml) (Chinese version: [public/topology.example.zh-CN.yaml](public/topology.example.zh-CN.yaml)) for the complete schema, including `quickLinks`, `networks`, embedded `gateway` bars, and custom `badges` tones.

## Deployment

### Caddy

Serve `dist/` and mount your private `topology.yaml` alongside it:

```caddyfile
nav.example.ts.net {
    root * /srv/nav-ui/dist
    file_server
}
```

Copy your `topology.yaml` into `/srv/nav-ui/dist/topology.yaml` (or keep it separate and add a `handle /topology.yaml` directive pointing to it).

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

### Static sync

```bash
pnpm build
rsync -av --delete --exclude topology.yaml dist/ /srv/nav-ui/
```

### Nix Flake

Build the static bundle directly:

```bash
nix build github:Cricarvbnm/nav-ui
```

Or consume via overlay in your flake:

```nix
inputs.nav-ui.url = "github:Cricarvbnm/nav-ui";
# overlays = [ inputs.nav-ui.overlays.default ];
# then use pkgs.nav-ui
```

### GitHub Pages

This repository includes [.github/workflows/pages.yml](.github/workflows/pages.yml). Enable **Settings → Pages → Source: GitHub Actions** in your fork to publish the demo automatically on every push to `main`.

## License

[MIT](LICENSE)

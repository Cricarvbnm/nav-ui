import { cpSync, existsSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');
const targetDir = process.env.NAV_DEPLOY_DIR || '/srv/nav';

if (!existsSync(distDir)) {
  console.error('dist/ not found. Run "pnpm run build" first.');
  process.exit(1);
}

mkdirSync(targetDir, { recursive: true });

// Remove legacy hand-rolled static files & stale assets while keeping runtime data
for (const stale of ['assets', 'app.js', 'style.css', 'topology.example.json']) {
  const p = join(targetDir, stale);
  if (existsSync(p)) {
    rmSync(p, { recursive: true, force: true });
    console.log(`removed stale: ${p}`);
  }
}

// Copy built static artifacts, preserving topology.json, README.md, and .git
for (const entry of readdirSync(distDir)) {
  if (entry === 'topology.example.json') continue;
  cpSync(join(distDir, entry), join(targetDir, entry), { recursive: true, force: true });
  console.log(`deployed: ${entry} -> ${join(targetDir, entry)}`);
}

console.log(`Deploy complete -> ${targetDir}`);

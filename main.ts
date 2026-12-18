// Nocturne Watch: The Amber Archive — static game & dossier packager for make.fun.
// Requires Node.js 22+ standard library only; packages offline game/ assets and
// verified Chromium screenshots into MAKEFUN_OUTPUT_DIR (defaulting to /output).

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const GAME_NAME = 'Nocturne Watch: The Amber Archive';
const PROJECT_DIR = resolve(fileURLToPath(new URL('.', import.meta.url)));
const TARGET_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const LIMITS: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

type AssetInventory = {
  count: number;
  totalBytes: number;
};

function walkStaticAssets(dirPath: string): AssetInventory {
  let count = 0;
  let totalBytes = 0;
  const stack: string[] = [dirPath];
  while (stack.length > 0) {
    const current = stack.pop()!;
    const items = readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const item of items) {
      const child = join(current, item.name);
      if (item.isSymbolicLink()) {
        throw new Error(`Symlink not permitted inside game bundle: ${child}`);
      }
      if (item.isDirectory()) {
        stack.push(child);
      } else if (item.isFile()) {
        count += 1;
        totalBytes += statSync(child).size;
      }
    }
  }
  return { count, totalBytes };
}

function verifyCapturedShots(shotFolder: string): Array<{ file: string; size: number }> {
  if (!existsSync(shotFolder)) {
    throw new Error(`Missing screenshots directory: ${shotFolder}`);
  }
  const verified: Array<{ file: string; size: number }> = [];
  const candidates = readdirSync(shotFolder).filter((f) => !f.startsWith('.')).sort();
  for (const file of candidates) {
    const absPath = join(shotFolder, file);
    const info = statSync(absPath);
    if (!info.isFile()) continue;
    const raw = readFileSync(absPath);
    const validJpg = raw.length > 3 && raw[0] === 0xff && raw[1] === 0xd8 && raw[2] === 0xff;
    const validPng = raw.length > 8 && raw[0] === 0x89 && raw[1] === 0x50 && raw[2] === 0x4e && raw[3] === 0x47;
    if (!validJpg && !validPng) {
      throw new Error(`Unsupported screenshot format for screenshots/${file}`);
    }
    if (info.size > LIMITS.screenshots.max_bytes) {
      throw new Error(`Screenshot screenshots/${file} exceeds ${LIMITS.screenshots.max_bytes} bytes (${info.size})`);
    }
    verified.push({ file, size: info.size });
  }
  if (verified.length < 3 || verified.length > LIMITS.screenshots.max) {
    throw new Error(`Expected 3..${LIMITS.screenshots.max} screenshots, found ${verified.length}`);
  }
  return verified;
}

function assembleSubmission(): void {
  const gameSource = join(PROJECT_DIR, 'game');
  const shotSource = join(PROJECT_DIR, 'screenshots');
  const entryHtml = join(gameSource, 'index.html');
  if (!existsSync(entryHtml)) {
    throw new Error(`Required static entry not found: ${entryHtml}`);
  }

  const gameDest = join(TARGET_DIR, 'game');
  const shotDest = join(TARGET_DIR, 'screenshots');
  mkdirSync(TARGET_DIR, { recursive: true });
  cpSync(gameSource, gameDest, { recursive: true });
  mkdirSync(shotDest, { recursive: true });
  cpSync(shotSource, shotDest, { recursive: true });

  const assets = walkStaticAssets(gameDest);
  const shots = verifyCapturedShots(shotDest);

  try {
    const payload = buildDossier(TARGET_DIR, LIMITS);
    const outJson = join(TARGET_DIR, 'dossier.json');
    writeFileSync(outJson, payload);
    const byteSize = Buffer.byteLength(payload, 'utf8');
    const shotDesc = shots.map((s) => `${s.file}=${(s.size / 1024).toFixed(1)}KiB`).join(', ');
    console.log(
      `${GAME_NAME}: wrote ${assets.count} static files (${assets.totalBytes} B), ` +
        `${shots.length} shots (${shotDesc}), dossier.json=${byteSize} B`,
    );
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`${GAME_NAME}: dossier validation failed: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

assembleSubmission();

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ENTRY_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const STEALTH_CAPS: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

interface TreeSummary {
  entries: number;
  bytes: number;
}

function inspectStaticGameTree(baseDir: string, currentDir = baseDir): TreeSummary {
  let entries = 0;
  let bytes = 0;
  for (const item of readdirSync(currentDir)) {
    const fullPath = join(currentDir, item);
    const stat = lstatSync(fullPath);
    if (stat.isSymbolicLink()) {
      throw new Error(`Refusing symlink inside game/: ${relative(baseDir, fullPath)}`);
    }
    entries += 1;
    if (stat.isDirectory()) {
      const child = inspectStaticGameTree(baseDir, fullPath);
      entries += child.entries;
      bytes += child.bytes;
    } else if (stat.isFile()) {
      bytes += stat.size;
    }
  }
  return { entries, bytes };
}

function isValidImageHeader(buf: Buffer): boolean {
  const isPng =
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47;
  const isJpeg = buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  return isPng || isJpeg;
}

function verifyScreenshots(dirPath: string): number {
  if (!existsSync(dirPath)) {
    throw new Error(`Missing screenshots directory: ${dirPath}`);
  }
  const allowedExt = new Set(['.png', '.jpg', '.jpeg']);
  const files = readdirSync(dirPath)
    .filter((name) => allowedExt.has(extname(name).toLowerCase()))
    .sort();
  if (files.length < 3 || files.length > 4) {
    throw new Error(`Expected 3 to 4 screenshots, found ${files.length}`);
  }
  for (const file of files) {
    const fullPath = join(dirPath, file);
    const raw = readFileSync(fullPath);
    if (raw.byteLength > 262_144) {
      throw new Error(`Screenshot ${file} exceeds 262,144 bytes (${raw.byteLength})`);
    }
    if (!isValidImageHeader(raw)) {
      throw new Error(`Screenshot ${file} does not have a valid PNG or JPEG signature`);
    }
  }
  return files.length;
}

function packageSubmission(): void {
  const sourceGame = join(ENTRY_ROOT, 'game');
  const sourceShots = join(ENTRY_ROOT, 'screenshots');
  const indexHtml = join(sourceGame, 'index.html');
  if (!existsSync(indexHtml)) {
    throw new Error('Cannot package entry: game/index.html is missing');
  }

  const gameSummary = inspectStaticGameTree(sourceGame);
  const shotCount = verifyScreenshots(sourceShots);

  mkdirSync(OUTPUT_DIR, { recursive: true });
  cpSync(sourceGame, join(OUTPUT_DIR, 'game'), { recursive: true, force: true });
  cpSync(sourceShots, join(OUTPUT_DIR, 'screenshots'), { recursive: true, force: true });

  const dossierBytes = buildDossier(OUTPUT_DIR, STEALTH_CAPS);
  const dossierPath = join(OUTPUT_DIR, 'dossier.json');
  writeFileSync(dossierPath, dossierBytes);

  console.log(
    `Packaged Nocturne Watch -> ${OUTPUT_DIR} (${gameSummary.entries} game entries, ${gameSummary.bytes} B, ${shotCount} screenshots, dossier ${dossierBytes.byteLength} B)`
  );
}

try {
  packageSubmission();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Dossier gate error [${err.code ?? 'invalid'}]: ${err.message}`);
  } else {
    console.error(err instanceof Error ? err.message : String(err));
  }
  process.exit(1);
}

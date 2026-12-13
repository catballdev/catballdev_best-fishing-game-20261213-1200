// Deterministic entrypoint for Lantern Tide (Node 22 standard library only).
// Copies static game files and screenshots into MAKEFUN_OUTPUT_DIR (or /output)
// and emits a byte-identical dossier.json via the vendored makefun-game library.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageDirectory(src: string, dest: string, required: boolean): void {
  if (!existsSync(src)) {
    if (required) {
      throw new Error(`Required directory missing: ${src}`);
    }
    mkdirSync(dest, { recursive: true });
    return;
  }
  rmSync(dest, { recursive: true, force: true });
  cpSync(src, dest, { recursive: true });
}

function main(): void {
  mkdirSync(outDir, { recursive: true });
  stageDirectory(join(repoRoot, 'game'), join(outDir, 'game'), true);
  stageDirectory(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), false);

  const dossierPath = join(outDir, 'dossier.json');
  rmSync(dossierPath, { force: true });

  try {
    const dossierBytes = buildDossier(outDir, caps);
    writeFileSync(dossierPath, dossierBytes);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Lantern Tide dossier rejected [${err.limit ?? 'rule'}]: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();

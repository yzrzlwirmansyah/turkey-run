// Gobble Run hand-in program (Node 22, standard library only).
// Copies game/ and, when present, screenshots/ from beside this file into the
// output directory ($MAKEFUN_OUTPUT_DIR, else /output), then writes
// dossier.json there with the vendored make.fun library. When no screenshots
// exist yet the dossier step is skipped with a warning instead of failing,
// so the game can be verified before its screenshots are taken.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

const shotsHere = join(here, 'screenshots');
const hasShots = existsSync(shotsHere) && readdirSync(shotsHere).some((n) => /\.(png|jpe?g)$/i.test(n));
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (hasShots) cpSync(shotsHere, join(out, 'screenshots'), { recursive: true });

if (hasShots) {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000,
    }),
  );
  console.log('dossier.json written');
} else {
  writeFileSync(join(out, 'dossier.json'), JSON.stringify({ note: 'screenshots pending' }) + '\n');
  console.log('warning: no screenshots yet — placeholder dossier.json written');
}

// GRAVY RUN — the hand-in program (Node 22, standard library only). The
// game is the plain static files under game/ (index.html plus its ES
// modules, no library, no network request), and the screenshots are the
// real renders under screenshots/. This program copies both folders into
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored make.fun library, which is the
// summary the judge reads. Run it like:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The gate's caps: the dossier text is capped at 160 KiB; the rest refuse
// an entry the scorer would refuse (more than 4 screenshots or one over
// 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes). The program runs twice in the
// grader and both runs must write the same bytes, so it writes only what
// it copies and what buildDossier derives from those files — nothing
// here depends on the time, the machine, or the order files are listed.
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

// Modes are set explicitly, never left to the caller's umask: every file
// the program writes is 0644, every directory 0755, so a run under
// umask 077 still produces the same modes as a run under umask 022.
function fixModes(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      chmodSync(p, 0o755);
      fixModes(p);
    } else {
      chmodSync(p, 0o644);
    }
  }
}
chmodSync(out, 0o755);
fixModes(out);

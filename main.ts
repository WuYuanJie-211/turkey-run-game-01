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
// The about file (game/src/0-about.js) states the two end screens and the
// perfect-run score for the judge; the hand-in is incomplete without it.
if (!existsSync(join(out, 'game', 'src', '0-about.js'))) {
  throw new Error('game/src/0-about.js is missing from the hand-in');
}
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

// The gate refuses a dossier over 1.5 MiB: fail the hand-in here instead
// of shipping one the scorer would refuse.
if (statSync(join(out, 'dossier.json')).size > 1572864) {
  throw new Error('dossier.json is over the 1.5 MiB gate cap');
}

// Modes are set explicitly, never left to the caller's umask: every file
// the program writes is 0644, every directory 0755, so a run under
// umask 077 still produces the same modes as a run under umask 022.
// Only the files and directories the program itself created are chmodded
// — the output directory itself belongs to the grader, not to this
// process, so chmodding it would fail with EPERM (only the owner may
// change a directory's mode) and must never be attempted.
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
fixModes(out);

// Hand in this entry: copy game/ and screenshots/ from beside this file
// into the output directory and write dossier.json there with the vendored
// make.fun library (buildDossier). Node 22, standard library only.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program writes only under the output directory, never next to itself:
// the grading sandbox mounts this repository read-only, so a write beside
// main.ts would exit 1 there while passing locally.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes;
// the rest refuse an entry the scorer would refuse, so a local run reports
// the same problems the gate would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const written = buildDossier(out, caps);
  // Build a second time before writing anything: the two builds must give
  // the same bytes, since the grader runs this program twice and compares
  // both runs' outputs. buildDossier returns a byte array, so compare the
  // bytes, not the object identities. (A build made after dossier.json
  // exists would see that file in the output directory, so the comparison
  // has to happen before the write.)
  const again = buildDossier(out, caps);
  if (!Buffer.from(written).equals(Buffer.from(again))) {
    console.error('main.ts: dossier is not deterministic across builds');
    process.exitCode = 1;
  } else {
    writeFileSync(join(out, 'dossier.json'), written);
    console.log(`wrote ${join(out, 'dossier.json')} (${written.length} bytes, deterministic)`);
  }
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(reportProblems(out));
  process.exitCode = 1;
}

/**
 * Every problem buildDossier could be refusing on, one line each, found by
 * walking game/ and screenshots/ directly: oversized files, too many files,
 * a missing index.html, a screenshot that is not a PNG or JPEG, and any
 * path a plain file tree should not hold (a symlink or a special file).
 */
function reportProblems(dir: string): string {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (path: string, rel: string) => {
    let items;
    try {
      items = readdirSync(path, { withFileTypes: true });
    } catch {
      problems.push(`dossier: ${rel || 'game/'} cannot be read`);
      return;
    }
    for (const item of items) {
      const childRel = rel ? `${rel}/${item.name}` : item.name;
      entries += 1;
      const child = join(path, item.name);
      const st = lstatSync(child);
      if (st.isDirectory()) walk(child, childRel);
      else if (st.isFile()) {
        bytes += st.size;
        if (Buffer.byteLength(childRel) > 1000) problems.push(`dossier cap: game/${childRel} is a path over 1000 bytes`);
      } else {
        problems.push(`dossier: game/${childRel} is a symbolic link or special file`);
      }
    }
  };
  if (!existsSync(gameDir)) problems.push('dossier: game/ is missing');
  else walk(gameDir, '');
  if (entries > 993) problems.push(`dossier cap: game/ has ${entries} files and directories (max 993)`);
  if (bytes > 50331648) problems.push(`dossier cap: game/ is ${bytes} bytes (max 50331648)`);
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('dossier: game/index.html is missing');
  else if (lstatSync(join(gameDir, 'index.html')).size > 1048576) problems.push('dossier cap: game/index.html is over 1 MiB');

  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('dossier: screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) problems.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const shotPath = join(shotsDir, name);
      const size = lstatSync(shotPath).size;
      if (size > 262144) problems.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`dossier: screenshots/${name}: bad name`);
      const head = readFileSync(shotPath).subarray(0, 8);
      if (!head.equals(pngHead) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  return problems.length ? problems.map((p) => `  ${p}`).join('\n') : '  (no further problem found by the local walk)';
}

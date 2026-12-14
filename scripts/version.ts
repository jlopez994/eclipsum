// Semver desde los Conventional Commits de main contados desde VERSION_BASE (como Onda y el launcher de Jak X).
// Uso (CI): tsx scripts/version.ts beta|estable → version=… y vc=… para $GITHUB_OUTPUT.
import { execFileSync } from 'node:child_process';

export const VERSION_BASE = 'chore: la versión empieza en la 1.0.0';
// El commit del template que deja cada release no es un cambio de la app.
const SIN_VERSION = /^chore\(rc\):/;

export function semver(messages: string[]): string {
  let [major, minor, patch] = [1, 0, 0];
  for (const m of messages) {
    const head = m.split('\n')[0];
    if (SIN_VERSION.test(head)) continue;
    if (/^\w+(\([^)]*\))?!:/.test(head) || /^BREAKING[ -]CHANGE:/m.test(m)) [major, minor, patch] = [major + 1, 0, 0];
    else if (/^feat(\([^)]*\))?:/.test(head)) [minor, patch] = [minor + 1, 0];
    else patch++;
  }
  return `${major}.${minor}.${patch}`;
}

// +1 en la estable: queda por encima de la beta del mismo commit, y la siguiente beta (más commits) por encima de ambas.
export function versionCode(commits: number, canal: 'beta' | 'estable'): number {
  return commits * 10 + (canal === 'beta' ? 0 : 1);
}

function main(canal: string) {
  if (canal !== 'beta' && canal !== 'estable') throw new Error(`canal «${canal}»: beta o estable`);
  const msgs = execFileSync('git', ['log', '--first-parent', '--reverse', '--format=%B%x1e', 'HEAD'], { encoding: 'utf8' })
    .split('\x1e').map((s) => s.trim()).filter(Boolean);
  const base = msgs.findIndex((m) => m.startsWith(VERSION_BASE));
  // Una versión mal calculada no debe publicarse como 1.0.0 en silencio.
  if (base < 0) throw new Error(`No encuentro el commit «${VERSION_BASE}» (${msgs.length} commits; ¿clon superficial?)`);
  const version = semver(msgs.slice(base + 1)) + (canal === 'beta' ? '-beta' : '');
  console.log(`version=${version}\nvc=${versionCode(msgs.length, canal)}`);
}

if (process.argv[1]?.endsWith('version.ts')) main(process.argv[2] ?? '');

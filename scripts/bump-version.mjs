#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

const bumpType = process.argv[2];
if (bumpType !== 'minor' && bumpType !== 'major') {
  console.error('Usage: node scripts/bump-version.mjs <minor|major> [--commit]');
  process.exit(1);
}

const shouldCommit = process.argv.includes('--commit');
const rootDir = resolve(import.meta.dirname, '..');
const pkgPath = resolve(rootDir, 'package.json');
const gradlePath = resolve(rootDir, 'apps/mobile/android/app/build.gradle');

const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
const [curMajor, curMinor] = (pkg.version || '1.0.0').split('.').map(Number);

const nextVersion = bumpType === 'major' ? `${curMajor + 1}.0.0` : `${curMajor}.${curMinor + 1}.0`;

// 1. Update package.json
pkg.version = nextVersion;
writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');

// 2. Update Android build.gradle (versionCode + 1, versionName = nextVersion)
let gradle = readFileSync(gradlePath, 'utf8');
const codeMatch = gradle.match(/versionCode\s+(\d+)/);
const nextCode = codeMatch ? Number(codeMatch[1]) + 1 : 1;
gradle = gradle
  .replace(/versionCode\s+\d+/, `versionCode ${nextCode}`)
  .replace(/versionName\s+"[^"]+"/, `versionName "${nextVersion}"`);
writeFileSync(gradlePath, gradle, 'utf8');

console.log(`Version bumped (${bumpType}): v${nextVersion} (Android versionCode ${nextCode})`);

if (shouldCommit) {
  execSync('git add package.json apps/mobile/android/app/build.gradle', {
    cwd: rootDir,
    stdio: 'inherit',
  });
  execSync(`git commit -m "chore(release): v${nextVersion}"`, {
    cwd: rootDir,
    stdio: 'inherit',
  });
  execSync(`git tag -a v${nextVersion} -m "Release v${nextVersion}"`, {
    cwd: rootDir,
    stdio: 'inherit',
  });
  console.log(`Created commit and tag v${nextVersion}. Push with: git push origin HEAD --tags`);
}

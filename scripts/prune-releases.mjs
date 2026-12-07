import { execFileSync } from 'node:child_process';
import { repository, tag, version } from './release-config.mjs';
import { checkTag, compareVersions, parseVersion } from './version.mjs';

const retainedCount = 3;
const apply = process.argv[2] === '--apply';
if (apply) {
  checkTag(version, process.env.GITHUB_REF_NAME);
  if (process.env.GITHUB_REPOSITORY !== repository || !process.env.GH_TOKEN) {
    throw new Error(`请在 ${repository} 的发布工作流中清理 Release`);
  }
}

/** @param {string[]} args */
function gh(args) {
  return execFileSync('gh', args, { encoding: 'utf8' }).trim();
}

const endpoint = `repos/${repository}/releases`;
/** @type {{ id: number, tag_name: string, draft: boolean, prerelease: boolean }[][]} */
const pages = JSON.parse(gh(['api', '--paginate', '--slurp', `${endpoint}?per_page=100`]));
const releases = pages.flat().flatMap(release => {
  if (release.draft || release.prerelease || !release.tag_name.startsWith('v')) return [];
  try {
    return [{ ...release, parsedVersion: parseVersion(release.tag_name.slice(1)) }];
  } catch {
    return [];
  }
}).sort((left, right) => compareVersions(right.parsedVersion, left.parsedVersion));

const kept = releases.slice(0, retainedCount);
const stale = releases.slice(retainedCount);
console.info(`[观鱼] 保留 Release：${kept.map(release => release.tag_name).join('、') || '无'}`);
console.info(`[观鱼] 待清理 Release：${stale.map(release => release.tag_name).join('、') || '无'}`);

if (apply && stale.length) {
  const latestTag = gh(['api', `${endpoint}/latest`, '--jq', '.tag_name']);
  if (latestTag !== tag || kept[0]?.tag_name !== tag) {
    console.info(`[观鱼] ${tag} 当前不是最新正式版，跳过清理`);
    process.exit(0);
  }
  for (const release of stale) {
    gh(['api', '--method', 'DELETE', `${endpoint}/${release.id}`]);
    console.info(`[观鱼] 已清理 Release：${release.tag_name}`);
  }
}

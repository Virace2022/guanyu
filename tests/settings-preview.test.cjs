const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function load(file, overrides = {}, cache = new Map()) {
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  const source = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(source, { exports, structuredClone, TextEncoder, TextDecoder, btoa, atob, require(name) {
    if (name in overrides) return overrides[name];
    return load(path.resolve(path.dirname(file), `${name}.ts`), overrides, cache);
  } }, { filename: file });
  return exports;
}

const { createSettings, settingsKey, defaults } = load(path.join(__dirname, '../src/config/settings.ts'));

test('新默认值不覆盖已保存关闭项，旧牌龄选择继承到聊天区', () => {
  const { settings, storage, events } = session();
  const { chatBadgeDays, ...backpack } = defaults.backpack;
  storage.setItem(settingsKey, JSON.stringify({ ...defaults, backpack: { ...backpack, badgeDays: false },
    playback: { ...defaults.playback, keepBackgroundVideo: false }, barrage: { ...defaults.barrage, fans: false },
    nativeShield: { ...defaults.nativeShield, allGift: false } }));
  const reopened = createSettings(storage, events);
  assert.equal(reopened.value.backpack.chatBadgeDays, false);
  assert.equal(reopened.value.playback.keepBackgroundVideo, false);
  assert.equal(reopened.value.barrage.fans, false);
  assert.equal(reopened.value.nativeShield.allGift, false);
  reopened.save({ ...reopened.value, backpack: { ...reopened.value.backpack, chatBadgeDays: true } });
  const saved = createSettings(storage, events);
  assert.equal(saved.value.backpack.badgeDays, false); assert.equal(saved.value.backpack.chatBadgeDays, true);
  settings.dispose(); reopened.dispose(); saved.dispose();
});

function session() {
  const values = new Map();
  const events = new EventTarget();
  let fail = false;
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem(key, value) { if (fail) throw new Error('空间不足'); values.set(key, value); },
  };
  const settings = createSettings(storage, events);
  return { settings, storage, events, fail() { fail = true; } };
}

test('写入后同步主题和页面整理，重新打开保留用户选择', () => {
  const { settings, storage, events } = session();
  const observed = [];
  const unsubscribe = settings.runtime.subscribe(value => {
    observed.push([value.theme, value.optimization.hideAds, value.team.showToolbar, storage.getItem(settingsKey)]);
  });
  settings.save({ ...settings.value, theme: 'dark',
    optimization: { ...settings.value.optimization, hideAds: false },
    team: { ...settings.value.team, showToolbar: false },
  });
  assert.deepEqual(observed.at(-1).slice(0, 3), ['dark', false, false]);
  assert.equal(JSON.parse(observed.at(-1)[3]).theme, 'dark');
  const reopened = createSettings(storage, events);
  assert.equal(reopened.value.theme, 'dark');
  assert.equal(reopened.value.optimization.hideAds, false);
  assert.equal(reopened.value.team.showToolbar, false);
  unsubscribe(); settings.dispose(); reopened.dispose();
});

test('写入失败时保留原有存储和生效值', () => {
  const { settings, storage, fail } = session();
  settings.save({ ...settings.value, theme: 'light' });
  const before = storage.getItem(settingsKey);
  fail();
  assert.throws(() => settings.save({ ...settings.value, theme: 'dark' }), /空间不足/);
  assert.equal(storage.getItem(settingsKey), before);
  assert.equal(settings.value.theme, 'light');
  assert.equal(settings.runtime.value.theme, 'light');
  settings.dispose();
});

test('跨页更新即时同步，后续修改保留另一页的选择', () => {
  const { settings, storage, events } = session();
  const observed = [];
  const unsubscribe = settings.subscribe(value => observed.push(value.theme));
  storage.setItem(settingsKey, JSON.stringify({ ...settings.value, theme: 'light', accentColor: '#2255aa' }));
  const event = new Event('storage');
  Object.defineProperty(event, 'key', { value: settingsKey });
  events.dispatchEvent(event);
  assert.deepEqual(observed, ['page', 'light']);
  assert.equal(settings.runtime.value.accentColor, '#2255aa');
  settings.save({ ...settings.value, debugLogs: true });
  const stored = JSON.parse(storage.getItem(settingsKey));
  assert.equal(stored.theme, 'light');
  assert.equal(stored.accentColor, '#2255aa');
  assert.equal(stored.debugLogs, true);
  unsubscribe(); settings.dispose();
});

test('旧分类入口定位到合并后的功能分区', () => {
  const { resolveSettingsTarget } = load(path.join(__dirname, '../src/ui/settings-types.ts'));
  for (const [legacy, section, anchor] of [
    ['sound', 'playback', 'guanyu-sound-section'],
    ['room', 'backpack', 'guanyu-room-section'],
  ]) {
    const result = resolveSettingsTarget(legacy);
    assert.equal(result.section, section);
    assert.equal(result.anchor, anchor);
  }
});

test('旧多屏配置回填显示方式，退役菜单项不影响其他项与存储', () => {
  const { settings, storage, events } = session();
  const { labelDisplay, ...multi } = defaults.multi;
  const raw = JSON.stringify({ ...defaults, multi, playerMenu: ['settings', 'replaceScreen', 'mirror'] });
  storage.setItem(settingsKey, raw);
  const reopened = createSettings(storage, events);
  assert.equal(reopened.error, '');
  assert.equal(reopened.value.multi.labelDisplay, 'always');
  assert.deepEqual(Array.from(reopened.value.playerMenu), ['settings', 'mirror']);
  assert.equal(storage.getItem(settingsKey), raw);
  const { readPlayerMenu } = load(path.join(__dirname, '../src/config/player-menu.ts'));
  assert.throws(() => readPlayerMenu(['settings', 'unknown-action']), /右键菜单配置无效/);
  settings.dispose(); reopened.dispose();
});

test('立即保存标签显示方式，保留其他多屏偏好', () => {
  const { settings, storage, events } = session();
  settings.save({ ...settings.value, multi: { ...settings.value.multi, centerLabels: false, useFollow: false, custom: [9999] } });
  settings.save({ ...settings.value, multi: { ...settings.value.multi, labelDisplay: 'avatar' } });
  assert.equal(settings.runtime.value.multi.labelDisplay, 'avatar');
  const reopened = createSettings(storage, events);
  assert.equal(reopened.value.multi.labelDisplay, 'avatar');
  assert.equal(reopened.value.multi.centerLabels, false);
  assert.equal(reopened.value.multi.useFollow, false);
  assert.deepEqual(Array.from(reopened.value.multi.custom), [9999]);
  settings.dispose(); reopened.dispose();
});

test('标签显示方式保存失败时维持原来的标签', () => {
  const { settings, storage, fail } = session();
  fail();
  assert.throws(() => settings.save({ ...settings.value, multi: { ...settings.value.multi, labelDisplay: 'hover' } }), /空间不足/);
  assert.equal(settings.value.multi.labelDisplay, 'always');
  assert.equal(settings.runtime.value.multi.labelDisplay, 'always');
  assert.equal(storage.getItem(settingsKey), null);
  settings.dispose();
});

test('49 个预览不确认，50 个及以上确认，取消不启动', async () => {
  for (const count of [49, 50, 51]) {
    for (const accept of [true, false]) {
      let prompts = 0, opened = false;
      const { toggleTeamPreview } = load(path.join(__dirname, '../src/ui/team-preview.ts'), {
        './confirm': { async confirmAction() { prompts++; return accept; } },
      });
      const team = {
        value: { source: { activity: 'real-activity', rooms: [{ id: '123' }] }, layout: {}, grouped: false, preview: false, previewMembers: false },
        previewCount: () => count,
        setPreview: enabled => { opened = enabled; },
      };
      await toggleTeamPreview(team, 'main', () => {});
      assert.equal(prompts, count < 50 ? 0 : 1);
      assert.equal(opened, count < 50 || accept);
    }
  }
});

const teamLayout = load(path.join(__dirname, '../src/features/team-live/layout.ts'));

test('旧名单补充队伍颜色，自定义颜色随分享保留且不修改原名单', () => {
  const legacy = { peopleTitle: '团长', people: [], teams: [
    { id: 'one', name: '红队', captains: ['7204164'], members: [] },
    { id: 'two', name: '蓝队', captains: [], members: ['12906996'] },
  ] };
  const upgraded = teamLayout.validateLayout(legacy);
  for (const team of upgraded.teams) assert.match(team.color, /^#[\da-f]{6}$/i);
  assert.notEqual(upgraded.teams[0].color, upgraded.teams[1].color);
  assert.equal(legacy.teams[0].color, undefined);
  upgraded.teams[1].color = '#3a71b9';
  const code = teamLayout.exportLayout(upgraded, 'page-59174', ['12906996', '7204164']);
  const imported = teamLayout.importLayout(code, 'page-59174', ['12906996', '7204164']);
  assert.equal(imported.teams[1].color, '#3a71b9');
  assert.deepEqual(imported.teams[1].members, legacy.teams[1].members);
});

test('旧版默认三列升级为自动，重新明确选择固定三列后保留', () => {
  const { settings, storage, events } = session();
  const { columnsMode, ...legacy } = defaults.team;
  storage.setItem(settingsKey, JSON.stringify({ ...defaults, team: { ...legacy, columns: 3 } }));
  const upgraded = createSettings(storage, events);
  assert.equal(upgraded.value.team.columns, 0);
  assert.equal(upgraded.value.team.columnsMode, 'auto');
  upgraded.save({ ...upgraded.value, team: { ...upgraded.value.team, columns: 3, columnsMode: 'fixed' } });
  const reopened = createSettings(storage, events);
  assert.equal(reopened.value.team.columns, 3);
  assert.equal(reopened.value.team.columnsMode, 'fixed');
  settings.dispose(); upgraded.dispose(); reopened.dispose();
});

test('按队伍数和人数编排：五人横排、六人两列、九人三列，多队多人纵排', () => {
  for (const [teamCount, memberCount, expectedMembers] of [[2, 5, 5], [2, 6, 2], [2, 9, 3], [6, 5, 1], [10, 10, 10]]) {
    const teams = Array.from({ length: teamCount }, (_, index) => ({ id: String(index), name: `队伍 ${index + 1}`, captains: [],
      members: Array.from({ length: memberCount }, (_, member) => String(member + 1)),
    }));
    const grid = teamLayout.teamGrid(teams, 1280);
    assert.deepEqual(Array.from(grid.members.values()), Array(teamCount).fill(expectedMembers));
    if (teamCount === 10) assert.equal(grid.columns, 1);
    else assert.ok(grid.columns > 1);
  }
});

test('无可预览队长的队伍直接展示队员，其他队伍仍优先队长', () => {
  const groups = teamLayout.previewGroups({ peopleTitle: '团长', people: [{ roomId: '100' }], teams: [
    { name: '无队长', captains: [], members: ['201', '202'] },
    { name: '当前房间任队长', captains: ['100'], members: ['301'] },
    { name: '正常队伍', captains: ['401'], members: ['402', '403'] },
  ] }, '100');
  assert.deepEqual(Array.from(groups, group => Array.from(group.initial)), [['100'], ['201', '202'], ['100', '301'], ['401']]);
  assert.deepEqual(Array.from(groups, group => Array.from(group.remaining)), [[], [], [], ['402', '403']]);
});

test('空队伍可保存但不占页面分组，列数跟随实际队伍数', () => {
  const layout = { peopleTitle: '团长', people: [], teams: [
    { id: 'one', name: '队伍 1', captains: [], members: ['12906996'] },
    { id: 'two', name: '队伍 2', captains: [], members: ['7204164'] },
    { id: 'empty', name: '队伍 3', captains: [], members: [] },
  ] };
  const saved = teamLayout.validateLayout(layout);
  assert.equal(saved.teams.length, 3);
  assert.deepEqual(Array.from(teamLayout.visibleTeams(saved), team => team.name), ['队伍 1', '队伍 2']);
  assert.equal(teamLayout.teamColumns(2, 1400, 4), 2);
  assert.equal(teamLayout.teamColumns(3, 1400, 4), 3);
  assert.equal(teamLayout.teamColumns(2, 1400), 2);
  assert.equal(teamLayout.teamColumns(3, 500), 2);
});

test('自定义嘉宾随名单分享保留，活动本身的成员集合不改变', () => {
  const layout = { peopleTitle: '团长', people: [
    { id: 'guest', roomId: '71415', name: '嘉宾', label: '特邀嘉宾' },
  ], teams: [], customRooms: [
    { id: '71415', name: '嘉宾', avatar: 'https://apic.douyucdn.cn/guest.jpg', live: false },
  ] };
  const code = teamLayout.exportLayout(layout, 'page-59174', ['12906996', '7204164']);
  const imported = teamLayout.importLayout(code, 'page-59174', ['12906996', '7204164']);
  assert.deepEqual(imported.customRooms, layout.customRooms);
  assert.equal(imported.people[0].label, '特邀嘉宾');
  const rooms = teamLayout.layoutRooms(imported, [{ id: '12906996', name: '优优or', avatar: '', live: false }]);
  assert.deepEqual(Array.from(rooms, room => room.id), ['12906996', '71415']);
  const officialGuest = { id: '71415', name: '官方最新昵称', avatar: '', live: true };
  const refreshed = teamLayout.layoutRooms(imported, [officialGuest]);
  assert.equal(refreshed.length, 1);
  assert.equal(refreshed[0].name, '官方最新昵称');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const base = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function createHarness() {
  const modules = Object.create(null);
  const listeners = new Map();
  let chat = [];
  const modEntries = [
    {
      comment: '【蓝灯·总控】全员人设重构总览（V1.0）',
      constant: true,
      disable: false,
      content: '总览目录：克莱恩、奥黛丽、阿蒙、邓恩',
      key: [],
    },
    {
      comment: '【Pro】阿蒙',
      constant: false,
      disable: false,
      order: 10,
      key: ['阿蒙', '时天使'],
      content: `<Character_Amon>
<%_ var _rawT = String((typeof getvar === 'function' ? (getvar('world_data.当前时间纪元') || '') : '') || '第五纪1349年1月');
    var _tm = _rawT.match(/(\\d{1,4})年(?:\\s*(\\d{1,2})月)?/);
    var _ym = (_tm ? Number(_tm[1]) : 1349) * 100 + Number((_tm && _tm[2]) || 1); _%>
<%_ if (_ym < 135001) { _%>
当前阶段: 廷根暗中游走时期（1349年）
<%_ } else { _%>
当前阶段: 神弃之地时期（1350年后）
<%_ } _%>
</Character_Amon>`,
    },
    {
      comment: '【Pro】克莱恩·莫雷蒂',
      constant: false,
      disable: false,
      order: 20,
      key: ['克莱恩', '周明瑞'],
      content: '<Character_Klein>克莱恩档案</Character_Klein>',
    },
  ];
  let boundAdditional = [];
  const host = {
    getCharWorldbookNames: async () => ({ primary: '1源堡', additional: boundAdditional }),
    getWorldbookNames: async () => ['1源堡', '【MOD】更好的原著人物人设 by imusA'],
    getWorldbook: async name => (name.includes('更好的原著人物人设') ? modEntries : []),
  };
  modules['cryptLord.hostApi'] = host;
  modules['cryptLord.afterNativeHost'] = {
    getHost: () => ({ window: { SillyTavern: { getContext: () => ({ chat }) } } }),
    tavernEvents: () => ({}),
    bindEvent: () => ({ stop() {} }),
  };
  const context = {
    structuredClone,
    cryptLord: {
      __stage1Modules: modules,
      contract: {
        initializeGlobal(key, api) { modules[key] = api; },
        releaseGlobal(key) { delete modules[key]; },
        async waitGlobalInitialized(key) { return modules[key]; },
      },
    },
  };
  context.window = context;
  return {
    modules,
    context,
    setChat: next => { chat = next; },
    setBoundAdditional: next => { boundAdditional = next; },
  };
}

test('人物人设 MOD 按需触发：跳过蓝灯总控、忽略背景表格、精确求值 EJS 时间轴与防重注入', async () => {
  const { modules, context, setChat, setBoundAdditional } = createHarness();
  vm.runInNewContext(await readFile(path.join(base, 'public/guimizhizhu_ui/core/persona-mod-injector.js'), 'utf8'), context);
  const api = modules['cryptLord.personaModInjector'];

  // 上一楼正文只有阿蒙，但 <UpdateVariable>/<已登场角色> 里有克莱恩
  setChat([
    {
      is_user: false,
      mes: '<gametxt>阿蒙推了推右眼的单片眼镜。</gametxt><已登场角色>克莱恩·莫雷蒂</已登场角色><世界线同步报告>克莱恩在廷根</世界线同步报告>',
      variables: [{ world_data: { 当前时间纪元: '第五纪1349年7月27日星期五 15:00' } }],
    },
    {
      is_user: true,
      mes: '我把硬币立在茶几上看向阿蒙。',
    },
  ]);

  const p1349 = await api.promptFor('normal');
  assert.ok(p1349);
  assert.equal(p1349.should_scan, false);
  assert.match(p1349.content, /廷根暗中游走时期（1349年）/);
  assert.doesNotMatch(p1349.content, /神弃之地时期/);
  assert.doesNotMatch(p1349.content, /克莱恩档案/);
  assert.doesNotMatch(p1349.content, /总览目录/);

  // 推进到 1351 年，EJS 时间轴应切换到神弃之地时期
  setChat([
    {
      is_user: false,
      mes: '<gametxt>阿蒙站在钟楼阴影里。</gametxt>',
      variables: [{ world_data: { 当前时间纪元: '第五纪1351年3月10日星期一 10:00' } }],
    },
  ]);
  const p1351 = await api.promptFor('normal');
  assert.ok(p1351);
  assert.match(p1351.content, /神弃之地时期（1350年后）/);
  assert.doesNotMatch(p1351.content, /廷根暗中游走时期/);

  // 若用户在酒馆里已原生绑定该 MOD，则脚本跳过注入避免重复发送
  setBoundAdditional(['【MOD】更好的原著人物人设 by imusA']);
  assert.equal(await api.promptFor('normal'), null);

  api.dispose();
});

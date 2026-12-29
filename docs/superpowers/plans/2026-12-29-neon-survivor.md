# Neon Survivor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 手机竖屏 H5 割草生存游戏，5 分钟一局，霓虹风，部署上线。

**Architecture:** 原生 ES Modules，无构建。纯逻辑模块（数值、刷怪、技能、碰撞）与渲染/DOM 分离，纯逻辑用 `node --test` 单测。世界坐标无限平面，相机跟随玩家；固定逻辑单位：屏幕短边 = 400 单位。

**Tech Stack:** HTML5 Canvas 2D, Web Audio API, Pointer Events, localStorage, Service Worker；测试 Node.js LTS (`node:test`)，仅开发用。

**Spec:** `docs/superpowers/specs/2026-12-29-neon-survivor-design.md`

## Global Constraints
- 运行时零第三方依赖；所有路径相对，可部署在子路径（GitHub Pages）
- 竖屏；`devicePixelRatio` 上限 2
- `GAME_DURATION = 300` 秒；Boss 出现于 60/120/180/240 秒
- 敌人同屏上限 `MAX_ENEMIES = 300`
- 所有 UI 文案简体中文

## Review Focus
1. 切后台/锁屏后回来：`dt` 必须夹到 ≤ 0.05s，且 `visibilitychange` 隐藏时自动暂停 —— Task 1 测 `clampDt`
2. 多指触摸：只跟踪第一个 pointerId，第二指不改变摇杆 —— Task 1 测 `Joystick`
3. localStorage 不可用（隐私模式/微信）：读写不抛异常，回退内存 —— Task 5 测 `storage`
4. 敌人过多掉帧：超过上限不再生成；子弹/粒子用对象池 —— Task 2、6 测
5. 音频需用户手势解锁（iOS/微信）：首次触摸时 `resume()` AudioContext，失败静默 —— Task 6

---

### Task 1: 脚手架、游戏循环、浮动摇杆与玩家移动
**Files:** Create `index.html`, `style.css`, `src/main.js`, `src/config.js`, `src/math.js`, `src/input.js`, `src/player.js`, `tests/input.test.js`, `tests/math.test.js`, `package.json`(仅 `"type":"module"` 与 `"test":"node --test tests/"`)

**Interfaces — Produces:**
- `math.js`: `clampDt(dt:number):number`(上限 0.05), `len(x,y)`, `norm(x,y)->{x,y}`, `dist2(a,b)`, `mulberry32(seed)->()=>number`
- `input.js`: `class Joystick{ down(id,x,y); move(id,x,y); up(id); get vector():{x,y} /*长度≤1*/; active:boolean }`，半径 `JOY_RADIUS=60` 像素
- `player.js`: `createPlayer()->{x,y,hp:100,maxHp:100,speed:200,r:12,...stats}`, `updatePlayer(p, joyVec, dt)`
- `main.js`: `state = {phase:'menu'|'playing'|'levelup'|'paused'|'over', time, player, enemies, bullets, gems, kills, level, xp}`

- [ ] 先装 Node LTS（`winget install OpenJS.NodeJS.LTS`），`git init`
- [ ] 测试：`clampDt(1)===0.05`；`Joystick` 拖动 120px 时 `vector` 长度为 1；第二个 pointerId 的 move 不影响 vector；up 后 vector 为 0
- [ ] 实现并通过；`index.html` 打开可见玩家随手指移动、暗色网格背景随相机滚动
- [ ] Commit `feat: scaffold, loop, joystick`

### Task 2: 敌人、刷怪、碰撞、自动射击、受伤死亡
**Files:** Create `src/enemies.js`, `src/spawner.js`, `src/collision.js`, `src/bullets.js`, `src/pool.js`, tests 同名

**Interfaces — Produces:**
- `ENEMY_TYPES = { tri:{hp:8,speed:120,dmg:10,r:10,xp:1}, sq:{hp:30,speed:60,dmg:15,r:14,xp:3}, hex:{hp:20,speed:80,dmg:12,r:13,xp:2,splitInto:'tri',splitCount:2} }`，hp 随时间乘 `1 + t/120`
- `spawnIntervalAt(t)=max(0.12, 0.9 - t*0.0026)`；`pickEnemyType(t, rng)`：t<30 只出 tri，t≥30 加 sq，t≥90 加 hex
- `spawnPositionAround(px,py,viewW,viewH,rng)`：屏幕外 40 单位环带
- `class SpatialHash{constructor(cell=64); clear(); insert(e); query(x,y,r)->e[]}`
- `class Pool{constructor(factory); get(); release(o); active:o[]}`
- 自动射击：每 `fireCooldown`(初始 0.5s) 向最近敌人发 `projectiles` 发（初始 1，扇形 10° 间隔），速度 500，伤害 `damage`(初始 10)，`pierce` 初始 0
- 玩家受击无敌 0.5s

- [ ] 测试：`spawnIntervalAt(0)=0.9`、`(300)=0.12`；t=10 只返回 tri；`SpatialHash.query` 找到范围内、排除范围外；hex 死亡产生 2 个 tri；敌人数达 `MAX_ENEMIES` 时 spawner 不再生成；`Pool` release 后 get 复用同一对象
- [ ] 实现并通过；手机上可打怪、被撞掉血、血尽 `phase='over'`
- [ ] Commit `feat: enemies, spawning, combat`

### Task 3: 经验晶体、升级与技能
**Files:** Create `src/gems.js`, `src/skills.js`, `src/ui.js`(升级三选一 DOM 覆盖层), tests

**Interfaces — Produces:**
- `xpToNext(level)=floor(5*level**1.3)`；晶体在 `magnet`(初始 60) 半径内飞向玩家
- `SKILLS`（id/名称/max/效果）：`multishot` 多重弹 +1 弹 /5；`rapid` 急速 冷却×0.88 /5；`power` 强化 伤害×1.25 /5；`pierce` 穿透 +1 /3；`orbit` 环绕光刃 +1 刃 /5；`chain` 闪电链 /5；`laser` 激光 /5；`swift` 疾行 速度×1.1 /3；`magnet` 磁吸 半径×1.3 /3；`regen` 再生 +0.5hp/s /3；`vital` 护盾 maxHp+20 并回满 /3
- `rollChoices(owned:{[id]:lvl}, rng, n=3)->id[]`：不重复、不含满级；可选不足 n 时返回剩余全部，全满级返回 `['heal']`(回 30hp)
- `applySkill(player, id)`
- 升级时 `phase='levelup'` 暂停逻辑

- [ ] 测试：`xpToNext(1)=5`；`rollChoices` 无重复、排除满级、全满返回 `['heal']`；`applySkill(p,'rapid')` 冷却变为 0.44；`vital` 使 maxHp=120 且 hp=120
- [ ] 实现并通过 → Commit `feat: xp, level up, skills`

### Task 4: 特殊武器（环绕光刃、闪电链、激光）
**Files:** Create `src/weapons.js`, `tests/weapons.test.js`

**Interfaces:** Consumes `SpatialHash`, `player.skills`。Produces `updateWeapons(state, dt, rng)`；`chainTargets(origin, enemies, count, range=150)->enemy[]`（从最近开始依次跳到距上一目标最近且未命中者）
- 光刃：半径 70，角速度 3 rad/s，伤害 8，同一敌人 0.3s 内只伤一次
- 闪电链：每 1.5s，跳 `2+lvl` 个，伤害 12×lvl
- 激光：每 3s，朝移动方向贯穿 600 单位，宽 16，伤害 25×lvl，持续 0.25s

- [ ] 测试：`chainTargets` 不重复命中、超出 range 停止、敌人为空返回 []
- [ ] 实现并通过 → Commit `feat: special weapons`

### Task 5: Boss、通关、结算、最高分、分享海报、菜单
**Files:** Create `src/boss.js`, `src/storage.js`, `src/poster.js`, `src/format.js`, tests；Modify `src/ui.js`, `src/main.js`

**Interfaces — Produces:**
- Boss：`hp = 400 * minute`，r 40，速度 70，每 3s 环形弹幕 12 发；击杀掉 20 晶体
- `formatTime(sec)->'m:ss'`
- `storage.js`: `loadBest()->{time,kills}|null`, `saveBest(r)`；异常时回退内存
- `isBetter(a,b)`：time 优先，再比 kills
- `makePoster(result)->Promise<string /*dataURL*/>`：1080×1920 霓虹海报，含标题、存活时间、击杀、等级、"通关/阵亡"、最高分标记
- 结算页：显示海报 `<img>`（提示"长按保存图片"）+ "再来一局"
- 开始菜单：标题、最高分、"点击开始"；暂停按钮

- [ ] 测试：`formatTime(65)='1:05'`、`(300)='5:00'`；storage 在 `localStorage.setItem` 抛错时不抛且 `loadBest` 返回刚存的值；`isBetter`；t≥300 时 phase→'over' 且 `win=true`
- [ ] 实现并通过 → Commit `feat: boss, results, poster`

### Task 6: 霓虹特效、音效、PWA、性能
**Files:** Create `src/render.js`(从 main 拆出), `src/particles.js`, `src/audio.js`, `manifest.webmanifest`, `sw.js`, `icons/icon.svg`, `icons/icon-192.png`, `icons/icon-512.png`

- 发光：`shadowBlur` 仅用于玩家/Boss/少量；普通敌人用双描边模拟发光（性能）
- 粒子：对象池，上限 600；击杀爆炸 8 粒，受击震屏 0.15s
- 音效：射击、命中、爆炸、升级、受伤、Boss 警报，全部 OscillatorNode 合成，射击音节流 ≥ 60ms；首次 pointerdown 解锁
- Service Worker 缓存全部静态文件（cache 名带版本号）

- [ ] 测试：粒子池超过 600 不再新增
- [ ] 浏览器 4 分钟以上满屏时帧率检查（DevTools 手机模拟 + CPU 4x 降速 ≥ 50fps）
- [ ] Commit `feat: neon fx, audio, pwa`

### Task 7: 部署与真机验证
- [ ] 跟用户确认平台（Netlify / GitHub Pages），用户登录账号
- [ ] 部署，取得 https 链接
- [ ] 浏览器子代理以手机视口打开链接，完成一局，截图确认
- [ ] 把链接和二维码交给用户

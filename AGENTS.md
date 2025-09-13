0. 总则（必须遵守）

单一职责：每个文件只做一件事；超过 ~200 行或职责多于 1 个时，强制拆分。

可组合：模块按“积木”思路设计——纯输入 → 纯输出。内部状态最小化，副作用可控。

严格分层：业务层（business）、逻辑/域层（logic/engine）、渲染层（render）与资源层（assets/config）互不跨层引用（仅允许自上而下通过接口调用或事件通信）。

禁止快捷耦合：不可在业务层直接 import 渲染层；不可在渲染层访问业务数据结构；跨层必须走接口或事件总线。

Spine 3.8 仅用官方 API：严禁第三方库或自写替代实现；不在引擎外部重写骨骼/时间线/混合/遮罩等。

无魔法路径：所有路径相对、显式；禁止硬编码绝对路径或环境相关路径。

可测试：每个模块需具可测入口（纯函数或接口），并有最少一个单测/模拟集成测试或手动验证清单。

1. 目录结构与边界
/assets/                     # 静态资源（只读）
/config/                     # 配置（CSV/JSON/TOML 等），只读
/docs/                       # 设计、流程与运行手册

/src/
  core/                      # 基础设施（事件总线、DI、日志、时间、调度器）
    event-bus.js
    scheduler.js
    logger.js
    types.js

  engine/                    # “逻辑/域层”（与渲染解耦）
    ecs/                     # 实体组件系统（可选）
    pathfinding/             # 寻路
    combat/                  # 伤害计算、弹道、状态
    physics/                 # 计算层：碰撞/弹道/几何（与渲染解耦）
      collision-world.js     # 敌人/投射物注册、固定步长推进、命中派发
      projectiles/           # 线性/抛物/导引等弹道（纯 world 计算）
      colliders/             # 敌人/单位碰撞几何的数据结构与算法（仅消费 DTO）
    wave/                    # 敌潮/生成器
    tower/                   # 塔/塔技能/升级
    economy/                 # 经济（金币、掉落）
    rules/                   # 全局规则（冷却/范围/触发器）
    interfaces/              # 暴露给上层/外部系统的接口与数据结构

  render/                    # “渲染层”（Canvas/WebGL/Spine）
    spine/                   # 仅封装官方 Spine 3.8 API 的适配器
      loader.js              # TextureAtlas/SkeletonJson 加载与缓存
      player.js              # AnimationState 的安全封装（play/queue/mix）
      renderer.js            # SkeletonRenderer / Batch / TwoColorTint 等
    fx/                      # 粒子/屏幕后期（非 Spine）
    canvas/                  # 画布创建/像素比例/视口
    scenegraph/              # Scene/Layer/Node 轻量场景树（无业务逻辑）
    overlay/                 # （可选）调试：碰撞多边形/子弹轨迹线框

  integration/               # “桥接层/适配层”，解耦业务与渲染
    spine-adapter.js         # 将 engine 的数据投影到 render.spine
    spine-collider-adapter.js# ★唯一允许读取 Spine Skeleton 并导出命中几何 DTO 的地方
    view-controller.js       # 视图控制编排：摄像机、层级、UI/场景绑定
    mappers/                 # DTO <-> ViewModel 转换

  business/                  # “业务层”（关卡脚本、UI 流程、任务/引导）
    level/                   # 关卡装配（载入地图、敌潮、胜负条件）
    ui/                      # 菜单/面板/按钮逻辑（无渲染细节）
    states/                  # 游戏状态机（主菜单、战斗、暂停、结算）
    services/                # 存档/成就/远程配置（可选）

  app/                       # 入口与启动线
    bootstrap.js             # 加载顺序、依赖注入、全局单例最小化
    main.js                  # 启动、绑定事件、进入主状态

1.1 引用规则（硬性）

允许方向：business → integration → engine/render → core（只许向下；禁止反向）。

禁止：business → render 直接 import；render → engine 直接 import；任何层跨越上/下两层直连。

跨层通信：

使用 core/event-bus.js（发布-订阅）或 integration/* 的显式接口；

所有事件名与 Payload 在 core/types.js 声明并复用。
+【新增】碰撞几何访问约束：
+  - engine/physics/** 不得直接依赖或读取任何 Spine/Skeleton/Slot/Attachment 对象。
+  - 与 Spine 运行时相关的几何抽取，仅允许在 integration/spine-collider-adapter.js 中调用官方 API，
+    并产出稳定的 DTO（如 {enemyId, hitPolygon:[{x,y}], hitPoint:{x,y}, radiusWorld:number}）。
+  - engine/physics/** 仅消费上述 DTO 做几何计算；渲染层级、像素合成结果不得影响碰撞。

2. Spine 3.8（官方 API 约束）
2.1 版本固定

仅使用 Spine 3.8 官方 WebGL 运行时（spine-webgl.js 对应 3.8）。资源必须来自 Spine 3.8 导出。

2.2 允许使用的官方 API（示例，不限于此）

spine.TextureAtlas / spine.AtlasAttachmentLoader

spine.SkeletonJson / spine.SkeletonBinary

spine.Skeleton / spine.AnimationStateData / spine.AnimationState

spine.webgl.ManagedWebGLRenderingContext

spine.webgl.SkeletonRenderer / spine.webgl.PolygonBatcher

spine.BlendMode / spine.Attachment / spine.SlotData 等数据结构

2.3 禁止事项

禁止任何第三方替代/包装库（例如私造混合、IK 求解器替换、时间线改写）。

禁止绕过 AnimationState 自行拼接关键帧/时间线。

禁止在非 <canvas> 元素上调用 getContext；创建/销毁/恢复上下文必须在 render/canvas 内集中处理。

禁止在引擎层读取/写入 Spine 的内部渲染对象；业务层更不允许触碰。

+ - 禁止基于最终合成帧的像素/alpha 命中检测（readPixels/getImageData 等）。

+ - 禁止让渲染层级/遮罩/混合影响命中判定；命中只能由 engine/physics 几何计算决定。

2.4 Spine 适配器规范（仅在 render/spine/*）

示例：render/spine/player.js

统一控制播放：play(name, loop=false), queue(name, delay=0), setMix(from, to, duration)，对外只暴露这些高层方法；内部使用 AnimationState。

// 仅示意（不可越层访问业务数据）
export class SpinePlayer {
  constructor({ gl, skeleton, premultipliedAlpha = true }) {
    this.stateData = new spine.AnimationStateData(skeleton.data);
    this.state = new spine.AnimationState(this.stateData);
    this.renderer = new spine.webgl.SkeletonRenderer(gl);
    this.renderer.premultipliedAlpha = premultipliedAlpha;
    this.skeleton = skeleton;
  }
  setMix(from, to, duration) { this.stateData.setMix(from, to, duration); }
  play(anim, loop = false)   { this.state.setAnimation(0, anim, loop); }
  queue(anim, delay = 0)     { this.state.addAnimation(0, anim, false, delay); }
  update(dt)                 { this.state.update(dt); this.state.apply(this.skeleton); this.skeleton.updateWorldTransform(); }
  draw(batch)                { this.renderer.draw(this.skeleton, batch); }
}

+2.5 Spine 碰撞适配器（仅在 integration/spine-collider-adapter.js）
+  - 目的：把 Spine Skeleton 的命中几何转换为 engine 可消费的 DTO。
+  - 允许使用的官方 API：BoundingBoxAttachment.computeWorldVertices、Slot.getAttachment、Bone.worldX/worldY。
+  - 命名/匹配：优先识别名或槽名包含 hit/hurt（大小写均可）的 BoundingBoxAttachment；无多边形则尝试 hit/hurt 骨骼点；再退回中心点。
+  - 输出：每帧（或脏标记触发时）产出 { enemyId, hitPolygon?: Point[], hitPoint: Point, radiusWorld?: number }。
+  - 严禁：在该模块之外读取 Skeleton 内部对象；在 engine/physics/** 中直接触碰 Spine 对象。

3. 积木式最小模块（拆分标准）
3.1 文件功能最小化

单一导出：每文件首选单导出（函数或类）。

依赖向下：只依赖更底层或同层的小模块；若发现“横向耦合”，抽公共模块到更低层。

公共协议：跨模块结构统一放在 engine/interfaces/ 与 core/types.js。

3.2 典型拆分

塔逻辑：engine/tower/tower-core.js（范围、攻速、指向策略）

目标选择：engine/targeting/closest-first.js、engine/targeting/first-in-line.js（纯函数）

弹道：engine/combat/projectile-linear.js、engine/combat/projectile-arc.js（纯计算）

寻路：engine/pathfinding/grid.js（数据结构） + engine/pathfinding/astar.js

波次：engine/wave/spawner.js（时间轴/曲线）

渲染投影：integration/spine-adapter.js（将 engine 的状态映射到 SpinePlayer）

+3.3 计算层/碰撞层（engine/physics/**）
+  目的：把所有“命中/弹道/几何”从渲染层完全解耦，稳定、可测、与层级无关。
+  约束：
+   - 只消费 integration/spine-collider-adapter.js 产出的 DTO，不得读取 Spine 对象。
+   - 命中采用几何计算：线段（prev→pos）VS 多边形（优先）/圆（退化）；禁止像素/alpha 判定。
+   - 单位一律使用 world；速度以 world/秒；进入任何推进逻辑前先将 dt 归一（毫秒→秒，0→1/60）。
+  发射规则（固定弹道）：
+   - 发射帧从主角 shoot 点到目标命中点（优先 hit/hurt 骨骼；否则多边形质心/中心）取方向与距离；
+   - 子弹沿该方向匀速推进，maxTravel = 发射帧的距离，不追踪。
+  事件：
+   - 接收：BATTLE/PROJECTILE_SPAWN（from, to|dir+maxTravel, arrowId, damage）
+   - 派发：BATTLE/HIT（attackerId, targetId, damage），BATTLE/PROJECTILE_DESPAWN（reason）

4. 依赖与跨层通信
4.1 事件总线（推荐）

事件集中在 core/event-bus.js，约定：GAME/、BATTLE/、UI/ 前缀。

事件 Payload 在 core/types.js 定义 Type（或 JSDoc/TS interface）。

示例

// core/types.js
/**
 * @typedef {Object} BattleHitEvent
 * @property {string} attackerId
 * @property {string} targetId
 * @property {number} damage
 */

// business/level/level-runtime.js
eventBus.emit('BATTLE/HIT', /** @type {BattleHitEvent} */({ attackerId, targetId, damage }))

+/**
+ * @typedef {Object} ProjectileSpawnEvent
+ * @property {{x:number,y:number}} from
+ * @property {{x:number,y:number}} [to]           // 固定弹道首选；与 dir+maxTravel 互斥
+ * @property {{vx:number,vy:number}} [dir]        // 备选
+ * @property {number} [maxTravel]                 // world 距离
+ * @property {string} arrowId
+ * @property {string} attackerId
+ * @property {number} damage
+ */
+/**
+ * @typedef {Object} ProjectileDespawnEvent
+ * @property {'hit'|'range'|'invalid'} reason
+ * @property {string} [targetId]
+ */

4.2 接口适配（integration）

唯一允许把 engine → render 的数据做映射/序列化的地方。

只暴露稳定接口（DTO），杜绝把引擎内部对象直接泄露到渲染层。

5. 代码风格与质量门槛
5.1 统一规范

JS/TS：ESLint + Prettier（单引号、无分号、2 空格）。

函数**< 80 行**，文件**< 200 行**，超过即拆。

命名：模块用名词，函数用动宾（spawnWave、applyDamage），常量大写蛇形。

5.2 模块边界的工具化约束（建议加入仓库）

.eslintrc.js（关键片段）

rules: {
  'import/no-restricted-paths': ['error', {
    zones: [
      { target: './src/business', from: './src/render'   }, // 禁 business <- render
      { target: './src/business', from: './src/engine'   }, // 业务不能直接碰逻辑？（可选：仅通过 integration）
      { target: './src/render',   from: './src/engine'   }, // 禁 render <- engine
      { target: './src/engine',   from: './src/render'   }, // 禁 engine <- render
      { target: './src',          from: './assets'       }, // 仅 bootstraper 负责加载静态资源路径
    ],
  }],
}


package.json 脚本（示例）

{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "lint": "eslint src --ext .js,.ts",
    "test": "vitest run",
    "check": "npm run lint && npm run test"
  }
}

6. 运行时策略与资源
6.1 Canvas/WebGL 规范

仅在 render/canvas/* 里创建 <canvas> 并获取上下文：

const gl = canvas.getContext('webgl2', cfg) || canvas.getContext('webgl', cfg);


若 canvas 不是 HTMLCanvasElement，禁止调用并先修复创建/挂载流程。

尺寸与 DPR 在 render/canvas/viewport.js 统一管理，禁止各处随意 resize。

6.2 资源加载

Spine：

render/spine/loader.js 统一：loadAtlas(url) -> TextureAtlas、loadSkeleton(atlas, jsonUrl) -> Skeleton

缓存与释放由 loader.js 管理；严禁在业务层直接 new SkeletonJson。

其他资源：走 core 的资源管理器（如需），并在 bootstrap.js 中集中加载。

+6.3 固定更新顺序（必遵守）
+  1) 渲染层更新骨骼：AnimationState.update/apply → skeleton.updateWorldTransform()
+  2) integration/spine-collider-adapter 抽取本帧命中几何 DTO（多边形/点/半径）
+  3) engine/physics：以固定步长推进弹道（归一 dt），做几何命中并派发事件
+  4) 渲染层订阅事件：播放受击/死亡动画，销毁对应可见对象
+  5) （可选）render/overlay 绘制调试线框

7. 性能与内存预算（Hard Limits）

帧时间预算：主循环 16.6ms 内；渲染批次尽量合批（Spine 批处理由官方 PolygonBatcher 承担）。

GC 压力：热点循环不得产生临时对象；数据结构复用。

资源生命周期：进入/退出关卡时，必须执行 Spine 相关纹理/atlas 的显式释放。

8. 提交与 PR 规范

标题：[feat|fix|refactor|chore] 简述

描述包含：变更点、受影响范围、验证步骤、回滚方式。

PR 必须通过：npm run check（或 pnpm check）。CI 失败不得合并。

涉及 Spine 的 PR 必须在描述中列出所使用的官方 API 名称清单（便于审阅）。

9. 最小样板（建议复制使用）

engine/combat/damage.js（纯函数）

export function applyDamage(hp, amount, resist = 0) {
  const actual = Math.max(0, amount - resist);
  return { hp: Math.max(0, hp - actual), dealt: actual };
}


integration/spine-adapter.js（把引擎状态投影到 Spine）

export class SpineEnemyView {
  constructor(spinePlayer, mapper) { // mapper: engineDTO -> pose/anim
    this.spine = spinePlayer;
    this.map = mapper;
  }
  update(dt, engineEnemyDTO) {
    const { anim, loop, mix } = this.map(engineEnemyDTO);
    if (mix) this.spine.setMix(mix.from, mix.to, mix.duration);
    if (anim) this.spine.play(anim, loop);
    this.spine.update(dt);
  }
}


render/spine/loader.js（官方 API 封装）

export async function loadSkeleton(gl, atlasUrl, jsonUrl) {
  const atlas = await fetch(atlasUrl).then(r => r.text()).then(txt => new spine.TextureAtlas(txt));
  const atlasLoader = new spine.AtlasAttachmentLoader(atlas);
  const json = await fetch(jsonUrl).then(r => r.json()).then(j => {
    const loader = new spine.SkeletonJson(atlasLoader);
    return loader.readSkeletonData(j);
  });
  const skeleton = new spine.Skeleton(json);
  return { atlas, skeleton };
}

// engine/physics/collision-world.js（样板）

export function createCollisionWorld(deps) {
  // deps: { eventBus, viewToWorldScaleAt(x,y), now() ... }
  const bullets = []
  function spawnProjectile({ from, to, dir, maxTravel, arrowId, damage, attackerId }) {
    const v = dir ?? norm(sub(to, from))
    const max = maxTravel ?? dist(to, from)
    bullets.push({ pos:{...from}, v, left:max, dmg:damage, atk:attackerId, id:arrowId })
  }
  function tick(dt, colliderDTOs) {
    dt = normalizeDt(dt)
    for (const b of bullets) {
      const prev = { ...b.pos }
      step(b, dt) // pos+=v*speed*dt; b.left-=moved
      for (const c of colliderDTOs) {
        if (hit(prev, b.pos, c)) { deps.eventBus.emit('BATTLE/HIT',{ attackerId:b.atk, targetId:c.id, damage:b.dmg }); b.left=0; break }
      }
      if (b.left<=0) deps.eventBus.emit('BATTLE/PROJECTILE_DESPAWN',{ reason:'range' })
    }
  }
  return { spawnProjectile, tick }
}

10. 例外与变更流程

如需跨层直接访问或引入第三方（含 Spine 辅助库）——一律视为架构例外，需先在 PR 中说明理由、风险与回滚方案，由架构负责人审核。

规则变更也需走 PR，更新本文件并在 docs/ 写入变更记录。
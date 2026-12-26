# DeepSeek Harness 插件：当前 alpha 与目标形态

**当前版本**：`0.1.0-alpha.1`（host-only，无第三方依赖）位于 [packages/dsh-softdev-legion](../packages/dsh-softdev-legion/README.md)。  
**一句话**：已能工作的只是“决策/证据台账记录 + 极短提示 + 建议性检查”。**运行时硬门禁、复杂编排、经验飞轮与评估都还没有实现**。

---

## 1. 这次真正实现的范围

| 部分 | 状态 | 说明 |
|---|---|---|
| DSH bundle manifest / patch / locale / icon | ✅ 已有 | `package.json` `dsh.bundle.patch`、`cordis.patch.yml`、`locale/{en,zh}.json`、`icon.svg`；包名 `dsh-softdev-legion`，行 id `softdev-legion` |
| 极短系统提示段 | ✅ 已注册 | `systemPrompt.section`，name `softdev-legion:core`，order 720；明确 advisory alpha，不冒充硬门 |
| `legion_init` | ✅ 已实现 | 写入 cwd 下 `.legion/state.json`，已存在则报错，不覆盖 |
| `legion_decide` | ✅ 已实现 | 追加记录：text/status/authority/source，kind，impact；`approved` 才能 `supersedes` 旧记录；保留取代链与合并影响面 |
| `legion_evidence` | ✅ 已实现 | claim 必须存在；记录 object_ref/evidence_type/method/environment/independence/result/gaps；不覆盖旧证据 |
| `legion_status` | ✅ 已实现 | 只读摘要+建议性警告：未批记录、已批准 claim 缺 passed 证据、与当前对象不同的旧证据、未确认环境 |
| 离线 core 测试 | ✅ 4/4 | Node 内置测试：持久化、取代链、证据对象绑定、校验失败不污染状态、mock 宿主下四个工具执行 |
| 不依赖 dsh npm 的 raw tool 注册 | ✅ | 使用 `ctx.tools.register` raw JSON Schema，参考本机 DSH `0.3.0-rc.5` 文档与公开社区示例 |
| 本地安装 | ✅ 已观察到激活 | 本机 profile `desktop` 安装后，工具 schema 与新系统段进入会话；`legion_status` 成功返回“当前无状态”，说明执行路径可用 |
| **运行时 hooks/硬门禁** | ❌ 尚未实现 | 不会阻断写文件、提交、force-push、部署或泄密；`advisory alpha` 字样必须保留 |
| **完整真实运行回放** | ❌ 未做 | 尚未在 DSH 会话里完成 init→decide→evidence→status 全流程（离线 core 测试已做）；不宣称全部验证通过 |
| 规则下发覆盖检查 / 任务调度 | ❌ 未实现 | 后续 M0.2+ |
| 经验账本 / 多 Agent 编排 | ❌ 未实现 | 后续 |

**公开证据边界**：已在本机 DSH 0.3.0-rc.5 成功安装并在运行中看到新工具 schema/系统段；插件管理器返回 `application: applied`。没有做 Plugin Manager 视觉页面/渲染图检查（未使用浏览器控制）；`legion_*` 在真实会话内的全部执行路径还需用单独项目 cwd 实测。

---

## 2. 已知限制（alpha 必须直说）

- `legion_evidence(result:"passed")` 只是**你记录的断言**，不代表它真的执行过、结果真的正确；原始命令输出、退出码、哈希和复核仍需另存与抽查。
- `status` 建议性警告不是强制：它不会阻止 `proposal` 被实现，需要后续 hook/任务/提交集成。
- 目标环境只在 init 时保存描述，`environmentVerified` 永远为 false；没有更新工具。“未确认”警告会一直在。
- 不改写/编辑已有记录的来源；也没有 approve/pending 变更工具。要改规则只能新增 `approved` 决定并 `supersedes` 旧记录（旧记录保留）。这是有意的 M0 简化，不是完整工作流。
- 状态是本地 JSON，单写者/单会话为前提；没有跨进程锁/并发合并/迁移/加密。不要把真实凭据/客户数据写进去。
- `cwd` 来自执行工具的 agent session header；若宿主会话 cwd 与目标项目不同，状态会写到实际会话 cwd（本插件的所有操作均是 cwd 本地）。新项目应先确认 cwd。

---

## 3. 为什么这样分层（目标仍成立）

方向是：**能机械检查的承诺尽量交给运行时；难量化的判断留给模型；绝不靠模型自觉记住全部约束。** 但不假设宿主能硬执行每条规则，必须双层：

| 层 | 条件 | 行为 | 标注 |
|---|---|---|---|
| A. 强执行 | 有 DSH 钩子/工具可拒绝/强制/要求用户决定，且本插件已实现测试 | fail closed | “经运行检查器验证；强制层级 A” |
| B. 降级 | 无对应钩子或跨工具集成不可靠 | 短提示 + 工具/模板强制字段 + 自检 + 可运行校验脚本 | “提示/模板层；强制层级 B；非运行时保证” |

**当前 alpha 全是 B 层（advisory）**。后续如果加 hook，必须逐条先写可观察条件、期望 allow/deny/ask、负例，并验证真的阻断，才能改标签。

### DSH 扩展面（2026-12-26 只读核过，0.3.0-rc.5）

- 上下文：`systemPrompt.section()`、`systemPrompt.context()`、agent 注入等；
- 工具：`ctx.tools.register()` raw JSON Schema 或 defineTool；参数/输出 schema；
- 钩子：`tools/pre-execute`（allow/deny/cancel/ask）、`tools.guard()`、`tools/post-execute`、`tools/result`、`tools/execute`；
- 文件意图：`fs/write-intent`、`fs/edit-intent`、`fs/delete-intent`；
- 用户决定：`user-questions/request`、`approval`；
- 团队：`agentTeams`、`subagent/*`、`workflow/*` 等。

钩子存在不等于业务规则能被自动硬执行（例如“未批规则不得体现在代码里”需要把台账与任务/文件/提交关联）。不要用“运行时”当万能词。

---

## 4. 下一阶段的 MVP 路线

**Milestone 0（已做一小步）**

- [x] 最小 bundle、短提示、四个台账工具、离线测试 4/4、本机安装并激活；未完成真实回放。
- [ ] 真实 cwd 环境中的 init→decide→evidence→status 回放与人工抽检。
- [ ] 完整核心：状态更新（approve/环境确认）、schema migration、并发锁/原子写、更细的 gates。
- [ ] 决策台账门：下发前检查适用的已批准规则是否覆盖；取代后的影响面待同步清单；非批准记录不作权威实现。
- [ ] 证据门完善：对象版本切换/旧证据失效；指标 command/field/unit 口径校验与数值-结论一致。
- [ ] 环境 S0 硬问题流程和 `PENDING_ENV_REVALIDATION` 状态；
**Milestone 1（计划）**：冻结对象/复核状态机；共享历史改写触发作废/硬停；人类决策请求单；硬停清单 + 当场报告 + 检查点密度；仅验证后才加 hooks。

**Milestone 2（计划）**：经验账本与规则/技能版本/评测/退役；多 Agent 并行编排（默认仍是单执行者 + I1 复核者）。

**始终**：最小常驻上下文；无钩子时如实降级；不把某项目阈值写死；每一步都留失败/未覆盖证据。

---

## 5. 安装与验证（alpha）

公开预览阶段的安装方式：在 DSH 插件管理里选择本地目录 `packages/dsh-softdev-legion`，或使用对应版本的 plugin manager 安装该目录。**本机验证只针对 0.3.0-rc.5**；不同版本请先查当前官方 API，不保证向后兼容。

最小冒烟：
1. 在一个隔离测试项目 cwd 中开新会话；
2. 确认出现 `legion_init`、`legion_decide`、`legion_evidence`、`legion_status`；
3. `legion_init({goal:"..."})` → `.legion/state.json` 生成；
4. 记一条 proposal，再记一条 approved 并 supersedes，再记 evidence → `legion_status` 显示警告变化；
5. 用不同 `current_object_ref` 查，旧证据应提示 stale；删 `.legion/` 结束测试。

不要在本项目根真实状态里做演示后忘了清理；`.legion/` 已在 `.gitignore`。

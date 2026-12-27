# dsh-softdev-legion · alpha

**状态**：`0.1.0-alpha.2` · 公开设计预览的首个 host-only 插件。  
**不是**：完整“软开铁军”；当前不拦截工具调用，不证明证据真实，也不证明任何效果。

一个无需构建、无第三方依赖的 DeepSeek Harness bundle：给 LLM 四个模型工具与一段极短的提示，用于记录并检查 `.legion/state.json` 中的两类台账：

- **决策/需求台账**：来源、状态（proposal/pending/approved）、取代链、影响面；
- **证据台账**：claim、对象引用、方法、环境、独立性 I0–I3、结果、未覆盖。

## 它实际做什么

- `legion_init({goal, project?, target_environment?})` — 在当前工作区初始化 `.legion/state.json`，拒绝覆盖已有状态。
- `legion_decide({text,status,authority,source,kind?,supersedes?,impact?})` — 追加一条记录；只有 `approved` 能作为权威（但当前只是记录/提醒，不做运行时拦截）；批准的新决定可 `supersedes` 旧记录，旧记录保留并标记 `superseded_by`。
- `legion_evidence({claim_id,object_ref,evidence_type,method,environment,independence,result,gaps?})` — 记录对已有 claim 的证据；`result` 支持 passed/failed/observed/not_run，保留未覆盖。
- `legion_status({current_object_ref?})` — 只读摘要 + 建议性警告：未批记录、已批准但缺 passed 证据的 claim、与当前对象不符的旧证据、未确认的目标环境。

工具把数据写到当前会话 cwd 下的 `.legion/state.json`。

## 它不做什么

- **没有运行时硬门禁/hook**：不会阻止写代码、提交、force-push、部署或泄密。提示中明确是 advisory alpha。
- **不验证真实性**：你不能把 `legion_evidence(result:"passed")` 当作真实验证；需要原始命令输出/日志/哈希与复核。
- **不验证权限/来源真伪**：`authority`、`source` 是记录，当前不会联系用户确认。高风险/上线/合规不得只靠这些字段。
- **不实现环境状态更新**；`target_environment` 只是备注，`environmentVerified` 保持 false，所以状态会提示未确认。
- 不自动加载 repo 外的任何资料/网络；不写仓库外文件（除当前 cwd 的 `.legion/`）。

## 运行环境

- 目标：DSH `0.3.0-rc.5`（`engines.dsh: ^0.3.0-rc.5`）
- Node >= 22
- ESM，无依赖；使用 DSH 已知的运行时扩展面：`ctx.tools.register`（raw JSON Schema tool definitions）与 `ctx.systemPrompt.section`。实现参考了本机 DSH 0.3.0-rc.5 文档及公开社区插件结构（见仓库 docs/PROVENANCE.md）。
- 源码没有 import `@deepseek-ai/dsh-tools`，因此不依赖安装 dsh npm 包。

## 开发/离线测试

在仓库根目录任选其一：

```sh
node --test packages/dsh-softdev-legion/tests/*.test.mjs
node --check packages/dsh-softdev-legion/index.js
node --check packages/dsh-softdev-legion/lib/ledger.js
```

测试包括：持久化 round-trip、未批/批准/取代/证据/旧对象失效、输入失败不污染状态、注册表 mock 下四个工具的实际执行（不依赖 DSH 运行时）。

## 安装（待实际运行验证）

本地目录版通过 DSH 的插件管理安装。插件 ID 为 `softdev-legion`；安装后打开新会话，应可见 `legion_init`/`legion_decide`/`legion_evidence`/`legion_status` 工具与 "Softdev Legion (advisory alpha)" 系统段。

- 在 DSH 桌面：**Plugins → Add plugin** 选择本目录 `packages/dsh-softdev-legion`（本地目录安装无需 npm 发布）。
- 或使用可用的 `plugin_manager install_bundle` 工具，target 传这个目录的绝对路径。

> **当前 GitHub 上的 alpha 代码可离线测试；具体安装后的运行验证结果见仓库 README 更新/提交说明。** 如果安装因 DSH 版本差异失败，以当前官方文档为准修 manifest/API，不要把它说成已工作。

## 下一步

- M0.4+：完整 core schema/迁移/并发；M0.5 的输入校验与当前对象轮换；runtime hooks 仅在逐条验证后加。
- 用 `docs/EVALUATION.md` 的 E01–E18/N01–N06 回放，先证明不会误拦正常任务，再谈硬门。
- 公开版不包含任何真实项目状态；`.legion/` 已在根 `.gitignore` 排除。

# 软开铁军 · Softdev Legion

> **让全新上下文的 LLM 能够像一支可靠的软件工程小队一样：自己定目标、拆工作、留决策、拿证据、做交付、积累经验。**

**Status: public alpha.** This repository publishes a sanitized design baseline, evaluation seeds, and the first host-only DSH plugin (`0.1.0-alpha.2`, advisory ledger tools only). No production-readiness or effectiveness claim is made. See [Roadmap](docs/ROADMAP.md).

English abstract: *Softdev Legion is an early DeepSeek Harness plugin that turns fresh-context LLM sessions toward disciplined software delivery: a source/status/supersession-aware decision ledger, a claim-matched and fresh evidence ledger, risk-adaptive review gates (planned), and an experience-to-skill flywheel (planned). The current alpha only records ledgers and shows advisory warnings; it does not hard-enforce gates.*

## 为什么做这个

一个没有历史上下文的 LLM 可以写代码，但软件项目真正容易失控的地方往往不在“会不会写”：

- 需求、建议和批准被转述错；**未批准的建议被直接实现**，用户裁定在下一份提示里悄悄消失。
- 审查的是旧快照；修了代码没重建、没复核，旧 PASS 被拿来放行新对象。
- 测试全绿，却只覆盖了“只有一个候选”的完美夹具；缺参时后端静默替用户选了第一个。
- 报告引用错了指标字段，把整机内存当成进程 RSS；“单测绿”被写成“可发布”。
- 没确认目标环境就积累了一堆部署验证；长链路一口气跑完才发现监督官首轮全部不通过。
- DORA 指标被拿来给个人/Agent 排名；过程指标变成表演，失败与未覆盖被藏起来。
- 经验越积越多，规则越写越长，没人知道哪条还有效、哪条已被新裁定推翻。

这些不是模型“不够聪明”，而是**没有工程操作系统**。做更多角色、写更长的提示词、反复叮嘱“要严谨”，解决不了结构性的自欺与遗忘。

## 两根同等重要的柱子

1. **需求与决策台账：做什么、谁定的、现在还算数吗？**  
   每条需求/规则/裁定有稳定 ID、正文、状态（建议／待批／已批／已取代／已撤回）、权限来源（谁、原话、时间、出处）、取代链、影响面。未批建议不得成为权威实现；新裁定自动产出待同步清单；改来源必须附原文。
2. **证据与完成台账：做完了吗、凭什么是真的？**  
   每个“完成/通过”都对应可核查的主张、证据类型、环境、独立性和覆盖范围；对象变了旧 PASS 失效；没有新鲜验证证据不得宣称完成；指标必须带采集命令、字段、单位、口径。

围绕两根柱子，再加三样东西：

- **对象与复核状态机**：审的是带哈希的冻结对象，不冻结思考；默认一位执行者加至少一位 I1 同源复核者（如果环境可得），高风险再用 I2/I3。
- **风险 × 不确定性 × 连续时长**：决定检查点密度、独立性和人工门；硬停项当场报告，不攒进总报告。
- **经验飞轮**：经验有来源/范围/反例/owner/复审条件；`observed → candidate → pilot → stable → deprecated`；没有无 Skill 基线与试点、没有 owner，不叫 stable。

详细设计基线见 [docs/OPERATING_MODEL.md](docs/OPERATING_MODEL.md) 和 [docs/LEDGERS.md](docs/LEDGERS.md)。

## 仓库当前内容

| 文件 | 内容 |
|---|---|
| [docs/OPERATING_MODEL.md](docs/OPERATING_MODEL.md) | 新上下文 LLM 的启动/恢复协议、两本台账、风险门、检查点、证据与独立性 |
| [docs/LEDGERS.md](docs/LEDGERS.md) | 决策/需求与证据台账的字段、状态机、门禁、示例 |
| [docs/PLUGIN_ARCHITECTURE.md](docs/PLUGIN_ARCHITECTURE.md) | 目标形态：DeepSeek Harness 插件；运行时/提示降级双层；能力边界 |
| [docs/EVALUATION.md](docs/EVALUATION.md) | 来自脱敏实战的 E01–E18 故障注入种子 + N01–N06 良性对照 |
| [docs/LONGWALK_RULES.md](docs/LONGWALK_RULES.md) | 2026-12-27 多项目并行实战提炼的长走（Longwalk）候选规则：方法论 + 工程硬知识 + preflight/租约/复盘模板 |
| [docs/ROADMAP.md](docs/ROADMAP.md) | 分阶段实现与验收；当前什么都没宣称“已验证” |
| [docs/PROVENANCE.md](docs/PROVENANCE.md) | 公开来源、引用边界、脱敏策略 |
| [packages/dsh-softdev-legion](packages/dsh-softdev-legion/README.md) | **可运行的 0.1.0-alpha.2 host-only 插件**：4 个台账工具 + 短提示；离线测试 4/4；已在本机 DSH 0.3.0-rc.5 激活（仅建议性，无 hook 硬门） |

## 设计立场（短版）

- **先定目标/验收/不做项/目标环境，再写代码。** 目标环境（OS/版本/权限/网络/同构演练环境）属于 S0 需求；未核实时证据标 `PENDING_ENV_REVALIDATION`。
- **只看证据不够，也要管规则传递。** 决策/需求是一等对象。
- **对象冻结，不冻结思考。** 审的是 `commit/build/SHA`；团队可在别的草稿继续。
- **证据按主张配，不是 E0→E5 分数榜。** 单测不证明可安装，截图不证明可操作，用户接受不证明自动化全覆盖。
- **简单优先，但不能拿它当跳过底线的借口。** 新增角色/门/自治要有“复杂度举证”；每加一层流程，说清防什么失败、成本多少、何时删。
- **同源 I1 复核成本低、有价值，但不能叫独立验证。** I2（异模型/盲重放）/I3（外部人/审计）留给高风险、发布与安全凭据。
- **不追求“永不犯错”。** 追求默认避开已知坑；遇错能停、能回滚、能更正、能复盘、下次少踩同一个坑。
- **经验丰富 ≠ 规则只增不减。** Skill/规则要版本化、评测、去重、退役。

## 当前状态与边界

- **已发布 0.1.0-alpha.2**：host-only DSH bundle，提供 `legion_init` / `legion_decide` / `legion_evidence` / `legion_status`，把决策/需求与证据记录到项目 cwd 的 `.legion/state.json`。它只做**记录与建议性提醒**；**没有运行时 hook 硬门禁**、没有证明任何声明、没有做真实对照评估。该版本同时新增 [docs/LONGWALK_RULES.md](docs/LONGWALK_RULES.md) 候选规则与 4 条短提示。
- 已在本机 DSH `0.3.0-rc.5` 用本地目录安装：工具 schema 与短系统段实际出现在会话中，`legion_status` 在当前无状态工作区返回“未初始化”。离线 `node --test` 4/4 通过；真实 DSH 环境里尚未执行一次完整的 init→decide→evidence→status 回放（当前会话 cwd 不是装它的目标项目，不在此处写状态）。这是下一步验证项，不冒充完成。
- 我们的观点来自经典软件工程、公开 AI/Agent 工程资料，以及一份已脱敏的实战复盘。**这些资料大多是规范/经验同向，不是受控因果证据。** 见 [PROVENANCE](docs/PROVENANCE.md)。
- 我们的观点来自经典软件工程、公开 AI/Agent 工程资料，以及一份已脱敏的实战复盘。**这些资料大多是规范/经验同向，不是受控因果证据。** 见 [PROVENANCE](docs/PROVENANCE.md)。
- 本仓库**不包含**：内部复盘原件、个人/组织路径与账号、内部字段/阈值、第三方书籍全文或受限样章。公开发布只保留去标识的规则与场景。
- 欢迎批评与反例，尤其是“哪些规则会误伤正常流程”“哪些字段会变成新官僚表单”。

## 贡献与安全

- 请勿在 issue/PR/commit 中粘贴 Token、密码、内部主机、客户数据或受限版权材料。
- 提交设计/规则时请附：触发条件、期望行为、反例/负触发、可观察验收、依据或“设计判断（未验证）”。
- 涉及真实 BUG 场景请先脱敏；项目仍在早期，规则不追求数量。

## License

[MIT](LICENSE) for this public design preview. Third-party names and linked materials remain the property of their respective owners; no third-party full texts are redistributed here.

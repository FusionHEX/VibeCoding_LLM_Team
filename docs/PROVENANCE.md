# 来源、综合方法与脱敏说明

**目的**：诚实交代这套设计从哪里来、哪些是文献/实践同向、哪些只是判断、哪些还没验证。

## 1. 这个公开版里有什么 / 没有什么

有：

- 去标识后的设计原则、操作模型、字段/门禁草案与评估种子；
- 对公开书籍/文章/官方文档的出处指引；
- 不含内部内容的公开 README 与路线图。

没有：

- 原始内部复盘、原始任务书、内部评审邮件、工作记录或个人路径；
- 第三方书籍全文、PDF/样章/网页整本副本、受限许可材料；
- 任何凭据、Token、真实客户数据或项目专属阈值；
- 任何“已经验证有效”的效果数据。

内部实战事实在本仓库中只以**抽象场景**出现（如“规则来源被错标”“缺参静默兜底”“目标环境晚确认”），用于设计评估种子；不复述可识别的人、组织、项目、数字或内部系统细节。

## 2. 参考的公开资料（非穷尽）

### 经典软件工程/交付/组织

- Fred Brooks, *The Mythical Man-Month*, Anniversary Edition (1995) — Ch.4 “Conceptual Integrity”（概念完整性、架构/实现分离）；Ch.2 “The Mythical Man-Month” 概念在公开版仅作启发式，不称已验证定律。
- Jez Humble & David Farley, *Continuous Delivery* (1st ed.) — Ch.5 “Anatomy of the Deployment Pipeline”（同一制品、阶段门、回滚演练）。
- Nicole Forsgren, Jez Humble & Gene Kim, *Accelerate* (2018) — Ch.2, Ch.12（团队/应用级交付度量；自报调查与因果边界；反对个体 KPI）。
- Matthew Skelton & Manuel Pais, *Team Topologies* (2019) — 四类团队/三种交互模式是**人类团队**的组织学；不能直接当多 Agent 实证。
- Tom DeMarco & Timothy Lister, *Peopleware* (3rd ed.) — 仅作人本/节奏/团队风险意识；其时代语境不能被忽略。
- Andrew Hunt & David Thomas, *The Pragmatic Programmer* (2nd ed.) — DRY（知识/意图重复，不是代码重复）、小步/可逆等。
- Steve McConnell, *Code Complete* (2nd ed.) — Ch.5 Design in Construction（设计检查问题，需时代校准）。
- Martin Fowler, *Refactoring* (2nd ed.) — Ch.1 通过测试的小步行为保持重构；坏味道是启发式，不是阈值。
- John Ousterhout, *A Philosophy of Software Design* (2nd ed.) — Ch.6 深模块/接口、9.8/12.6 对极短函数/注释教条的反对、Ch.21 取舍。
- Robert C. Martin, *Clean Architecture* — Ch.22 依赖规则与跨边界数据；注意与 *Clean Code* 区分。
- Eric Evans, *Domain-Driven Design* — Ch.1 知识咀嚼、Ubiquitous Language、Bounded Context；小任务不必全套 DDD。
- Michael Feathers, *Working Effectively with Legacy Code* — Ch.1/Ch.4 Seam；无测试旧代码先保护行为。
- Martin Kleppmann & Chris Riccomini, *Designing Data-Intensive Applications* (2nd ed., 2026) — Ch.1/2/9；非功能需求要可测、部分失败、超时/重试/幂等/租约 fencing。仅按合法公开章节理解；具体版本以出版时为准。
- Titus Winters et al., *Software Engineering at Google* (2020) — Ch.9–15：评审、测试 size/scope、文档像代码、弃用。Google 的经验数字/前提不可照搬。
- Google SRE 系列 — *Site Reliability Engineering*（无责复盘、SLO/错误预算）、*The Site Reliability Workbook*（行动项、SLO 实践）；SLI/SLO/错误预算需真实生产遥测与权限前提。
- Michael Nygard, *Release It!* (2nd ed.) — Ch.4 慢失败/耦合传播；稳定性模式名仅作问题库。具体阈值/状态机需以原文与本项目测试为准。
- *Shape Up*（Basecamp 官方在线）— appetite、固定时间可变范围、no-gos、betting、circuit breaker；其“无 QA gate”章节不被本设计采用。
- *Scrum Guide 2020* — 三角色/五事件/三工件与 DoD；Sprint ≤1 个月；没有 story point/velocity 的强制规定。
- *Manifesto for Agile Software Development* (2001) — 四价值与十二原则；是价值声明，不是操作手册或实证研究。
- *SWEBOK Guide v4.0/4.0a*（IEEE CS）— 知识地图不是标准；KA5 测试层/目标没有天然高下；KA3 设计理由/评审；KA6 运维/回滚。版本/日期引用要写清（原版 2024；现分发 v4.0a）。
- *Java 开发手册（黄山版 v1.7.1，2022）*（公开官方版）— 具体语言版本/企业规范仅按项目采用；手册的“强制”不是法律/国家标准。
- GB/T 8566-2022（标准登记信息）— 推荐性/现行；只有在取得正文后才能做条款级引用；本文不引正文。

### AI / Agent 工程参考（均为公开实践文档，不是独立因果证据）

- Anthropic, *Building effective agents*（2024-12 初发；当前在线版有后续修改）：先找最简单方案，只有在需要时增加复杂度；workflow vs agent；环境 ground truth、停止条件、ACI。
- Agent Skills 开放标准（agentskills.io）：`SKILL.md` 的 name/description 必填约束、metadata、按需加载/渐进披露；`allowed-tools` 为实验性。
- AGENTS.md（agents.md）：仓库常驻约定的用途与边界；没有 schema/必填字段；它原本不是为 Skill 设计的分层规则。
- OpenAI, *A practical guide to building agents*（2025）：先单 Agent、复杂逻辑或工具过载才拆多 Agent；分层 guardrails、工具风险等级、人工介入；厂商指南，无独立因果验证。
- Dex Horthy / humanlayer, *12-Factor Agents*：自持 prompt/context/state/control flow 等原则；本文主要参考公开 README，正文细节须以原仓库为准。
- GitHub Spec Kit（v1.5.1 文档）：spec→plan→tasks 等流程、可选质量门、checklist reviewer-owned、不可信外部输入不自动授权。
- obra/superpowers（v7.1.0 文档）：把写 Skill 当 TDD、完成前必须新鲜验证证据；其“1% 可能即 MUST invoke”强触发语气不被本文采纳为通用规则。

**说明**：以上为设计来源索引，不是逐字引用。遇到版本/章节细节有疑问时，以官方最新公开资料为准；本仓库不附受限全文。

## 3. 四类知识要分开

1. **规范/实践同向**：如“没有新鲜验证不得声称完成”，多个来源与实战都同向；但这是规范性建议，不是受控实验证明。
2. **实地经验**：来自一个长期项目的脱敏复盘与总指挥评审；有价值但单案例/非独立因果，需用评估回放。
3. **设计判断**：如 L0–L3 风险分层、I0–I3 独立性、复杂度预算、默认 I1 复核；是综合判断，未试点证明，请把它当可修订假设。
4. **待验证事实**：某些阈值、特定实现行为、效果量；本仓库不编造，留给原型/试点。

## 4. 引用/修改原则

- 不编造章节、页码、引语、数据或指标。未读/不能核实的，写“未验证”或省略。
- 不把“读过目录/摘要”说成“通读原文”。
- 不把厂商/作者建议写成“研究证明/行业标准”。
- 改动本设计或新增规则：附触发条件、反例、可观察验收与证据；同步更新路线图/评估；不要直接堆到常驻提示。
- 发现文档/来源有误：保留更正记录，不静默改写历史。

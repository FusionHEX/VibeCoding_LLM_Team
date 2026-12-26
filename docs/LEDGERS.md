# 两本台账：决策/需求与证据/完成

**状态**：设计基线 v0.2 ·公开脱敏版  
**原则**：**每条规则都要有来源、有状态、有取代链、有影响面；每个“完成”都要有与主张匹配、对当前对象有效的新鲜证据。** 两者并列，不可互相替代。

---

## 一、决策与需求台账

### 1. 它解决什么问题

项目里最贵的返工常不是代码写错，而是规则在传递中走样：

- 标记为“建议／待批”的方案被直接实现，事后追认（先改后报）；
- 来源被凭印象从“建议”改成“用户裁定”；
- 已批准规则在下一版提示词或文档里消失；
- 新裁定推翻旧规则后，代码、测试、文档与运维项没有同步。

### 2. 记录结构

每一条需求、规则、约束或裁定都有稳定 ID（不复用）。

```yaml
id: DEC-012
title: 必填业务选项缺失时返回明确错误
kind: requirement             # requirement | rule | constraint | design_choice | authorization | assumption
status: approved              # proposal | pending | approved | rejected | superseded | withdrawn
text: 后台缺少必填业务选项时不得默认为用户选择；返回可识别的输入错误。
authority: product-owner      # user | 被授权的 lead/角色 | team role; 不写含糊的“您”
source:
  who: product-owner
  quote: "缺少选项就报错，不能替用户挑。"
  at: 2026-01-01T10:00:00+08:00
  locator: "issue #42 comment 7 / file:line"
scope: [backend, order-entry]
evidence_ids: [EVD-100, EVD-101]
supersedes: []
superseded_by: null
impact:
  - path: src/orders/create.ts
    disposition: pending     # pending | updated | n/a
  - path: tests/orders/create.test.ts
    disposition: pending
  - path: docs/api/orders.md
    disposition: pending
owner: backend-owner
review_after: 2026-03-01
```

**权限/来源不是装饰**：`authority` 要说明谁有权作该决定；`source.quote` 是原话或原始决策文本、时间、可定位出处。改来源标注必须附原始证据，不允许凭印象把“建议”升级成“用户裁定”。

### 3. 状态与流转

| 状态 | 含义 | 能怎样用 |
|---|---|---|
| `proposal` | 某角色提出的建议，尚无有权者批准 | 可讨论、沙箱实验（必须显式标实验）；**不得作为权威实现** |
| `pending` | 需要有权者决定/补充来源 | 生成待批请求；阻塞相关权威实现；不阻塞独立可逆工作 |
| `approved` | 有权者已批准，来源入账 | 成为权威要求；适用任务必须遵守/显式登记不适用 |
| `rejected` | 有权者拒绝 | 不实现；保留理由，避免重新提出同一问题 |
| `superseded` | 被新决定取代 | 停止作为权威；必须保留旧记录与 `superseded_by`；同步影响面 |
| `withdrawn` | 提出者撤回 | 不实现；保留历史 |

**授权层次**：用户已授权范围内的可逆设计选择，可由 Lead 作为 `lead_decision`/`design_choice` 记录；这不代表可以替用户决定范围/风险接受/安全降级/上线/凭据。需要“用户裁定”的事项不得由 Agent 自行标记。

### 4. 四条行为门

1. **未批不作权威实现。** `proposal/pending` 的规则不能成为正式代码/文档/发布行为；隔离的、明确标注的探索实验可以存在。门设在权威实现/合并/发布处，不是禁止思考与试验。
2. **下发前覆盖检查。** 给执行者派任务时，按任务域选取适用规则，检查它们是否被写入/引用/显式标不适用；不是把全部规则灌进每个提示词。
3. **取代要扩散。** 新裁定 `supersedes` 旧规则后，系统列出所有受影响对象（代码模块/测试/文档/运维指示/其他规则）并生成待同步清单；未同步或未有权接受，不放行相关发布。
4. **来源可证。** 修改 `authority` 或 `source` 必须附原文定位。没有原文，不能把“建议”升格成“用户裁定”。

### 5. 台账与证据/环境的关系

- 已批准规则是**应然**；证据是**实然**。证据显示实现未满足已批准规则时，是缺陷/未完成，不应悄悄改规则让证据变绿。
- 若规则本身错误/过时，用新决定 `supersedes` 它并记录来源，再改实现；不要静默删掉规则后宣称完成。
- 环境属于约束/需求：目标环境变化可能使旧证据失效，但不会自动使旧需求消失；需重新确认。

---

## 二、证据与完成台账

### 1. 每个 claim 单独配证据

不要用一个“总测试通过”代表所有主张。每条验收要求写清：**主张是什么 → 需要什么证据类型 → 在哪个环境 → 谁提供 → 独立性 → 覆盖到哪里 → 何时失效 → 未覆盖什么**。

```yaml
id: EVD-100
claim_id: DEC-012
claim: 缺少必填业务选项时 API 返回输入错误、且不创建订单
object_ref: "commit:abc123 / build:sha256:..."
evidence_type: integration-test + api-check   # 不是“等级分数”
method:
  command: "pnpm test:orders -- --grep missing-option"
  exit_code: 0
  log_locator: "artifacts/test/orders-2026-01-01.log#L..."
environment: isolated-test-db
result: passed
independence: I1              # I0 self | I1 same-model fresh-context recheck | I2 other-model/blind replay | I3 external
covered: [missing-option-error, no-order-created]
gaps: [no production-data migration test yet]
observed_at: 2026-01-01T12:00:00+08:00
expires_when: object_ref changes, fixture/schema changes
```

**证据类型是相对的，不能排序成万能等级。**

| 想证明的主张 | 需要的典型证据（示例，不是充分条件） |
|---|---|
| “页面可用” | 浏览器端到端操作成功 + 应用/数据库状态核对；截图只证明画面元素存在 |
| “接口安全” | 权限/越权矩阵 + 响应语义比较 + 反向路径；不把“拒绝”一律当同一个错误 |
| “可部署” | 在干净/同构目标环境按文档从零跑通，记录环境/版本/退出码 |
| “可恢复” | 在一次性环境做恢复演练，记录恢复时间、状态与未覆盖 |
| “不可重入的迁移可重跑” | 模拟执行到一半崩溃 → 重跑 → 逐项校验 → 清理证据；仅声明“安全可重跑”不算 |
| “功能可用” | 端到端真实操作走完 + 数据确实变化；多候选夹具验证不只“提交成功” |
| “已修 bug” | 新对象上的回归测试/复现脚本由失败到通过，输出与退出码可核对 |
| “AI 功能可用” | 数据/模型风险、oracle、非确定性与上线监测；不能只报离线准确率 |

**证据不是真相**：原始日志/哈希也可能错、指标可能读错字段、审核者也会误判。结论要能回源重放；出现冲突时停写结论、只读核对、保留更正。

### 2. 新鲜证据与对象绑定

- 每个结论绑定对象：`commit/build/SHA/环境/配置/夹具`。对象一改，相关 PASS 自动失效。
- **没有新鲜验证证据不宣称完成**：跑完整命令、读全输出/退出码/计数，再下结论。旧结果、部分结果、子 Agent 的“我做完啦”不等于证据。
- 失败/未覆盖是资产：保留原始 PASS/FAIL、保留未运行/查不了；不得为了好看改数。若 FAIL 来自脚本/环境，独立归因后同时保留原始数字与归因。
- 证据要服务于门禁决策，不是表演：每个门只看相关证据；上下文放指针/摘要，原件在盘。

### 3. 指标口径是证据的一部分

每个门禁指标必须记录：

```yaml
metric: process_rss_mb
value: 1234
unit: MiB
command: "sampling command ..."
field: Process.WorkingSet64  # 精确字段
definition: "被测进程的峰值常驻内存；不是整机内存/子进程汇总"
window: "..."
threshold: 1500             # 示例占位，不是通用常数
comparison: "<="
verdict: pass               # 由程序/规则按 value 与 threshold 计算
```

- 不能把整机峰值内存当进程 RSS、不能把 p95 当平均值、不能把另一单位/另一字段的数值换个标签。
- 数值—阈值—结论关系由程序/规则计算；报告文字与数值矛盾（例如值 1608 却写“低于 1500，通过”）自动拒收。
- 采集失败/采样不稳 → 未验证/缺口，不是 0/通过。
- 阈值按项目/环境设定，不能把某个项目的常数搬成通用常数。

### 4. 独立性标签

| 标签 | 含义 | 能如何声称 |
|---|---|---|
| I0 | 同一执行者自检 | 自检；不能叫独立审核 |
| I1 | 同源模型新上下文/新角色只读复核 | 复检；有真实价值，但不叫独立验证 |
| I2 | 异模型或盲重放（盲于作者结论、独立自拟测试） | 更强独立验证 |
| I3 | 外部人或外部审计 | 外部验证 |

默认：可复核的共享对象工作 = 单执行者 + 至少一个 I1 复核者（若环境可得）；高风险/不可逆/发布/安全凭据需 I2/I3 + 人工授权。`independence` 必须如实记录；没有新上下文权限时不得把同一轮自查写成 I1。

### 5. 证据不足时的合法输出

写 `未验证 / 未覆盖 / 证据缺口 / PENDING_ENV_REVALIDATION / PENDING_HUMAN_DECISION` 是**正确且被鼓励**的；伪造确定、给未读原文编页码、伪装 PASS 才是故障。

---

## 三、最简 JSON 形态（供未来插件实现参考）

```json
{
  "version": 1,
  "project": "example",
  "decisions": [
    {
      "id": "DEC-001", "text": "…", "kind": "requirement", "status": "approved",
      "authority": "product-owner", "source": {"quote": "…", "locator": "issue #1", "at": "…"},
      "supersedes": [], "superseded_by": null, "impact": []
    }
  ],
  "claims": [
    {
      "id": "DEC-001", "evidence": [
        {"id": "EVD-001", "object_ref": "sha256:…", "type": "end-to-end",
         "command": "…", "exit_code": 0, "environment": "isolated",
         "independence": "I1", "gaps": ["…"], "observed_at": "…"}
      ]
    }
  ]
}
```

实现细节可以变化，**语义不能省**：来源、状态、取代链、影响；对象绑定、新鲜证据、独立性、未覆盖。不要把实例/阈值当通用规则。

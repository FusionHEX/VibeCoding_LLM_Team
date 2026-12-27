# 长走（Longwalk）并发规则 v0.1 — 2026-12-27 跨项目实战候选

**状态**：候选规则（candidate），来自一次真实的多项目并行实战；**没有做对照评估，不宣称有效**。  
**不是**：已证明的规程，也不是要求所有任务都走全流程。它的用途是给「多项目 / 多子代理 / 长时无人值守」的长走（Longwalk）一份可执行的清单。

**依据（公开可核）**：2026-12-27 一次 4 路并行的跨项目修 bug 实战（每项目独立 fork / 分支 / PR）：
FGA #2366 → PR #2368；ZZZ OneDragon #3192 → PR #3248；BetterGI #4079 → PR #4124；
March7thAssistant #1672 → PR #1734；另有 ok-wuthering-waves #1937 在派单后被上游直接修掉，改为独立核验未开 PR。
原始记录/环境细节不入库，只保留去标识化的规则；**这是单次经验，不是受控因果证据**。

---

## 0. 适用 / 不适用（先判）

| | 适用 | 不适用 |
|---|---|---|
| 任务 | 多项目/多子代理、长时无人值守、对外提 PR | 单文件单 agent 几十分钟可完的小修 |
| 判断 | 有调度者、可预检、可回读验证 | 没有环境预检条件、只做一次性查询 |

**负触发（反例 N06）**：低风险单项目小修不需要强推全流程（不强制 preflight 全套 / 备选池 / 多轮复核）；
误伤正常流程同样算失败。

---

## 1. 方法论规则（LW-M）

| ID | 触发 | 规则 | 可观察验收 | 依据（等级） |
|---|---|---|---|---|
| **LW-M1 状态复核** | 派单前 & 开工前 | 读 issue 的 `state`、`timeline`（cross-referenced 里的 PR）、上游 HEAD；**两次快照**。已 closed 或已有 linked PR → 停止、记录、用备选 | 快照含时间戳；被抢时无重复 PR | 实战：ok-ww #1937 在选后 1 天内被 upstream `d70fd915` 修掉（观察） |
| **LW-M2 发布分支事实** | 选 PR 的 base 之前 | 查 Actions run 的 `head_branch` / `head_sha` 或 release 产物来源，**别假设默认分支**；base 指向真正在发版的分支 | PR base 与 Actions 证据一致并写在 PR 正文 | 实战：BetterGI 默认 `refactor/…` 已修，但 0.68/0.69 构建自 `main`（观察） |
| **LW-M3 备选队列** | 每个并行槽 | 主选 + ≥1 个备选；主选失效立即补位（同时间盒内），不空转 | 有 fallback 记录；换靶有据 | 实战：ok-ww → 换成 BetterGI（观察） |
| **LW-M4 隔离** | 多任务并行 | 一项目 = 一目录 + 一分支 + 一 TEMP + 一 venv + 一 cache；**不越位**（写到别人目录/共享区要显式批准） | 工作目录树干净；越界写入被记录 | 实战：5 个项目各自文件夹（观察） |
| **LW-M5 共享资源租约** | 碰到全局共享资源 | 盘符(subst) / 端口 / 共享缓存 / 共享 site-packages / GitHub 配额 / 带宽 → 谁分配、谁释放、写下来 | 租约表有 owner/过期/回收；用完释放 | 实战：Q:/V:/W: 盘符被不同组占用；NuGet.Config 唯一例外（观察） |
| **LW-M6 证据阶梯** | 任何「完成」主张 | 静态 → 编译 → 单测 → **旧代码反证** → 真机。每条声明写清到哪一级、`not_run`/未验证照实写；`action_required` CI 既不是 pass 也不是 fail | PR 正文 & NOTES 的最高证据级别 | 实战：4 组证据级别不同；一组的回归测试在旧代码上按预期失败（观察） |
| **LW-M7 预检先于派单** | 准备并行之前 | 先做 Preflight（§4）。碰到「每个 agent 都在绕」的环境坑 → 升格成全局修复（如 icacls / venvlauncher） | preflight 记录；全局修复有复测 | 实战：环境摩擦占一半以上时间；icacls 一次修好所有组（观察） |
| **LW-M8 时间盒与 checkpoint** | 长走运行中 | 25–30 分钟软上限；到点主动 ping「还剩什么、要不要收口」；超时也要交出可评的 PR/NOTES | 有 ping 记录 / 收口说明 | 实战：最后一组 55 分钟才回（观察） |
| **LW-M9 问题清单必交** | 每次任务收尾 | NOTES 必有「遇到的问题/卡点」：现象 → 绕法 → **如果是配置/调度问题应怎么改**；总控汇总 | NOTES 的该节存在 | 实战：本轮所有组都交了（观察） |
| **LW-M10 总控复核** | 子代理回报后 | 不信口头汇报：回读 PR state / files / diff stat / head sha / blob sha，再看 NOTES | lead 的复核记录 | 实战：4 个 PR 全部 API 回读（观察） |
| **LW-M11 串联预热，再并行** | 多个任务要下同一份东西 | 先串行预下载/预缓存（一个 repo@branch 一份，sha 校验），子代理只读复用；别让 4 个一起重下 | 共享缓存命中、sha 一致 | 实战：各组重下/重试，浪费时间（观察） |
| **LW-M12 允许带证据反驳** | 子代理发现事实推翻安排 | 可以带证据改方案（如 base 分支），但决定与依据要落 NOTES；总控确认 | 有决定记录 + 依据 | 实战：BetterGI 组按 Actions 证据改 base=main，lead 确认（观察） |
| **LW-M13 不夸大** | 写 PR/总结 | 只写实际跑过的验证；没跑的明说（无游戏/无触屏/无 Android SDK）；不把「看起来对」写成「已通过」 | PR 正文的 Testing 段 | 实战：FGA 没编译就写明没编译（观察） |

**一句话**：状态易腐、默认不可信、环境是一等公民、证据要分级、共享要租约、知识要留痕。

---

## 2. 工程硬知识（LW-E，Windows 为主）

| ID | 现象 | 处理 / 规则 | 验收 |
|---|---|---|---|
| **LW-E1 完整性级别** | ACL 显示 FullControl、PowerShell 能写，但 python/Java 子进程 `WinError 5` / AccessDenied | 查 Mandatory Label；`icacls <dir> /setintegritylevel (OI)(CI)L /T /C /Q` 放宽本目录；或把 TMP 指进目录 | 子进程写盘 smoke 过 |
| **LW-E2 便携 Python 缺件** | zip 分发版 `python -m venv` 报 `Unable to copy … venvlauncher.exe` | 从 `Lib\venv\scripts\nt\` 复制 `venvlauncher.exe`/`venvwlauncher.exe` 到 python 根 | `python -m venv` 成功 |
| **LW-E3 中文路径** | Windows `tar.exe` 报 `Invalid empty pathname`；OpenCC 字典加载失败 | 解压统一用 zip + Expand-Archive；要 ASCII 路径就 `subst` 短盘符；窗口/盘符是租约（LW-M5） | 解压成员数一致；测试过 |
| **LW-E4 网络校验** | codeload 无 Content-Length/Range、单流 55–90KB/s、常断 | 镜像(如 gh-proxy) + **git tree 逐 blob sha 校验**；zip 先 `testzip`；**不要边下边读同一个 zip**；大仓库用 tree API + 按需 raw | sha 全一致；testzip None |
| **LW-E5 GitHub 写路径** | git https `SSL_read: reset 10054`；`Invoke-RestMethod` POST 401/挂 120s | 一律走 **Git Data API**（ref→blob→tree→commit→ref）；写请求用 `curl.exe --data-binary @file.json`；核对 blob sha | PR 创建成功、回读一致 |
| **LW-E6 PowerShell 5.1** | 传引号给 `python -c` 被吃；`@(...)` 数组 `.Count` 错；无 BOM UTF-8 乱码；ExecutionPolicy | 复杂脚本写 .py 文件；PS 脚本 ASCII；`Set-ExecutionPolicy -Scope Process Bypass` 后 dot-source env | 脚本可重复运行 |
| **LW-E7 Windows 安装器事实** | VS Build Tools 需 UAC；路径太长失败；会写 AppData/Temp | 短安装路径（如 `C:\dev\vs2022`）；UAC 由用户确认；`DOTNET_CLI_HOME/TEMP/NUGET_PACKAGES` 重定向；NuGet.Config 预置 | `dotnet build` / `cmake -G "Visual Studio 17 2022"` 过 |
| **LW-E8 测试负对照** | 新回归测试对旧代码也通过 = 没测到东西 | **把新测试放到旧代码上必须失败**（记录失败输出），再在修后通过 | 两份日志都在 |
| **LW-E9 生成物同步** | 自动生成的 manifest 漏 import 等 | 生成器只读复算；改动一起提交 | 复算逐字节一致 |
| **LW-E10 CI 现实** | 首次贡献 fork PR 的 CI = `action_required`（等维护者批准）；非默认 base 时 CodeRabbit 跳过 | 不把 action_required 当通过；给自动 review 留一轮回改（我们 ZZZ 组就这样追加了 commit） | 有 review → 回改 → 复验的记录 |

---

## 3. 调度模板（Dispatch prompt 必须自包含）

一个子代理的派单至少要写：
1. **工作目录**（只准写这里；不越位）；
2. **repo / 上游 / 默认分支 / fork / fork head sha / PR base**（用本地冻结的 sha，不用「master」之类假设）；
3. **issue 号 + 要点**（让它可以自己用 API 复核）；
4. **流程**：API 复核 → codeload（或共享缓存）→ 读代码 → 最小改 → 验证 → Git Data API → PR → NOTES；
5. **约束**：token 只在命令变量里；不评论只开 PR；遵守仓库 contrib；时间盒；
6. **必交**：NOTES（含「遇到的问题」），汇报里带「现象→绕法→配置/调度建议」；
7. **允许带证据反驳**安排。

---

## 4. Preflight 清单（spawn 前做一次）

- [ ] 建每个项目目录；
- [ ] `icacls <目录> /setintegritylevel (OI)(CI)L`（或确认子进程可写）；
- [ ] 每个 agent 独立 `TEMP/TMP/PIP_CACHE_DIR/NUGET_PACKAGES/GRADLE_USER_HOME/DOTNET_CLI_HOME`；
- [ ] 写权限 smoke：用 python 往目录写一个临时文件（失败先修，不要派单）；
- [ ] 编译器 smoke：`dotnet --version`、`java -version`、`cmake --version` 等（按项目）；
- [ ] 镜像/源：pip(TUNA)、NuGet、Gradle、codeload 镜像是否可用；
- [ ] 预取共享源码归档 + sha 校验；预置共享缓存；
- [ ] issue 快照（state/timeline/head）＋ 选好 fallback；
- [ ] 选 base（见 LW-M2）；分配 subst 盘符（如需）；
- [ ] 时间盒 & checkpoint 时间；告知「必交问题清单」。

---

## 5. 共享资源 / 租约表（示例）

| 资源 | 例子 | 分配 | 回收 |
|---|---|---|---|
| subst 盘符 | Q:/V:/W: | 调度分配唯一字母 | `subst X: /D` |
| 端口 | 本地 dev server | 登记 | 关闭 |
| 共享只读缓存 | 源码归档、pip/npm 缓存 | 一次预热，只读 | 留用 |
| 共享可写缓存 | site-packages、GRADLE_USER_HOME | **不要共享** → per-project venv/home | — |
| GitHub API 配额 | core 5000/h | 总控看 `/rate_limit` | 自动恢复 |
| 外部审批 | 首次贡献 CI、维护者 review | 记为外部等待 | — |

---

## 6. 复盘模板（每个任务 NOTES 一节）

```
## 遇到的问题 / 卡点
1. 现象（命令/错误码/时间）→ 绕法 → 如果是配置/调度问题，应该怎么改
2. ...
## 耗时感受：最慢的两三步是什么
```

总控收齐后：**属于全局配置的立刻修**（如 icacls、venvlauncher）；其余进本文件/`经验教训.md` 的下一版；不改完就不算复盘结束。

---

## 7. 未验证 / 反例 / 下一步

- 依据仅是 **1 次**多项目实战，没有对照组；只报「观察到」，不宣称提升。
- 可能误伤的负例：低风险单项目小修（N06）——不要为它强推全量 preflight/备选/复核。
- 后续评估种子见 [EVALUATION.md](EVALUATION.md) 的 E15–E18 / N06（来自本次实战，**尚未执行**）。
- 仍缺：自动化的 preflight 脚本、资源租约的插件化、状态漂移 watcher。

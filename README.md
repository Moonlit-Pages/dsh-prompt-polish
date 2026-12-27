# 提示词优化（dsh-prompt-polish）

[简体中文](README.md) | [English](README.en.md)

![提示词优化：输入框内的「AI 润色」按钮把草稿改写成结构化提示词并写回，不自动发送](https://raw.githubusercontent.com/Moonlit-Pages/dsh-prompt-polish/main/docs/assets/dsh-prompt-polish-zh.png)

在 DeepSeek Harness 的输入框工具栏左侧加「**AI 润色**」按钮，带三档风格、可选会话上下文、请求详情、多步撤销与继续润色。结果写回输入框供你确认，**不会自动发送**。

> 当前 GitHub Release 为 `0.8.0`；npm latest 仍为 `0.6.0`，`0.8.0` 的 npm 发布需要维护者在本机输入一次性验证码。支持的 DSH 范围是 `^0.4.0-rc.1`，本次以 `0.4.0-rc.1` 为验证目标；79 项自动化测试和包预检均通过。最低 Node.js 版本为 20.11。

- **AI 润色**：把当前草稿发给 Host，用当前会话/工作区已配置的模型重写成更清晰、结构化、可执行的提示词，然后写回输入框；不自动发送。
- **下一步建议（0.8.0，本地规则 + 可选模型 + 本地个性化）**：本轮稳定结束、输入框为空且窗口在前台约 2 秒后，输入框上方可能出现一张建议卡片。模型建议支持每轮一次的「换一个」；连续忽略会冷却，低采纳会自动降频，模型建议长期无人采用时会暂停模型调用。点击「采用」才填入草稿，可继续修改，不会自动发送。
- **三档风格**：`结构化`（编号要求 + 输出形态）、`简洁`（最短无歧义版本）、`详细`（范围、约束、边界情况、验收标准）。选择会记住，只保存风格名，不保存正文。
- **多步撤销**：每次成功润色都会记录一步（最多 5 步），「撤销」逐步回退，不会重新调用模型；可连续点击回到最初草稿。
- **继续润色**：成功后按钮变为「继续润色」，以上一次结果为输入继续精炼；历史保留，仍可逐步撤销。
- **可选会话上下文**：默认关闭；选择「最近 3/5/10/20 轮」后，只把最近的人类/助手消息作为参考发给模型（排除 system/tool/项目内容），可在请求详情里看到轮数与字符数。
- **请求详情**：结果旁的 ⓘ 展示本次模型、风格、输入长度、上下文统计与实际 System Prompt，便于核对；仅前端内存展示。
- **可取消 + 耗时**：润色期间显示已用秒数，可随时取消；取消会恢复到上一步结果。
- **不覆盖手改**：润色返回前你继续打字，或润色后手动改了草稿，结果不会写入 / 撤销会拒绝执行，并明确提示原因。
- **保留原意与细节**：语言、代码块、行内代码、路径、URL、数字、引用文本都要求原样保留；只补结构、维度与验收标准，不编造事实。
- **空输入自动禁用；超过 12000 字提前禁用**并显示上限，不发请求。
- **失败可见**：模型未配置、超时、空结果、超长、模型失败、会话失效都有对应的错误条。
- **不记录正文**：按钮路径不落盘、不写日志、不创建会话事件；正文只随本次请求发给所选 provider。
- **中英双语**：界面与插件元数据提供中文、英文。

## 安装

### 从 GitHub Release 安装 0.8.0

`0.8.0` 目前通过 GitHub 发布。打开 [v0.8.0 Release](https://github.com/Moonlit-Pages/dsh-prompt-polish/releases/tag/v0.8.0)，下载并解压 **Source code (zip)**，然后在 DSH 的 **设置 → 插件 → 添加插件** 中选择解压后的目录并启用。也可以在本地 checkout 后执行 `plugin_manager(action: "install_bundle", target: "/绝对路径/dsh-prompt-polish")`。

重启 DeepSeek Harness；已有页面刷新后可加载新的客户端半。npm 上的 `0.6.0` 不包含 0.7/0.8 的刷新与本地个性化能力。

### 通过 npm 安装（推荐）

```sh
dsh plugin --profile web add @moonlitpages/dsh-prompt-polish@0.6.0
```

安装后重启 DeepSeek Harness；已有页面刷新一次即可加载客户端部分。`npm view @moonlitpages/dsh-prompt-polish version` 应返回 `0.6.0`；`npm view @moonlitpages/dsh-prompt-polish dist-tags.latest` 也应指向当前稳定版。npm 包的所有者与维护者为 `moonlitpages`（显示名 **Moonlit Pages**）。

> **必须写完整版本号，尤其在发布后 24 小时内。** pnpm 11 默认启用 `minimumReleaseAge`；只写包名、不锁版本的安装可能暂时回退到较旧版本。「发现」里的安装按钮会带上精确版本，不走这条未锁版本的回退路径。
>
> 若遇到版本回退或兼容报错：先在 **设置 → 插件** 卸载不兼容或过旧的版本，再使用上面的精确版本命令，或在「发现」中确认版本为 `0.6.0` 后安装。用精确版本安装时 pnpm 会把该版本写入 profile 的 `minimumReleaseAgeExclude`。若 profile 显式启用了 `minimumReleaseAgeStrict: true` 并报 `ERR_PNPM_NO_MATURE_MATCHING_VERSION`，请先在该 profile 的 `pnpm-workspace.yaml` 中加入：
>
> ```yaml
> minimumReleaseAgeExclude:
>   - '@moonlitpages/dsh-prompt-polish@0.6.0'
> ```
>
> 然后重试。不要给 `0.3.2` 授予 DSH 版本豁免来绕过兼容检查。

### 通过「发现」安装

1. 打开 **设置 → 插件**，在**实验性插件**中启用**自定义插件索引**。
2. 进入**发现 → 添加索引源**，填入下面的 HTTPS 地址：

   ```text
   https://moonlit-pages.github.io/dsh-prompt-polish/index.json
   ```

3. 搜索 **Prompt polish／提示词优化**，确认卡片来源是 npm 包 `@moonlitpages/dsh-prompt-polish`、版本为 `0.6.0` 或更高稳定版，再安装并启用。
4. 刷新页面；输入框工具栏左侧会出现「AI 润色」按钮和风格选择。

该索引由本仓库自行托管，不是 DeepSeek 官方索引。DSH 会检查索引格式和版本兼容性；索引中的说明由发布者提供。仓库用官方参考生成器根据 npm 发布版本生成索引，源列表在 [`market/plugins.txt`](market/plugins.txt)，维护步骤在 [`docs/PUBLISHING.md`](docs/PUBLISHING.md)。

> **独立的 npm 包：** 从 `0.3.2` 起，本项目发布在新的 scoped 包 `@moonlitpages/dsh-prompt-polish`。公共 npm 上不带 scope 的同名 `dsh-prompt-polish@0.1.0` 是另外的旧发行物，不由 Moonlit Pages 维护，也不是本仓库的当前版本或依赖。

### 通过插件面板

以下方式用于安装本地检出目录或开发中的版本：

1. 打开 **设置 → 插件 → 添加插件**。
2. 选择本目录（含 `package.json` 的目录）。
3. 启用后刷新页面；输入框工具栏左侧会出现「AI 润色」按钮和风格选择。

### 通过 CLI / Agent

把本目录作为 bundle 安装：

```text
plugin_manager(action: "install_bundle", target: "/绝对路径/dsh-prompt-polish")
```

安装后新会话生效；已有页面刷新一次即可加载客户端半。

## 使用

1. 在输入框写草稿（纯文本；空草稿、含引用、超过 12000 字时按钮禁用并说明原因）。
2. 选择风格：`结构化` / `简洁` / `详细`（默认结构化）。
3. 可选：选择上下文轮数（默认「无上下文」；开启后只发送最近的人类/助手消息，不含 system/tool/项目内容）。
4. 点「AI 润色」。输入框上方显示「正在润色提示词… + 秒数」和「取消」；完成后输入框被替换；不会发送。
5. 需要回退时点「撤销」，每点一次退一步（最多 5 步）；成功后按钮变为「继续润色」，可基于当前结果继续精炼。
6. 点结果旁的 ⓘ 查看本次请求详情（模型/风格/输入长度/上下文/实际 System Prompt）。
7. 润色失败时，输入框不动；输入框上方出现错误条，可关闭后重试（空白新会话页同样可见）。
8. 草稿被发送或清空时，历史窗口关闭；手动改过草稿后撤销按钮变灰，避免覆盖你的编辑。

草稿里含 `@文件` 引用时按钮会禁用：替换草稿会丢失引用芯片，因此宁可不让点，也不静默丢引用。

## 下一步建议（0.8.0）

1. 正常完成一轮对话。只有当前会话从运行中变为结束，且窗口在前台、输入框为空、没有引用或附件、没有待处理交互时，才会在约 2 秒后检查建议；打开一个早已结束的旧会话不会触发。
2. Host 只读取最近一个已提交回合的完整事件。本地规则先处理“最后一次工具结果失败”和“最终回答里有未勾选的 Markdown 待办（`- [ ] ...`）”两类明确证据；运行中、报错、中断、未结算的后台任务、需要用户补充信息或授权、代码围栏里的示例待办、疑似凭据都不会生成。
3. 可选模型路径默认**关闭**。将 `nextStepModel` 设为 `true` 后，本地规则没有命中时会基于限长、脱敏的证据包（最近 user/assistant 消息、目标、未完成待办、工具结果摘要、编辑目标路径）生成建议。模型必须返回严格 JSON，引用存在的证据编号；不存在的编号、编造的路径/命令/URL/数字、凭据形态内容、无效 JSON、空证据和时间到都丢弃，不给卡片。模型调用会把证据包发送给当前会话/工作区配置的 provider，并产生费用。
4. 建议显示在输入框上方，标为「本地规则」或「模型建议」并显示依据类别。等待期间它不会改变草稿，也不会发送任何内容。
5. 点击「采用」后，建议才写入输入框，光标位于末尾，可继续编辑后手动发送；点击「忽略」后同一回合不再提示。开始输入、发送或切到一个尚未结束的轮次时，当前建议会失效。
6. 模型建议支持「换一个」，每轮一次；本地规则保持确定性。10 分钟内连续忽略两次会暂停建议 10 分钟；7 天窗口内展示至少 10 次且采纳率低于 10% 时，最多每 6 小时展示一次；7 天内至少展示 8 次模型建议且从未采纳时，浏览器会暂停模型请求，改用纯本地规则，直到这些本地事件随时间过期。
7. 本地反馈只保存动作与时间戳，不保存建议正文、草稿或会话标识；关闭站点存储或清除站点数据可重置这些偏好。
8. 可用 `nextStep: false` 关闭全部建议。

## 模型选择

润色优先使用**当前会话已选中的模型**；没有会话模型时退回 profile 的 `agent-default-model`；两者都没有时提示「当前工作区未配置可用模型」。可以在配置里固定润色专用的 provider/model。

## 配置

在 profile 的 `cordis.patch.yml` 里覆盖 `id: prompt-polish` 的 `config`（整体替换，覆盖时请写全想保留的字段）：

```yaml
- id: prompt-polish
  config:
    maxInputChars: 12000
    maxOutputTokens: 4096
    timeoutMs: 60000
    temperature: 0.3
    provider: ''
    model: ''
    systemPrompt: ''
    contextDefault: false
    contextRounds: 5
    contextRoundsMax: 20
    maxContextChars: 4000
    maxContextMessageChars: 1200
    nextStep: true
    nextStepModel: false
    nextStepTimeoutMs: 8000
    nextStepMaxContextChars: 6000
    nextStepMaxTokens: 260
```

| 字段 | 默认值 | 说明 |
|---|---|---|
| `maxInputChars` | `12000` | 单次润色的输入字符上限；超过时前端直接禁用并提示，不发模型请求。范围 64–200000。 |
| `maxOutputTokens` | `4096` | 输出 token 上限。范围 64–32000。 |
| `timeoutMs` | `60000` | 端到端超时；到时中止模型请求并返回 504。范围 1000–300000。 |
| `temperature` | `0.3` | 采样温度，越低越保守。范围 0–2。 |
| `provider` / `model` | 空 | 固定润色路由；两个字段必须同时设置。留空则跟随会话模型。 |
| `systemPrompt` | 空 | 覆盖内置润色提示词；留空使用内置。上限 16000 字符。自定义后不再启用「近似无改写重试」。 |
| `contextDefault` | `false` | 是否默认开启会话上下文；界面仍可逐次切换。 |
| `contextRounds` | `5` | 默认上下文轮数。范围 1–50，且不超过 `contextRoundsMax`。 |
| `contextRoundsMax` | `20` | 前端可选的最大轮数。范围 1–100。 |
| `maxContextChars` | `4000` | 注入上下文的总字符预算；超出时从最旧消息开始丢弃。范围 500–20000。 |
| `maxContextMessageChars` | `1200` | 单条上下文消息的字符预算，超出保留头尾并标注截断。范围 100–10000。 |
| `nextStep` | `true` | 本轮稳定结束后是否运行本地规则并在输入框上方显示建议卡片。设为 `false` 关闭；不调用模型。 |
| `nextStepModel` | `false` | 本地规则没有证据时，是否调用当前会话/工作区的模型生成建议。开启后会把脱敏、限长的证据包发给所选 provider 并产生费用。 |
| `nextStepTimeoutMs` | `8000` | 模型建议的端到端超时，范围 1000–60000；超时后不显示卡片，本地规则不受影响。 |
| `nextStepMaxContextChars` | `6000` | 证据包总字符预算，范围 500–20000；超出时从低优先级证据开始丢弃。 |
| `nextStepMaxTokens` | `260` | 模型建议的输出 token 上限，范围 64–2048。 |

## Agent 工具

同一操作也注册为 Agent 工具 `polish_prompt`（参数 `prompt`，可选 `style`、`include_context`、`context_rounds`），与按钮共用同一段 Host 逻辑，返回润色后的纯文本。适合「帮我把这段提示词改好」这类请求。注意工具调用会进入会话记录；严格不落盘时请只用按钮。

## 请求链路

```text
浏览器按钮
  → POST api/dsh-prompt-polish/optimize   （文档相对路径，带浏览器会话）
  → 路由准入：connection.requestRejection（Host/Origin + 登录会话）
  → 解析模型：config 覆盖 → 会话模型 → profile 默认
  → llm.prepareCall → llm.stream → 拼装文本
  → 返回 { text, provider, model, meta }（meta 含实际 System Prompt、风格、上下文统计、重试次数）
```

另有 `GET api/dsh-prompt-polish/health` 用于自检（版本、限额、固定路由、可用风格、上下文上限）。前端启动时读取限额，用于「超长提前禁用」与上下文轮数选项。`GET api/dsh-prompt-polish/next-step?sessionId=...` 用同一套浏览器会话准入返回本地确定性建议；它通过 `sessionQuery.readSession()` 读取完整原始日志，不返回原始工具结果或完整提示词。

### 隐私

按钮路径不写日志、不落盘、不创建会话事件；草稿正文只作为 `POST /optimize` 的请求体发送给当前 provider。开启上下文时，最近的人类/助手消息也随该请求发送（不含 system/tool/项目内容），不落盘。风格与上下文轮数仅以 `structured|concise|detailed` 和数字存在浏览器 localStorage，不含正文。下一步建议的本地规则完全在本机推导，不调用模型、不联网、不另存正文；开启 `nextStepModel` 后，Host 会把脱敏、限长的证据摘要发送给所选 provider，但不会发送隐藏推理、原始工具输出、完整文件或凭据形态值，也不会另存建议正文。响应只含建议文本、来源、置信度、依据类别或证据编号与事件序号。0.7/0.8 的本地反馈只在浏览器 localStorage 保存 `shown`、`accepted`、`dismissed`、`refresh` 等动作与时间戳，不含正文。

## 限制

- 需要 Host 的 `llm` 服务与对应 provider 凭据；没有可用模型时按钮会报错而不是静默失败。
- 每次润色通常是一次真实模型调用；首次结果近似无改写时会再调一次重试。按所选 provider 计费，不做缓存。
- 非流式：等待完整结果后一次性写入；长提示词可能等待数秒到数十秒，输入框上方会显示「正在润色提示词…」。
- 不处理草稿中的 `@文件` 引用（含引用时禁用）。
- 三种风格共用同一套保留规则，但「简洁」仍会消除歧义，不保证与原文逐字相同。
- 撤销最多保留最近 5 步；更早历史不再保留。
- 上下文只读当前会话的 user/assistant surface；不读取项目文件、工具结果或 system prompt。
- 下一步建议的本地规则只覆盖「最后一次工具结果失败」和「最终回答中的未勾选待办」两类明确证据；模型路径默认关闭，开启后仍需存在足够上下文，且输出必须引用证据，否则不显示卡片。它不会调用模型重试，也不推断证据中没有的用户偏好。
- 视觉验证依赖实际页面：本仓库测试覆盖 Host 核心、HTTP 路由、客户端动作与槽位注册，不替代浏览器里的肉眼检查。

## 开发与测试

```sh
npm test          # optimizer / routes / context / client / next-step / next-step-model / config（79 项）
npm run preflight # 清单、bundle、locale、图标、主题 token 自检
```

目录：

- `lib/optimizer.js` — 提示词、模型调用、流拼装、输出清洗
- `lib/routes.js` — HTTP 路由、准入、边界与错误映射
- `lib/tool.js` — `polish_prompt` 工具
- `lib/index.js` — 装配、模型路由解析
- `lib/context.js` — 会话 surface 读取、过滤、头尾截断
- `lib/next-step.js` — 读取完整原始日志、确定性规则与建议对象
- `lib/next-step-model.js` — 证据包、模型调用、JSON/证据校验与降级
- `lib/client.js` — 浏览器 bundle（按钮、下一步建议卡片、风格/上下文、多步撤销、详情、错误条）
- `test/` — Node 测试；`scripts/preflight.mjs` — 分发自检

## 许可

MIT © 2026 Moonlit Pages

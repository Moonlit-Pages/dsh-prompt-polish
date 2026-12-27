# 发布与 npm 分发

这个仓库发布自己的 DSH 插件索引，不向 DeepSeek 提交“官方收录”申请。索引地址：

```text
https://moonlit-pages.github.io/dsh-prompt-polish/index.json
```

npm 包 `@moonlitpages/dsh-prompt-polish` 是独立的新包，也是规范分发渠道，所属账号为 `moonlitpages`（显示名 **Moonlit Pages**）。`docs/index.json` 由 DeepSeek Harness 官方参考生成器从 npm 注册表生成，属于静态构建产物，不手改。生成器读取 [`market/plugins.txt`](../market/plugins.txt)，列出所有未弃用、未设为私有且声明了 `dsh.bundle` 的发布版本。

## 发布新版本

1. 更新 `package.json` 的 SemVer、`lib/index.js` 的 `VERSION`、`CHANGELOG.md` 以及中英文 README 的版本号。展示元数据来自 `package.json` 的 `author`、`homepage`、`repository`、`keywords`、`icon`，以及 `locale/en.json`、`locale/zh.json`。
2. 运行 `npm test`、`npm run preflight`、`npm pack --dry-run`，确认中英文 README 和 `docs/assets/` 图片都进入发布包。
3. 提交版本改动并推到 `main`，然后在 npm 已登录为有发布权的维护者时发布当前稳定版：

   ```sh
   npm publish --tag latest
   npm view @moonlitpages/dsh-prompt-polish version dist-tags maintainers --json
   ```

   发布后 `version` 与 `dist-tags.latest` 必须都是新版本。如果某个新版本有问题，使用 `npm deprecate` 标记它；不要操作无 scope 的同名旧包。

   发布后 24 小时内 pnpm 11 的 `minimumReleaseAge` 仍在生效：用户若只写包名而不写版本，pnpm 会回退到较旧的成熟版本。因此文档、市场说明和排障步骤必须始终给出 `@X.Y.Z` 精确版本，不能建议用户省略版本号。旧版本与当前 DSH 不兼容时，用 `npm deprecate @moonlitpages/dsh-prompt-polish@OLD --otp <code>` 标记（需要维护者的一次性验证码）；官方生成器会跳过已弃用版本。不要把 DSH 版本豁免当作修复。

4. 在版本提交上创建 GitHub Release 和 `vX.Y.Z` tag，例如：

   ```sh
   gh release create vX.Y.Z --target <完整的 40 位提交 SHA> \
     --title "vX.Y.Z" --notes "Release notes for vX.Y.Z"
   ```

   npm 分发不依赖 Git tag，但 Release 保留可追溯的源码与变更记录。
5. 在 DeepSeek Harness 仓库中运行官方参考生成器：

   ```sh
   pnpm --filter @deepseek-ai/dsh-plugin-market-generator start \
     --input /absolute/path/dsh-prompt-polish/market/plugins.txt \
     --output /absolute/path/dsh-prompt-polish/docs/index.json \
     --title "Prompt Polish" \
     --description "Prompt polish for DeepSeek Harness"
   ```

   需要 `GITHUB_TOKEN` 时才采集 star 数；基本索引不依赖该指标。生成器只读取包，不安装或执行它，而且会在写出前用 `@deepseek-ai/dsh-plugin-market-index` 校验结果。非零退出码不能发布。生成器会列出 npm 上所有未弃用的兼容与不兼容版本；要停止展示旧版，先在 npm 上弃用它，不要手改 `docs/index.json` 隐藏版本。
6. 检查 `docs/index.json` 中最新版本的 `version`、`publishTimestamp`、`source.type`（应为 `npm`）、`source.registry`（若列出）、`engines.dsh` 和展示字段，然后单独提交：

   ```sh
   git add docs/index.json
   git commit -m "chore: publish vX.Y.Z market index"
   git push origin main
   ```
7. 发布后验证：在一个全新 profile 中使用精确版本安装（例如 `dsh plugin --profile verify add @moonlitpages/dsh-prompt-polish@0.4.0`），确认安装的是 `0.4.0` 且兼容；发布当天不要用省略版本号的安装来验证新版本，因为 pnpm 的 `minimumReleaseAge` 会回退到旧版。

## 所有权与独立性

发布账号为 `moonlitpages`，npm 显示名为 **Moonlit Pages**。`npm owner ls @moonlitpages/dsh-prompt-polish` 应只列出该账号。scope `@moonlitpages` 与旧的无 scope 包分离，因此不需要也不能通过新账号接管旧包。

公共 npm 上的 `dsh-prompt-polish@0.1.0` 是另一个旧发行物，不由本项目维护。不要对它执行弃用、删除、改 owner 或发布操作，也不要把它与本包混用。

## GitHub Pages

仓库的 Pages 从 `main` 分支的 `/docs` 目录部署，并强制 HTTPS。`docs/index.json` 必须是 UTF-8、直接返回 HTTP 2xx、不重定向；图标若被生成器内联，会随 JSON 一起发布。若生成器写入 `docs/icons/`，同目录一起提交。

部署后检查：

```sh
curl -fsS -D - -o /dev/null https://moonlit-pages.github.io/dsh-prompt-polish/index.json
curl -fsS https://moonlit-pages.github.io/dsh-prompt-polish/index.json
```

然后在干净的 DSH profile 里打开“发现”，添加上述 URL，确认最新兼容稳定版显示正确、确认框来源为 `@moonlitpages/dsh-prompt-polish` 以及 npm 注册表。安装后实际测试按钮、撤销、会话上下文和模型调用。

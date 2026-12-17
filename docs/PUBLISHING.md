# 发布插件索引

这个仓库发布自己的 DSH 插件索引，不向 DeepSeek 提交“官方收录”申请。索引地址：

```text
https://moonlit-pages.github.io/dsh-prompt-polish/index.json
```

`docs/index.json` 由 DeepSeek Harness 官方参考生成器生成，属于静态构建产物，不手改。生成器读取 [`market/plugins.txt`](../market/plugins.txt)，从 Git 的 release tag 和默认分支提取版本，再把每个版本固定到完整提交 SHA。

## 发布新版本

1. 更新 `package.json` 的 SemVer、`lib/index.js` 的 `VERSION`、`CHANGELOG.md` 和 README 的当前版本／兼容范围。展示元数据从 `package.json` 的 `author`、`homepage`、`repository`、`keywords`、`icon`，以及 `locale/en.json`、`locale/zh.json` 读取。
2. 在目标 DSH 运行时验证安装与界面，运行 `npm test`、`npm run preflight`。把版本提交推到 `main`。
3. 在**该版本提交**上创建并推送 `vX.Y.Z` tag，然后创建 GitHub Release，例如：

   ```sh
   gh release create vX.Y.Z --target <完整的 40 位提交 SHA> \
     --title "vX.Y.Z" --notes-file CHANGELOG.md
   ```

   生成器支持 `vX.Y.Z`、`X.Y.Z`、`<name>@X.Y.Z`。tag 上的 `package.json` 必须与版本匹配。
4. 在 DeepSeek Harness 仓库中运行官方参考生成器：

   ```sh
   pnpm --filter @deepseek-ai/dsh-plugin-market-generator start \
     --input /absolute/path/dsh-prompt-polish/market/plugins.txt \
     --output /absolute/path/dsh-prompt-polish/docs/index.json \
     --title "Prompt Polish"
   ```

   需要 `GITHUB_TOKEN` 时才采集 star 数；基本索引不依赖该指标。生成器只读取包，不安装或执行它，而且会在写出前用 `@deepseek-ai/dsh-plugin-market-index` 校验结果。非零退出码不能发布。
5. 检查 `docs/index.json` 中新版本的 `version`、`publishTimestamp`、`source.commit`、`engines.dsh` 和展示字段，然后单独提交：

   ```sh
   git add docs/index.json
   git commit -m "chore: publish vX.Y.Z market index"
   git push origin main
   ```

索引固定的是上一步发布提交，通常比“更新索引”的提交早一笔。这是预期的：如果把索引和它自身引用的提交放在同一笔提交里，就会形成无法满足的自引用。不要为了把索引塞进同一提交而改写已发布的 tag。

## GitHub Pages

仓库的 Pages 从 `main` 分支的 `/docs` 目录部署。`docs/index.json` 必须保持 UTF-8、直接返回 HTTP 2xx、不重定向；图标若被生成器内联，会随 JSON 一起发布。若生成器写入 `docs/icons/`，同目录一起提交。

部署后检查：

```sh
curl -fsS -D - -o /dev/null https://moonlit-pages.github.io/dsh-prompt-polish/index.json
curl -fsS https://moonlit-pages.github.io/dsh-prompt-polish/index.json
```

然后在干净的 DSH profile 里打开“发现”，添加上述 URL，确认 `0.3.1` 或更新版本显示正确、推荐的是兼容的稳定版本，并核对安装确认框里的 Git 仓库、完整提交和目录。安装后实际测试按钮、撤销、会话上下文和模型调用。

## npm 约束

公共 npm 注册表里的无 scope 名称 `dsh-prompt-polish` 只注册了旧版 `0.1.0`；本仓库当前版本通过 Git 发布。不要把它加入 `market/plugins.txt`，否则生成器的 npm 路线只能索引旧包。

如果以后确认拥有该 npm 名称并发布了当前版本，应先验证 `npm view dsh-prompt-polish version`、发布者、`dsh.bundle` 和 `engines.dsh`，再把来源列表中的 Git URL **替换**为 npm 包名。多个来源产生同名插件时，生成器只采用列表中靠前的来源。

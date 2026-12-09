# GitHub Pages 免费部署

网站内容已按本人后续指示更新并获准发布。当前仓库为 `mlizhi/mlizhi.github.io`，网站地址为 https://mlizhi.github.io/ 。该仓库已创建并按本人确认设置 GitHub Actions 发布源；后续按下面说明维护。

GitHub Free 可为公开仓库提供 GitHub Pages。采用项目站点时，网址为 `https://你的用户名.github.io/仓库名/`；个人站点仓库名需为 `你的用户名.github.io`。这是平台规则示例，不是已经为你创建的网址。[GitHub 官方建站说明](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

## 推荐方式：GitHub Actions

此方式仅发布 `site/`，并在 GitHub 上根据 JSON 自动生成中英文页面。获准发布后，工作流已配置为：推送网站相关修改到 `main` 时自动部署，并保留 `workflow_dispatch` 手动运行入口。

1. 在 GitHub 创建一个公开仓库，仓库名可自行选择。免费方案中，公开仓库里的源代码及数据也能被他人查看。
2. 只上传 `academic-homepage` 文件夹内的内容：`site/`、`scripts/`、`package.json`、说明文件和隐藏的 `.github/`、`.gitignore`。不要把外层任务目录、原始 Word、本地提取文件或核对材料上传。
3. 打开仓库 **Settings → Pages → Build and deployment**，将 **Source** 设置为 **GitHub Actions**。
4. 打开 **Actions → Publish academic homepage → Run workflow**，选择主分支后手动运行。
5. 等待 `build`、`deploy` 完成。正式地址会显示在部署结果和 **Settings → Pages** 中。
6. 分别访问中文首页、英文页面，检查照片、论文、手机菜单和 DOI 跳转。

工作流使用 GitHub 官方的 Pages 配置、上传和部署操作，只将 `site/` 作为部署产物；实际公开网址自动传入构建脚本，用于 canonical 和 sitemap。[GitHub 官方自定义工作流说明](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

### 使用 Git 上传（可选）

以下命令应在解压后的 `academic-homepage` 文件夹中执行。`YOUR_NAME`、`YOUR_REPOSITORY` 需要自行替换；这里不包含任何账号或凭据。

```bash
git init -b main
git add site scripts .github .gitignore package.json README.md DEPLOYMENT.md
git diff --cached --stat
git diff --cached --name-only
```

检查暂存内容确实只有网站项目后，再提交并推送：

```bash
git commit -m "Add bilingual academic homepage"
git remote add origin https://github.com/YOUR_NAME/YOUR_REPOSITORY.git
git push -u origin main
```

如果仓库已由 GitHub 初始化，请先克隆该仓库，将项目文件复制进去后正常提交；不要强制覆盖已有历史。

### 后续更新

修改 `site/data/site.json` 或样式后，先运行：

```bash
node scripts/build.mjs
node scripts/check.mjs
node scripts/serve.mjs
```

确认后提交修改到 `main` 即可自动部署，也可手动运行 **Publish academic homepage**。已录用论文正式发表后，应补齐日期、卷期、DOI 并把状态改为 `published`。项目状态不会按电脑日期自动变更，需要本人维护。

## 备选方式：不使用构建工作流

也可以把已生成的 `site/` **内部文件**放在一个独立公开仓库的根目录，在 **Settings → Pages** 中选择 **Deploy from a branch → main → /(root)**。要保留 `.nojekyll` 和 `en/`、`data/`、`assets/` 的结构。此方式在推送到发布分支后可能自动更新网站。

采用这种方式时，在本地填写正式 `site.url` 并重新构建，再复制生成文件；每次更新同样先构建。完整的维护源代码仍应保留在本地 `academic-homepage` 文件夹。两种发布方式选一种即可。

## 常见问题

- **访问 404**：核对仓库名、Pages Source 和工作流状态。发布目录顶层必须有 `index.html`。项目站点网址需要带仓库名。
- **样式或英文页丢失**：检查 `assets/` 与 `en/` 是否一并上传。网站已使用相对资源路径，兼容个人站点和项目子路径。
- **只改了 JSON，页面未变化**：手动发布工作流会自动构建；本地或分支发布须先运行构建脚本。
- **DOI/出版商页面无法打开**：期刊站点可能有网络、访问验证或订阅限制。网站提供正式出版页面，不代存期刊 PDF。
- **正式域名变更**：更新 `site.url` 后重新构建。使用 Actions 时，工作流提供的 Pages 地址优先于本地配置。没有默认自定义域名或虚构 canonical。

即使仅选择一个文件夹作为网站发布目录，公开仓库中其他被提交的文件仍可能被访问。不要把未公开资料放入仓库；构建检查不能代替对新增内容的人工确认。

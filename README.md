# 马玉凤的中英双语学术主页

纯 HTML、CSS、JavaScript 静态网站，默认中文。无前端框架、数据库、第三方 CDN、在线字体或访问统计。英文页面在 `site/en/index.html`，已生成的网页可直接使用，不需要安装依赖。

## 本地浏览

直接用浏览器打开 `site/index.html`，离线也能查看和切换语言。需要 HTTP 预览时，在本目录运行：

```bash
node scripts/serve.mjs
```

浏览器访问终端显示的本机地址，默认 `http://127.0.0.1:4173`。按 `Ctrl+C` 停止。端口被占用时运行 `node scripts/serve.mjs 4174`。预览服务器仅监听本机，且只提供 `site/` 中的文件。

## 日常更新

所有个人学术内容集中在 `site/data/site.json`。编辑后执行：

```bash
node scripts/build.mjs
node scripts/check.mjs
```

需要 Node.js 20 或更高版本，无须 `npm install`。也可使用 `npm run build`、`npm run check`、`npm run preview`。每次更新请同步修改 `site.updated` 为实际日期，例如 `2027-01-15`。刷新浏览器即可查看结果。

| 要修改的内容 | 数据位置 | 操作 |
| --- | --- | --- |
| 姓名、职称、单位、简介 | `profile` | 中英文分别修改 `zh`、`en`；论文中的作者姓名保留出版记录写法 |
| 四个研究方向 | `research.directions` | 每个方向维护中英文标题和一段 `summary` 简介，保持简洁 |
| 科研项目 | `projects` | 复制现有对象，使用唯一 `id`，更新名称、批准号、时间、依托单位及状态 |
| 论文 | `publications` | 复制相近论文对象，完整填写题名、作者、期刊、日期、卷期、页码或文章号、DOI 和出版页面 |
| 教育、任职 | `education` | 修改双语时间标签及学位、职位、导师；列表顺序由数组决定 |
| 荣誉 | `honors` | 添加年份、名称及授予单位，构建时按年份倒序 |
| 联系方式 | `contact` | 空字符串表示隐藏；仅填本人确认公开的邮箱、电话及主页链接 |
| 页面颜色、排版 | `site/assets/style.css` | 颜色在文件开头的变量中 |

### 添加论文

- `id` 必须唯一，建议使用期刊、年份及文章号组合。
- `status` 只能是 `published` 或 `accepted`。不要将未公开投稿放进数据文件，即使不显示，它也可能被下载。
- `year` 为正式出版年份；`date` 使用 `YYYY-MM` 或 `YYYY-MM-DD`，保持同一排序口径。列表按该日期倒序；已录用论文单独列示。
- `authors` 保持正式作者顺序，`Yufeng Ma`、`Ma Yufeng` 和 `马玉凤` 会自动加粗。
- `articleNumber` 用于文章编号，`pages` 用于页码；未知字段留空。DOI 只写 `10.…/…`，不要重复写 `https://doi.org/`。
- `url` 填 HTTPS 出版商/期刊原文页面。`selected: true` 会显示代表性论文标签，并进入筛选结果。
- 中文论文保留原始中文标题；已有官方英文题名和刊名时可填写 `titleEn`、`venueEn`。
- 已录用而未分配正式信息时，`year` 为 `null`，`date`、`doi`、`url`、卷期页码留空；正式发表后再更新状态和字段。

### 添加项目

`role` 严格区分：`pi`＝主持，`participant`＝参与，`proposal`＝参与申请。`principalInvestigator` 填真正的项目负责人。参与申请不能写成项目实施参与，也不能写成主持。`featured: true` 用于重点项目；未公开或不宜公开的项目不要存入数据文件。

### 替换证件照

1. 将准备公开的照片保存为 `site/assets/portrait.jpg`（或 PNG、WebP）。网站按照片原始比例显示。当前使用本人提供的 960×1440 照片，未经图像修改，原图未包含 EXIF 字段。
2. 把 `profile.photo` 从 `""` 改为 `"assets/portrait.jpg"`。
3. 同步填写 `profile.photoWidth` 和 `profile.photoHeight` 为照片像素宽高，预留正确比例，避免加载时页面跳动。
4. 重新构建。清空 `photo` 会恢复占位图。

### 添加联系方式

`contact.email` 填纯邮箱地址，`contact.phone` 填电话号码，分别生成邮件和拨号链接；`googleScholar`、`orcid`、`researchGate`、`facultyPage` 填完整 HTTPS 个人页面地址。空值不生成入口，不会显示虚假按钮或占位链接。不要用机构首页代替个人主页。

## 目录与发布

```text
site/                     唯一的网站公开目录
  index.html              中文页面（自动生成）
  en/index.html           英文页面（自动生成）
  data/site.json          统一维护的公开学术数据
  assets/                 本地样式、脚本、图标和未来的照片
scripts/build.mjs         零依赖页面生成脚本
scripts/check.mjs         内容结构、链接和公开目录检查
scripts/serve.mjs         本机静态预览工具
.github/workflows/        主分支更新时发布，也支持手动运行的 GitHub Pages 工作流
DEPLOYMENT.md             免费发布步骤
```

只修改数据文件和样式，不直接编辑自动生成的两份 HTML。双语页面在没有 JavaScript 时仍可阅读；JavaScript 仅增强移动菜单、导航高亮及论文筛选。切换语言会保留当前章节锚点。

基础 SEO 已包含独立语言页面、页面标题、摘要、语义结构、`hreflang`、Open Graph 和结构化个人资料。确定正式网址后填写 `site.url`，构建会生成 canonical 与站点地图；GitHub Actions 部署时会自动使用 Pages 的网址。

本轮内容已按本人指示完成，照片、邮箱和电话获准用于公开主页；GitHub 仓库为 [mlizhi/mlizhi.github.io](https://github.com/mlizhi/mlizhi.github.io)，发布地址为 [mlizhi.github.io](https://mlizhi.github.io/)。修改网站文件并提交到 `main` 后，GitHub Actions 会自动构建并部署。发布步骤见 [DEPLOYMENT.md](DEPLOYMENT.md)，已录用论文与正式发表论文保持分开，新增资料请核对其准确性和公开范围。原始 Word 与本地提取材料不属于本项目；不得将整个任务工作目录提交到 GitHub。`.gitignore` 只是辅助，提交前仍应查看实际暂存文件。

# GitHub 飙升榜晨报

一个本地静态网页，用来每天早上快速浏览 GitHub 最近一周或其他维度的热门仓库。

## 使用方式

直接打开 `index.html` 即可使用。

如果浏览器限制本地文件请求，也可以在当前目录启动一个静态服务器：

```powershell
python -m http.server 8765
```

然后访问：

```text
http://127.0.0.1:8765/index.html
```

## 功能

- 查看近 7 天新项目飙升榜
- 查看近 7 天高星活跃榜
- 查看近 30 天新项目榜
- 查看全站高星榜
- 按语言筛选仓库
- 按关键词搜索仓库
- 切换 Top 10 / Top 20 / Top 25
- 一键导出 Markdown 晨报

## 数据来源

数据来自 GitHub 官方 Search API：

```text
https://api.github.com/search/repositories
```

页面中的“近 7 天新项目飙升榜”会查询最近 7 天创建、并按 star 数排序的仓库。

## 文件结构

```text
github-rank-dashboard
├── index.html
├── styles.css
├── app.js
├── preview.png
└── README.md
```

## 注意事项

- 不需要安装依赖。
- 不需要开机自启。
- GitHub 未登录 API 有频率限制，如果刷新太频繁，可能需要稍后再试。
- 这个项目使用 GitHub Search API 排序，不是直接爬取 GitHub Trending 页面。

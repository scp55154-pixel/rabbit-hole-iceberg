# 中文兔子洞冰山图 · 补遗卷

> 作者：**☯️Lain☯️**

仿照 [中文兔子洞冰山图](https://iceberg.hezihezi.com/) 做的**公开在线补遗站点**。

原图是集体创作的冰山，收录 1488 条、八个层级、十五个分类。本卷只做一件事：
把**符合收录标准、却因为不够"广为人知"或还没被整理而落选**的条目补上来，并且要求这些条目**必须与中文或中文文化圈有关**
（大陆、港澳台、新马华人社群，或以中文文本、中文网络为载体）。猫脸老太太、北京 375 路那类全民梗原则上不收。
每条都带释义、分层理由与**可点开的证据链接 + 原文摘句**，越往下越冷、越偏、越难查。

当前收录 **72 条**，分布于八个层级（3 / 8 / 8 / 16 / 19 / 10 / 6 / 2），共 **165 条证据**，来自 10 个来源站。

## 在线浏览

站点是纯静态页，可直接部署到 GitHub Pages / Cloudflare Pages / Netlify / Vercel，
也可本地起一个静态服务器：

```powershell
node server.js 8460          # 浏览器打开 http://127.0.0.1:8460/
```

或双击 `启动网站.cmd`。零依赖，只需要 Node.js。

## 目录

```
rabbit-hole-iceberg-2/
├─ index.html                 ← 站点入口（GitHub Pages 根目录用）
├─ app/                       ← 站点本体
│  ├─ index.html              冰山图主页（搜索 / 分类筛选 / 层级跳转 / 悬浮卡 / 详情抽屉）
│  ├─ handbook.html           手册（收录标准、分层逻辑、分类口径、证据规范、作者版权）
│  ├─ css/style.css           全部样式
│  ├─ js/app.js               全部交互（无框架、无构建）
│  ├─ assets/iceberg.svg      图标
│  └─ data/entries.json       词条数据（由 tools/build.mjs 生成，勿手改）
├─ data/
│  ├─ BRIEF.md                撰稿与查证规范
│  ├─ research/m*.json        分批查证结果
│  ├─ extra.json              人工补录 / 修订
│  ├─ power-baseline*.json    电源设置基线
│  └─ power-restored.json     完成后的电源设置恢复记录
├─ tools/
│  ├─ build.mjs               合并 + 查重（对照原站 1488 条）+ 校验 → app/data/entries.json
│  ├─ audit-all.mjs           与原站的四类重叠审计（标题 / 描述提及 / 语义 / 内部重复）
│  ├─ dup-audit.mjs           标题层查重
│  ├─ substring-audit.mjs     子串重叠扫描
│  ├─ desc-mention-audit.mjs  检查词条名是否已出现在原站描述正文里
│  ├─ semantic-audit.mjs      与原站描述的 2-gram 相似度
│  ├─ verify.mjs              维基证据核对（摘句是否在正文里）
│  ├─ verify-links.mjs        逐条打开站外证据链接核对摘句
│  ├─ check-dup.mjs           单词条查重
│  ├─ webs.mjs                中文搜索引擎抓取（必应 / 搜狗 / 360 / 百度）
│  ├─ extract.mjs             网页正文抽取（支持 GBK）
│  ├─ find.mjs                在页面里定位关键词并打印上下文
│  ├─ patch.mjs               批量修订已收录条目
│  └─ prune-overlaps.mjs      按审计结果删改有重叠的条目
├─ tmp/original-*.json        原站 1488 条全表与描述（仅用于查重与审计）
├─ server.js                  本地静态服务器（127.0.0.1:8460）
└─ 启动网站.cmd               一键启动
```

## 数据格式

```jsonc
{
  "title": "词条名",              // ≤18 字，并列异名用「・」
  "tier": 2,                     // 1..8
  "category": "mystic-object",   // 15 个分类之一
  "desc": "120–200 字释义：是什么、出处与年代、怪在哪里、目前的定论或争议",
  "keywords": ["用于站内搜索的关键词"],
  "aliases": ["别名"],
  "tierWhy": "一句话说明为什么放这一层",
  "evidence": [
    { "label": "眉山市政府 · 央视探秘迷魂凼", "url": "https://…", "type": "official",
      "quote": "来源正文中真实存在的一整句（录入时已核对）" }
  ]
}
```

`build.mjs` 也接受只写 `"wikiTitle": "条目名"` 的维基证据，运行时自动生成规范 URL。

## 收录标准（五条同时满足）

1. 有可查证的公开来源，且至少一条带**能在原文里原样找到的摘句**；
2. **与原站 1488 条不重复**——同名、别名、分项、以及"原站已作为长条目一部分收录"的，都不单列；
3. 与中文或中文文化圈有关；纯属外国且已在中文互联网高度普及的不收；
4. 属于怪谈、都市传说、超自然事件、未解之谜、民俗方术、边缘科学、志怪文献、诡异创作物之一；
5. 不侵害个人隐私、不涉过重的政治、不做血腥与色情猎奇。

## 重新生成与自检

```powershell
node tools/build.mjs          # data/research/*.json + data/extra.json → app/data/entries.json
node tools/audit-all.mjs      # 与原站的四类重叠审计
node tools/verify-links.mjs   # 逐条打开站外证据链接核对摘句
node tools/check-dup.mjs "标题" "标题2"
```

## 版权

词条释义与本站代码由 ☯️Lain☯️ 整理撰写，可自由引用与转载，请注明作者与来源。
证据链接指向的第三方内容版权归各来源所有。若发现释义有误、链接失效，或认为某条不应收录，欢迎提 issue。

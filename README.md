# 开发工具箱 / Developer toolbox

一个面向 DeepSeek Harness Web 的本地页面插件。在侧栏点击 **开发工具箱**，即可在当前页面中完成常见的格式转换、编码、生成、正则测试和文本对比，无需切换到外部网站。

源码仓库：[github.com/iskyrainy/dsh-dev-toolbox](https://github.com/iskyrainy/dsh-dev-toolbox)。

## 功能

- **JSON 工具**：解析、校验、格式化（2 空格、4 空格或 Tab）、压缩、压缩并转义（带外层引号的单行 JSON 字符串）、键排序、语法高亮和可折叠树形视图。无效 JSON 会显示解析器信息和可用的行列位置。
- **时间戳工具**：实时显示秒级/毫秒级时间戳；在时间戳与本地或 UTC 日期时间之间双向转换，支持自动识别单位、ISO 8601 和相对时间。
- **Mermaid 图表**：内置 Mermaid 11.17.2，代码变化后自动解析和渲染；支持缩放、复制源码，以及导出 SVG 或 PNG。
- **编解码**：Base64（含 UTF-8 与 URL 安全模式）和 URL 编解码（组件或完整 URL）。
- **哈希**：通过 Web Crypto 计算 SHA-1、SHA-256、SHA-384 或 SHA-512 摘要。
- **UUID 与随机**：批量生成 UUID v4（随机）或 v7（时间有序）；在带 `-` 与不带 `-` 的 UUID 之间互转；在 UUID 与数据库二进制（16 字节、`0x` 十六进制，按 UUID 字节顺序/大端，支持常见分隔符）之间互转；以及基于加密安全随机源的随机字符串。
- **正则测试**：实时测试 JavaScript RegExp，高亮匹配并列出位置与分组，支持 `g`、`i`、`m`、`s`、`u` 标志。
- **文本对比**：逐行并排比较两段文本，统计新增和删除的行。

## 使用与保存

- 插件在侧栏增加一个名为 **开发工具箱** 的入口，并在主区域打开同名页面；关闭插件后入口与页面都会移除。
- 工具输入和选项会保存在当前浏览器的 `localStorage` 中（键前缀 `dsh-dev-toolbox:v1:`），写入在短暂停顿后进行，切换工具或关闭页面时会补写；存储不可用时仅保留内存状态。带“清空”按钮的工具会清除该工具当前内容（正则测试只清测试文本，文本对比会清空两侧）；载入示例会覆盖当前输入。清空与载入示例都会立即生效，且无法撤销。删除这些键可重置工具箱。
- 所有工具都在浏览器内处理输入，本插件不会把输入发送给任何服务器。
- Mermaid 和文本对比使用的 jsdiff 已打包进客户端，不依赖外部 CDN 或运行时安装。

## 限制

- 复制依赖 Clipboard API，哈希计算依赖 Web Crypto；在非安全上下文（如通过局域网 HTTP 访问）中会给出不可用提示。
- 时间戳转换按浏览器的本地时区解释日期时间；页面会显示浏览器时区和所选日期的 UTC 偏移（无有效日期时显示当前偏移）。
- JSON 使用浏览器的 `JSON.parse` 和 `JSON.stringify`，数字遵循 JavaScript 的 IEEE-754 语义；超出安全范围的大整数或指数可能丢失精度。
- 正则求值、JSON 解析/格式化和文本对比都在主线程执行；超大输入或具有灾难性回溯的正则可能让页面变慢。
- Mermaid 的 PNG 导出依赖浏览器的 Canvas 和 SVG 光栅化能力。PNG 使用当前主题背景，SVG 保留透明背景。
- Mermaid 配色从当前主题派生；无法解析的自定义颜色会回退到对应的浅色或深色默认调色板。
- Mermaid 的自定义图标包和外部主题未配置；依赖外部资源的特殊图表可能无法按预期显示。
- Mermaid 11.17.2 已随插件打包，客户端脚本约 3.5 MB，首次打开插件时需要加载。
- 界面文案提供简体中文和英文；其他语言会回退到英文。

## 安装与开发

npm 包名为 `@iskyrainy/dsh-dev-toolbox`，兼容范围为 DSH `0.3.0-rc.3` 及以上、`0.4.0` 之前（见 `engines.dsh`）。在 Open Plugin Market 收录后，可在 **插件 → 发现** 中添加索引源 `https://dshopen.org/index.json`，搜索 **Developer toolbox** 安装；本地开发时可在 **插件 → 添加插件** 中选择本目录，或使用 DSH 的插件管理工具安装本地目录。已在 DSH 0.3.0-rc.3 / Web / Linux / Node 24 上验证。

本地构建和检查（建议使用 DSH 自带的 Node.js，已在 Node 24 上验证）：

```bash
npm install
npm run build     # 生成浏览器端 client.js
npm test          # 运行 JSON、时间戳、编解码、哈希、UUID、正则、对比、主题、文案和存储测试
npm run check     # 检查清单、语言元数据、图标、构建产物与槽位注册所需文件
```

`npm run verify` 会依次运行构建、测试和检查。源代码位于 `src/`，打包后的客户端产物是 `client.js`。

## 许可

本项目以 MIT 许可证发布。打包的第三方组件及其许可证见 `THIRD_PARTY_NOTICES.md`。

---

# Developer toolbox

A local page plugin for DeepSeek Harness Web. Open **Developer toolbox** from the sidebar to parse and format JSON, convert timestamps, render Mermaid diagrams, encode data, hash text, generate UUIDs and random strings, test regular expressions, and compare texts without leaving the page.

Source: [github.com/iskyrainy/dsh-dev-toolbox](https://github.com/iskyrainy/dsh-dev-toolbox).

## Features

- **JSON tools**: parse, validate, format (2 spaces, 4 spaces, or Tab), minify, minify and escape (a single-line quoted JSON string), sort keys, syntax-highlight, and inspect a collapsible tree. Invalid JSON reports the parser message plus line and column when available.
- **Timestamp tools**: live seconds and milliseconds; two-way conversion between timestamps and local or UTC date-times; auto unit detection, ISO 8601, and relative time.
- **Mermaid diagrams**: Mermaid 11.17.2 is bundled; source changes render automatically. Zoom, copy source, and export SVG or PNG.
- **Encode & decode**: Base64 (UTF-8 and URL-safe) and URL encoding/decoding (component or full URL).
- **Hash**: SHA-1, SHA-256, SHA-384, and SHA-512 through Web Crypto.
- **UUID & random**: UUID v4 (random) and v7 (time-ordered) in batches; conversion between dashed and compact UUIDs; conversion between UUIDs and 16-byte database binary (represented as `0x` hex in UUID byte order, big-endian, accepting common separators); plus random strings from a cryptographically secure source.
- **Regex tester**: test JavaScript RegExp live, highlight matches, and list positions and groups with `g`, `i`, `m`, `s`, and `u` flags.
- **Text diff**: compare two texts line by line with a side-by-side view and added/removed counts.

## Usage and storage

- The plugin adds one sidebar entry, **Developer toolbox**, and opens its page in the main area. Turning the plugin off removes both.
- Tool inputs and preferences are saved in this browser's `localStorage` under keys prefixed with `dsh-dev-toolbox:v1:`. Writes settle after a short pause and flush when switching tools or closing the page; if storage is unavailable, the page keeps state in memory. Tools with a **Clear** button clear their current content (the regex tester clears only its test text; the diff clears both sides). Sample buttons replace the current input. Clear and sample actions take effect immediately and cannot be undone. Remove those keys to reset the toolbox.
- All tools process input in the browser; this plugin does not send inputs to any server.
- Mermaid and the jsdiff package used by the text diff are bundled into the client, with no runtime CDN or installation.

## Limitations

- Copying uses the Clipboard API and hashing uses Web Crypto; insecure origins such as plain HTTP on a LAN report these capabilities as unavailable.
- Date-time conversion uses the browser's local time zone; the page shows the browser zone and the UTC offset of the selected date (or the current offset when no valid date is selected).
- JSON uses the browser's `JSON.parse` and `JSON.stringify`, so numbers follow JavaScript's IEEE-754 semantics; very large integers or exponents may lose precision.
- Regex evaluation, JSON parsing/formatting, and text diff run on the main thread; very large inputs or catastrophically backtracking patterns can slow the page.
- Mermaid PNG export depends on browser Canvas and SVG rasterization. PNG uses the current theme background; SVG keeps a transparent background.
- Mermaid's palette is derived from the current theme; unparseable custom colors fall back to the built-in light or dark palette.
- Mermaid icon packs and external themes are not configured; diagrams that rely on external resources may not display as expected.
- Mermaid 11.17.2 is bundled, so the client script is about 3.5 MB and loads the first time the plugin opens.
- Interface copy is available in Simplified Chinese and English; other languages fall back to English.

## Install and development

The npm package name is `@iskyrainy/dsh-dev-toolbox`; the compatible DSH range is `0.3.0-rc.3` and later, before `0.4.0` (see `engines.dsh`). Once listed in Open Plugin Market, open **Plugins → Discover**, add the index source `https://dshopen.org/index.json`, and install **Developer toolbox**. For local development, choose this directory in **Plugins → Add plugin**, or install the local directory with the DSH plugin tools. Verified on DSH 0.3.0-rc.3 / Web / Linux / Node 24.

Build and check locally (Node from the DSH runtime is recommended; verified on Node 24):

```bash
npm install
npm run build     # emits the browser client.js
npm test          # JSON, timestamp, codec, hash, UUID, regex, diff, theme, copy, and storage tests
npm run check     # manifest, metadata, icon, client artifact, and registration files
```

`npm run verify` runs the build, tests, and checks in order. Source code lives in `src/`; the built client is `client.js`.

## License

MIT. See `THIRD_PARTY_NOTICES.md` for bundled third-party components and their licenses.

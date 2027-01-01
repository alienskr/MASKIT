# MASKIT

在分享截图前，用贴纸、文字或实色块遮住姓名、头像和私密信息。图片只在本机处理，可按原图尺寸导出。

Cover names, faces, and private details before sharing a screenshot. MASKIT edits images locally and exports them at their original resolution.

[中文](#中文) · [English](#english) · [Windows x64 ZIP](https://github.com/alienskr/MASKIT/archive/refs/heads/main.zip) · [Offline HTML](https://github.com/alienskr/MASKIT/raw/refs/heads/main/MASKIT.html) · [启动动画 / Startup video](./MASKIT-Unlock.webm)

![MASKIT 编辑器及贴纸库 / MASKIT editor and sticker library](docs/editor.png)

## 中文

### 开始使用

- **Windows 桌面版**　[下载 ZIP](https://github.com/alienskr/MASKIT/archive/refs/heads/main.zip)，完整解压后双击 `MASKIT.exe`。请保留同目录下的三个 DLL、`app/` 和 `Hana/`。运行环境为 Windows x64、.NET Framework 4.8 和 Microsoft Edge WebView2。
- **离线网页版**　[下载 MASKIT.html](https://github.com/alienskr/MASKIT/raw/refs/heads/main/MASKIT.html)，用 Chrome 或 Edge 打开。单个文件已包含贴纸、字体和代码，无需启动服务器。

两个版本都支持浅色和深色主题。点击启动画面或按 `Esc` 可跳过约一秒的解锁动画。也可以在启动时直接粘贴截图。

### 遮挡一张截图

1. 把 PNG、JPG 或 WebP 拖进画布，或按 `Ctrl + V` 粘贴截图。
2. 从贴纸库直接拖到要遮住的位置。内置 16 张贴纸，包含 4 张 Hana 表情。也可以导入自己的图片，或在「文字」里设置文案、底色和字色。
3. 拖动贴纸移动位置，拖四角等比缩放，拖边框中点拉伸，拖上方圆点旋转。多张贴纸重叠时可以调整图层顺序。
4. 按 `Ctrl + S` 打开导出预览，检查遮挡范围，保存 PNG 或 JPG。导出的图片已合并所有贴纸，原图不变。

**遮挡敏感信息时，请用实色遮挡条或开启「实色底板」。** 透明贴纸的轮廓和空隙可能露出原图。请检查导出结果，只分享确认过的副本。

自定义贴纸和主题设置保存在本地。桌面版使用 `%LOCALAPPDATA%\MASKIT\WebView2`，浏览器版使用当前浏览器的本地存储，两者相互独立。编辑中的原图和布局不会自动保存，请在刷新或关闭前导出。

## English

### Get started

- **Windows desktop** — [Download the ZIP](https://github.com/alienskr/MASKIT/archive/refs/heads/main.zip), extract the entire folder, and run `MASKIT.exe`. Keep the three DLLs, `app/`, and `Hana/` alongside the executable. Requires Windows x64, .NET Framework 4.8, and the Microsoft Edge WebView2 Runtime.
- **Offline browser** — [Download MASKIT.html](https://github.com/alienskr/MASKIT/raw/refs/heads/main/MASKIT.html) and open it in Chrome or Edge. The file includes the editor, stickers, and font. No local server is required.

The interface is in Simplified Chinese. Both versions support light and dark themes. Click the opening animation or press `Esc` to skip it. You can also paste an image during startup.

### Mask a screenshot

1. Drop a PNG, JPG, or WebP file onto the canvas, or paste a screenshot with `Ctrl + V`.
2. Drag a sticker directly onto the image. Choose from 16 built-in stickers, including four Hana expressions. Use **导入贴纸** to add your own image or **文字** to create a text label with custom colors.
3. Drag a sticker to move it. Use a corner to scale, a side handle to stretch, and the top handle to rotate. Reorder overlapping stickers with the floating toolbar.
4. Press `Ctrl + S` to preview the result and save a flattened PNG or JPG. The original file stays unchanged.

**For sensitive information, use a solid bar or enable 实色底板 (opaque backing).** Transparent edges and gaps can reveal parts of the original. Check the exported copy before sharing it.

Custom stickers and theme preferences stay on your device. The desktop app stores them under `%LOCALAPPDATA%\MASKIT\WebView2`. The browser keeps a separate local library. Export before closing or refreshing because the current image and layout are not autosaved.

## 快捷键 / Shortcuts

| 操作 | Action | Keys |
| --- | --- | --- |
| 打开图片 | Open an image | `Ctrl + O` |
| 粘贴截图 | Paste a screenshot | `Ctrl + V` |
| 复制选中贴纸 | Duplicate a sticker | `Ctrl + D` |
| 切换贴纸 | Select previous / next sticker | `[` / `]` |
| 微调位置 | Nudge a sticker | 方向键 / Arrow keys |
| 撤销 / 重做 | Undo / redo | `Ctrl + Z` / `Ctrl + Y` |
| 适应画布 | Fit to canvas | `0` |
| 导出图片 | Export | `Ctrl + S` |

## 开发 / Development

桌面版直接读取 `app/` 和 `Hana/`。修改界面、样式或编辑逻辑后刷新即可。重新构建桌面程序前请先退出 MASKIT。首次构建桌面版需要联网下载指定版本的 WebView2 SDK。

The desktop app loads `app/` and `Hana/` directly. Reload after editing the HTML, CSS, or JavaScript. Close MASKIT before rebuilding its Windows shell. The first desktop build downloads the pinned WebView2 SDK from NuGet.

| 任务 / Task | 命令 / Command |
| --- | --- |
| 更新单文件网页 / Bundle the standalone HTML | `node build.mjs` |
| 构建桌面程序 / Build the Windows shell | `./desktop/build.ps1` |
| 生成图标 / Generate the icon | `node desktop/icon.mjs` |
| 构建动画预览 / Build the motion preview | `node build.mjs` then `node motion/build.mjs` |

安装 Python Playwright、Chrome 和 Edge 后，可以在项目根目录运行以下检查。

With Python Playwright, Chrome, and Edge installed, run the checks from the repository root.

```powershell
python test/startup.py
python test/editor.py
python test/drag.py
python test/layout.py
```

## 素材与说明 / Credits

- 界面与动效 / UI and motion — `endfield-ui-skill`.
- Hana 贴纸来自项目作者提供的表情包，使用 AI 去除背景。The Hana stickers use artwork supplied for this project with AI-assisted background removal.
- 字体 / Typeface — [Saira, SIL Open Font License 1.1](app/Saira-OFL.txt).
- Microsoft WebView2 — [License](WebView2-LICENSE.txt) · [Notices](WebView2-NOTICE.txt).

# 开发说明

观鱼的工程标识为 `guanyu`，技术栈为 Vite、vite-plugin-monkey、TypeScript 和 Svelte 5。用户使用入口见 [README](../README.md)，功能契约见 [FEATURES](FEATURES.md)，模块与接口适配见 [ARCHITECTURE](ARCHITECTURE.md)。

## 本地构建

Node.js 版本需满足 `package.json`：`^20.19.0 || ^22.12.0 || >=24.0.0`。

在仓库根目录执行：

```powershell
npm ci
npm run build
```

GitHub 渠道完整脚本为 `dist/douyu.guanyu.user.js`，更新元数据为 `dist/douyu.guanyu.meta.js`；构建同时生成包含四套 CDN 脚本的精简 npm 压缩包与 `SHA256SUMS`。通过用户脚本管理器导入完整脚本；管理器不支持文件导入时，可新建脚本，将完整产物粘贴进去并保存。启用后重新打开斗鱼直播间。

生产元数据按安装渠道分别使用 GitHub、Fastly、Quantil、默认 jsDelivr 或 jsdmirror 的更新与下载入口；npm 包名为 `guanyu-douyu`，CDN 更新受缓存与管理器检查周期影响。开发服务使用独立安装项，具体地址与发布流程见[发布说明](RELEASING.md)。

## 开发调试

```powershell
npm run dev
```

服务固定在 `http://127.0.0.1:5173`，端口被占用时直接报错，不自动打开浏览器。通过用户脚本管理器安装服务提供的“开发 · 观鱼”，并保持服务运行；它支持热更新，不递增生产版本。开发项与生产项为独立安装项，在同一页面调试时只启用其中一个。

用户脚本元数据匹配斗鱼主站和鱼吧。以数字开头的房间路径、`/beta/*` 和 `/topic/*` 在 `document-start` 尝试接入首路画质，其他功能等 DOM 就绪后启动。主站普通页面和鱼吧只启动每日任务，鱼吧通过内部主站框架复用同源调度，其他内嵌页面跳过启动。Chromium 版油猴的 UserScripts API Dynamic 支持直接早期注入，默认的消息式注入可能赶不上。GM 跨源权限限定 `douyu.com` 与 `douyucdn.cn`。

## 控制台功能日志

控制台默认显示版本和实际故障。等待登录、初始化、任务间隔或原生面板出现时，进度在对应功能的状态栏查看。播放器自动恢复和预览切换会在尝试完恢复路径后报告仍存在的问题。

排查时可开启“外观与通用 → 排查与重置 → 输出详细调试日志”，在 Console 筛选 `观鱼`。开启后可查看功能就绪和执行结果。故障日志按 `[观鱼][分类][功能][阶段]` 标记，正文给出适用的房间、操作、原因和影响。同一阶段的相同故障跨重试只输出一次，恢复后再次发生时重新记录。分享日志时请移除 Cookie、令牌及完整接口响应。

## 检查命令

| 命令 | 检查范围 |
| --- | --- |
| `npm run check` | Svelte、TypeScript、Vite 配置与构建脚本 |
| `npm run test:sign` | 鱼吧、客户端连签与补签、星推荐红包领取、共享调度、粉丝家园与任务中心契约 |
| `npm run test:settings` | 设置预览、保存、放弃恢复与预览人数确认边界 |
| `npm run test:backpack` | 续牌数量、逐房赠送状态与账号切换隔离 |
| `npm run test:playback` | 官方整改通知的原因与扣分解析，不将缺失信息或时长作为扣分 |
| `npm run test:release` | 日期版本、公历校验、北京时间日界线与 tag 一致性 |
| `npm run build` | 类型检查、生产打包、各渠道元数据与代码一致性、语法、许可及实际 npm 包清单 |
| `npm run version:next` | 按北京时间准备下一版并写入 `version.json` |
| `npm run release:check` | 在发布工作流中核对 tag 与版本文件 |
| `npm run release:verify` | 发布后实测五个渠道的安装/下载和更新地址、HTTP 状态、版本及代码一致性 |

源码或依赖改动运行 `npm run check`；构建配置、入口、权限和分发改动运行 `npm run build`。根据受影响的功能运行对应契约检查。文档与截图修改核对内容、链接和图像即可。

真实页面适配只使用内置浏览器中的斗鱼页面，可直接注入构建产物；播放器相关交互在网页全屏下验收。直接注入不能替代用户脚本管理器安装、GM 跨源桥接和开发 HMR 的独立验收。类型、接口契约、真实 DOM、实际播放与人工听感分别记录证据，具体交互清单见 [UI 规范](UI.md#交互验收)。

## 版本与产物

生产版本保存在 `version.json`，格式为 `YYYY.<月×100+日>.N`：例如 `2026.1108.3` 表示 2026 年 11 月 8 日第 3 版，1 月 8 日使用 `108`，不保留前导零。该格式同时用于 npm、用户脚本和 GitHub tag。准备新版本时执行 `npm run version:next`；北京时间同日递增序号，跨日从 1 开始，日期不能倒退。普通构建始终使用已保存版本，不写回版本文件。

`dist/npm/` 是 npm 发布包的生成目录，只有四套 CDN 完整脚本与元数据、精简 README、LICENSE 和发布清单，不含工程依赖、截图、源码或历史版本。默认 jsDelivr 使用包内 `dist/`，其余渠道使用对应子目录。根 `package.json` 保持 `private: true` 和开发工程版本，生产包的版本来自 `version.json`。这些构建产物均不提交到 Git。

生产脚本使用 Oxc 压缩代码，再由 esbuild 缩短变量名、压缩空白并在约 200 字节处换行；长字符串使用合法续行，元数据头保持原样。保留必要许可，不启用属性重命名、unsafe 压缩或 eval 解包。小鱼源文件为 `assets/brand/guanyu.svg`：页面继续内联，管理器图标通过 jsDelivr 按发布 tag 读取仓库文件。仓库文档、截图和历史设计稿不进入运行包。

## 文档配图

README 的图片保存在 `docs/images/`。功能截图取自真实斗鱼页面，脚本版本为 `2026.11.08.3`。页面以 1600×1000 CSS 像素、2 倍像素密度渲染，保存无损 PNG 后裁到功能主体；细节图保留原始像素，不放大小图。README 中的缩略图链接到原图。

| 图片 | 内容与尺寸 |
| --- | --- |
| `team-editor.png` | 名单编辑器，2096×1520 |
| `team-layout.png` | 页面分组，2880×1096 |
| `multiscreen.png` | 网页全屏下的四路实际播放，2440×1784 |
| `multiscreen-volume.png` | 独立音量滑条，600×580 |
| `multiscreen-menu.png` | 画质与定点换房菜单，1280×620 |
| `multiscreen-picker-before.png` / `multiscreen-picker-after.png` | 官方大图选房与观鱼紧凑选房、快速取消的同区域局部对比，各 900×460 |
| `multiscreen-volume-before.png` / `multiscreen-volume-after.png` | 独立音量关闭与开启后的同区域局部对比，各 360×400 |
| `multiscreen-avatar-before.png` / `multiscreen-avatar-after.png` | 始终显示与仅显示头像的同区域局部对比，各 510×220 |

团播来自活动 59174；人物、队长、队员和红蓝队分配仅用于演示，不代表真实活动关系。四屏总览使用公开房间 71415、84452、5324055 和 302928；局部对比使用 71415、80432、320155 和 12485490，音量示例为午夜抹抹茶的 60%。选房前后保留同一候选来源，“开启前”恢复官方面板样式并隐藏观鱼已选栏，“开启后”展示紧凑布局与已选栏。其他两组仅切换对应设置，等待显示动画结束后拍摄。配图更新时保留这一说明，并备份、恢复演示用的设置与名单。

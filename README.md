# 人类补完公司 · Human Completion Inc.

一款在浏览器中运行的工厂经营游戏。玩家在地下厂房布置设备和运输线，完成培养、组装、质检与交付。游戏使用 Canvas 2D 渲染，Node.js 服务负责本地预览和排行榜。

## 本地运行

推荐使用 Node.js 24 和随附的 npm。使用有权访问私有仓库的 GitHub 账户执行以下命令。

```sh
git clone https://github.com/Gencom0721/human-completion-inc.git
cd human-completion-inc
npm ci
npm run build
npm start
```

打开 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。端口可通过环境变量 `PORT` 调整。修改源码后重新运行 `npm run build` 并刷新页面。榜单数据保存在本机的 `local/` 目录中。

构建会生成根目录的 `game.js` 和静态站点 `dist/`。仅部署静态站点时不包含排行榜服务。常规构建不需要 Blender、Git LFS 或 API 密钥。

## 战役《人类复兴计划》

首页进入「人类复兴计划」，选中亮起的站点，点「接管车间」。第一关在金色缺口补上一格向右的传送带，再点「正式生产」。点击任务名查看配方、设备限制、履历条件与三星目标。战役包含六章 60 个主线站、6 个隐藏站和独立的每日特派。存档与最佳布局保存在当前浏览器。

[逐关清单与复算报告](docs/人类复兴计划.md) · [生成器与规则](docs/战役开发.md) · [选关美术来源](docs/revival-art.md)

## 目录与资源

- `src/` 包含界面、模拟、地图、摄像机与渲染代码。`server.mjs` 是本地服务入口。
- `assets/` 包含游戏直接使用的精灵、动画图集、字体与字体授权文件。
- `work/originals/` 保存七张 PNG 原稿，`work/ref0.png` 至 `work/ref4.png` 是五张角色参考图。`art/` 保存 Blender 场景、材质、纹理、动画和模型，包括 [HC07 源文件](art/blender/source/HC07.blend) 与 [GLB 模型](art/models/HC07.glb)。
- `tools/` 包含构建和美术处理脚本。Blender 导出到 `public/assets/` 的同内容副本无需提交。动作与图集说明见[设备动态化](docs/设备动态化.md)。

## 开发检查

`npm test` 运行模拟逻辑测试。完成构建后，可按需运行 `npm run test:browser`、`npm run test:camera` 或 `npm run test:performance`。浏览器检查需要本机安装 Chrome、Chromium 或 Edge，必要时用 `CHROME_PATH` 指定可执行文件。截图和报告写入本地的 `work/` 或 `deliverables/`。

运行 `npm run test:campaign` 复算战役，`npm run test:campaign:browser` 检查三种屏幕的首关交互，`npm run test:campaign:tour` 在隔离存档中逐站验证正式生产和解锁。

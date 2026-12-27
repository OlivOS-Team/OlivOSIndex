Hero 截图占位目录

把两张 16:9 的界面截图放到本目录，文件名分别为：

  hero-1.png   左上 / 后层（当前：OlivOS 托盘实例列表）
  hero-2.png   右下 / 前层（当前：OlivOS WebUI 仪表盘）

建议分辨率 1920×1080 或 2560×1440（16:9）。
未放置图片时，首页 Hero 会显示同比例的占位框（带文件名提示）；
放入图片后刷新页面即可自动显示。

若使用 jpg / webp 等其他格式，修改 src/components/HeroScreenshots.jsx
里的 HERO_SHOTS 路径即可。

第二视图（4 栏「描述 + 截图」左右交替）截图预留位置：

  feature-1.png   第 1 栏（描述在左、截图在右；当前：多平台接入示意图）
  feature-2.png   第 2 栏（截图在左、描述在右；当前：OlivOS 插件市场界面）
  feature-3.png   第 3 栏（描述在左、截图在右；当前：OlivOS WebUI 仪表盘，独立副本，与 hero-2.png 分离）
  feature-4.png   第 4 栏（截图在左、描述在右；当前：手机 + 笔记本外框的跨平台合成图 1920×1080）

同样建议 16:9（如 1920×1080）。未放置时显示同比例占位框；
放入后刷新页面自动显示。路径在 src/components/Features.jsx 的 FEATURES 中修改。

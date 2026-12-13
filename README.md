# SUNSHIFT · 落日飞驰

在落日海湾的跨海桥上超车，在云顶山道的发卡弯里起漂，或在霓虹港的高架上挑战自己的最快圈。三条赛道都可以离线游玩。

![落日海湾的红色跑车和游戏主菜单](media/cover.png)

[观看 14 秒游戏预览](media/preview.mp4)

## 开始游戏

下载仓库中的 [index.html](index.html)，用支持 WebGL 2 的 Chrome 或 Edge 打开。游戏、3D 模型和声音都包含在这个文件里，无需安装依赖或启动服务器。

选好赛道和车漆后按 **Enter** 发车。倒计时期间就能按住 **W**，起步后跟紧前车积攒氮气。

- **竞速赛**从第六位发车，和五名电脑对手跑两圈。高手模式会降低转向辅助并提高对手的速度。
- **计时赛**独自跑两圈。浏览器会在本地保存最快单圈和幽灵车轨迹，绿色负数表示当前领先。更换浏览器、移动文件或清理浏览器数据可能会影响纪录读取。

## 操作

| 动作 | 键盘 | 手柄 |
| --- | --- | --- |
| 加速 / 刹车 | W / S 或 ↑ / ↓ | RT / LT |
| 转向 | A / D 或 ← / → | 左摇杆 |
| 手刹漂移 | 空格 | A |
| 氮气加速 | Shift | X |
| 切换视角 | C | Y |
| 向后看 | 按住 Q | 按住 B |
| 暂停或继续 | Esc / P | Start |

按 **H** 查看驾驶指南，**M** 切换声音，**F** 切换全屏。触屏设备会显示虚拟按键。

入弯前先减速，转向时按手刹起漂。出弯时松开手刹，短按反方向键修正车头，再用氮气加速。漂移、跟车和压过蓝色箭头都能充能。

## 开发与测试

使用 Node.js 18 或更高版本，在仓库根目录运行下面两条命令。

```sh
node build.cjs
node tests/smoke.cjs
```

第一条命令将 `src/` 中的脚本、样式和页面模板与 `vendor/` 中的 Three.js 打包成 `index.html`。第二条命令在 Node.js 中检查赛道、驾驶操作、两圈完赛和计时轨迹。

| 文件 | 用途 |
| --- | --- |
| `src/track.js`、`src/physics.js` | 赛道曲线、车辆操控、对手和比赛规则 |
| `src/world.js`、`src/sky.js`、`src/props.js`、`src/asphalt.js`、`src/city.js` | 天空、地形、路面、建筑与路边场景 |
| `src/cars.js`、`src/render.js` | 车辆模型、镜头、轮胎烟雾与尾焰 |
| `src/audio.js` | 通过 Web Audio 合成引擎声、音效和配乐 |
| `src/main.js`、`src/hud.js`、`src/screen.html`、`src/style.css` | 比赛流程、输入、仪表与菜单 |

## 第三方组件

游戏内置 Three.js r160，其 [MIT 许可证](vendor/THREE-LICENSE.txt) 同时保留在打包后的 HTML 内。

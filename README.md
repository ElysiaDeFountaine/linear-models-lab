# 线性模型实验室

拖动观测、改变设计、核对投影和检验。简体中文静态站，全部实验使用自拟数据。无需登录，无网络字体、遥测或第三方请求。练习进度留在浏览器本地，可从“学习记录”清除。

直接打开 `docs/index.html`，或将 docs 目录用任意静态服务器托管。例如在项目根目录运行 `python3 -m http.server 8000 --directory docs --bind 127.0.0.1`，浏览器打开 `http://127.0.0.1:8000/`。站内使用哈希链接，刷新无需重写路径。复制链接分享的是实验入口，不会带出作答记录或当前输入。

| 链接 | 可以试什么 |
| --- | --- |
| #A 最小二乘 | 拖动五点，在截距、直线和重复列之间切换。对比竖直残差与响应空间的投影。 |
| #B 控制变量 | 改变混杂强度，观察残差回归、完整回归与遗漏变量分解。 |
| #C 正态与推断 | 固定设计，换三种误差分布。对照精确参考密度、模拟误差和拒绝率。 |
| #D 方差分析 | 改交互和重复，遮住表格作答。检查无误差自由度时的检验。 |
| #E 回归诊断 | 拖动异常点，观察四幅图，比较删点、AIC、BIC 和 PRESS。另有双变量正则化实验，比较训练与验证误差。 |

## 构建和验证

使用 Node.js 20 或以上及 npm。已构建版本在 docs 下，GitHub Pages 可直接使用 main 分支的 /docs。运行数值测试还需要 R 4.x。所有测试均由自拟观测独立产生对照数值。

```sh
npm ci --ignore-scripts
npm run build
for n in check c d e ridge
do
  Rscript --vanilla "tests/$n.R" ../lm-numeric
done
for n in control ad c d e ridge
do
  node "tests/$n.mjs" ../lm-numeric
done
```

可选的界面测试需要 Playwright 和 Chromium。在单独的测试环境安装 Playwright 后运行 `node tests/browser.cjs ../lm-screens`。若只安装了 Chrome，可设 `CHROME_CHANNEL=chrome`。脚本在本机临时托管 /linear-models-lab/，用隔离浏览器模拟三档宽度，检查触摸、鼠标、键盘、重置、刷新、练习、学习记录和复制链接。测试产物保留在站点以外。

## 数值约定

一般最小二乘用 ml-matrix 的奇异值分解，只保留大于最大奇异值 10⁻¹⁰ 倍的方向。系数选最小范数代表。相对响应平方长度不超过 10⁻²⁴ 的残差平方和按零处理。检验遇到秩差为零、残差自由度为零或残差均方为零时不输出虚假的 F 或 p 值。F 尾概率与正态分位数使用 jStat，分布模拟用固定正交列。双变量收缩利用特定标准化设计的二阶方程与 KKT 条件，系数显示值不参与后续计算。

依赖的许可与署名保留在 [licenses.txt](docs/licenses.txt)。

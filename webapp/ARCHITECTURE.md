# 架构设计说明

## 目录结构

```
webapp/
├── index.html              Vite 入口 HTML
├── package.json            依赖与脚本
├── vite.config.ts          构建配置（base: './'，产物可直接静态部署/打开）
├── tsconfig.json / tsconfig.node.json
├── src/
│   ├── main.tsx             应用入口，五层 Provider（Locale → Toast → Project → CalculationBook → SharedValues）后挂载 <App />
│   ├── App.tsx               顶层布局：Header + 侧边栏/移动端导航 + 主内容区
│   ├── App.css                全局样式 + 设计令牌（CSS 变量）
│   ├── types.ts               CategoryMeta / CalcMeta 类型定义
│   ├── components/
│   │   ├── Sidebar.tsx         桌面端左侧分类导航
│   │   ├── MobileNav.tsx       移动端顶部下拉导航
│   │   ├── Home.tsx            总览页（分类卡片 + 计算器入口列表）
│   │   ├── CalcPanel.tsx       计算器公共外壳：CalcPage / CalcGrid / ResultRow / ResultMessage
│   │   ├── fields.tsx          表单公共控件：Field / NumberField（含 rangeHint）/ SelectField / PullValueButton
│   │   ├── SearchBox.tsx       顶部全局搜索框
│   │   ├── ThemeToggle.tsx     深色/浅色模式切换按钮
│   │   ├── LanguageToggle.tsx  中/英界面切换按钮
│   │   ├── CalcToolbar.tsx     计算器页顶部工具条：返回/公式依据/加入计算书/打印导出/收藏
│   │   ├── FormulaModal.tsx    工程计算公式与规范依据弹窗（覆盖全部 56 个计算器）
│   │   ├── ProjectModal.tsx    项目工作区切换 / 新建 / 导入导出（.pvproj.json）弹窗
│   │   ├── CalculationBookDrawer.tsx  工程计算书抽屉（排序 / 备注 / 导出 MD·CSV·PDF）
│   │   └── visuals/            纯 SVG 原理图与数据图表（RowSpacingDiagram、WindDirectionDiagram、
│   │                           StringVoltageGauge、DegradationChart、ShadingDiagram、
│   │                           CableDropChart、ConduitCrossSectionDiagram、AnnualYieldChart、
│   │                           UtilizationBarGroup）
│   ├── hooks/
│   │   ├── useLocalStorage.ts  通用 localStorage 同步 Hook
│   │   ├── useCalcState.ts     项目感知的计算器参数持久化 Hook（state/setField/setState/reset）
│   │   ├── useToast.ts         悬浮胶囊 Toast 提示 Provider 与 Hook
│   │   ├── useFavorites.ts     收藏 + 最近使用
│   │   └── useTheme.ts         深色/浅色模式状态（含 WebView2 标题栏同步）
│   ├── i18n/
│   │   ├── translations.ts     中英文案字典（界面框架文案）
│   │   └── LocaleContext.tsx   useLocale() / localizedTitle()
│   ├── state/
│   │   ├── sharedValues.ts         跨计算器共享数值的类型与 Context 定义（10 项联动参数）
│   │   ├── SharedValuesProvider.tsx 共享数值的 Provider（localStorage 持久化）
│   │   ├── ProjectProvider.tsx     多项目工作区状态管理与 .pvproj.json 导入导出
│   │   └── CalculationBookProvider.tsx 工程计算书归档与排序/备注状态管理
│   ├── styles/
│   │   └── theme.ts            颜色 / 字体令牌（实际指向 CSS 变量，见下文主题系统）
│   └── modules/
│       ├── registry.ts         【核心】分类与计算器元数据（id / 中英标题 / 图标 / 搜索关键词）
│       ├── componentMap.tsx    【核心】calc id → React 组件 的映射表
│       ├── formulaSpecs.ts     全部 56 个计算器的核心公式、符号定义与参考规范字典
│       ├── array/ structural/ electrical/ generation/ area/ carbon/ storage/ economics/
│       │                        各计算器的实现，每个文件一个计算器组件
│       └── generation/cellDatabase.ts  组件功率计算用到的电池片参数表
│   └── __tests__/golden-values.test.ts  手算基准值回归测试（35 条）
```

## 核心设计：注册表模式（Registry Pattern）

新增 / 调整计算器需要改三处注册表，不需要动布局代码：

1. **`modules/registry.ts`**：声明分类、计算器 id、中英标题、搜索关键词。侧边栏、移动端导航、
   总览页、搜索全部从这里读取，不需要分别维护。
2. **`modules/componentMap.tsx`**：把 `registry.ts` 里的计算器 id 映射到实际的 React 组件。
3. **`modules/formulaSpecs.ts`**：给 id 加一条公式说明（方程/变量/规范/假设），否则公式弹窗会回落到"缺少公式说明"分支。

`App.tsx` 只认 id：选中某个 id 后从 `componentMap` 取出对应组件渲染，不关心计算器内部实现。

### 如何新增一个计算器

1. 在 `modules/<category>/XxxCalc.tsx` 里写一个新组件，内部用 `CalcPage` / `CalcGrid` /
   `ResultRow` 搭界面（参考任意现有计算器，例如 `modules/array/RowSpacing.tsx`）。
2. 在 `modules/componentMap.tsx` 里加一行 `'xxx-calc-id': XxxCalc`。
3. 在 `modules/registry.ts` 对应分类的 `calcs` 数组里加一条
   `{ id: 'xxx-calc-id', title: '...', titleEn: '...' }`（可选加 `keywords` 方便搜索命中同义词）。
4. 在 `modules/formulaSpecs.ts` 里给同一个 id 加一条 `FormulaSpec`（公式/变量/规范/基本假设）。

计算逻辑：模块应导出纯函数（`export function computeXxx(...)`）并在组件内 `useMemo` 调用，
同时在 `src/__tests__/golden-values.test.ts` 补手算期望值的回归用例；尚未抽纯函数的内联计算
仅靠类型检查兜底，修改时注意同步更新公式说明文案。

## 主题系统（CSS 变量 + 深色模式）

所有颜色都走两层：

```
styles/theme.ts 的 colors.xxx  →  var(--pv-xxx)  →  App.css 中 :root / [data-theme='dark'] 的具体色值
```

- 组件代码中统一 `import { colors } from '../styles/theme'`，写 `colors.text` 而不是写死的
  十六进制颜色值；绝大部分共享组件（CalcPanel/fields 等）已改用语义化 CSS 类（见 App.css），
  不再用内联样式。
- 深色模式只需要在应用根节点（`<div className="app-root">`）通过 `useTheme()` 写入的
  `data-theme` 属性即可全局切换，不需要修改任何计算器组件。
- `App.css` 里的 `.theme-toggle` 样式配合 `hooks/useTheme.ts` 使用，状态持久化在 localStorage。

## 功能扩展：输入范围提示

`components/fields.tsx` 的 `NumberField` 支持可选的 `rangeHint` 属性：

```tsx
<NumberField
  label="功率因数 cosφ"
  value={cosPhi}
  onChange={setCosPhi}
  rangeHint={{ min: 0.85, max: 0.98, message: '光伏并网逆变器功率因数常见范围为 0.85～0.98' }}
/>
```

当输入值超出 `min`/`max` 时，输入框下方会出现黄色提示文案，但**不会阻止输入或计算**——
这是"经验取值范围"提示，不是强制校验（安全攸关的约束须写在各模块的 `valid` 校验里，例如组串温度系数必须为负）。目前已覆盖大多数计算器的关键字段（全仓 `rangeHint` 约 150 处）。

## 功能扩展：计算器间数值联动

`state/sharedValues.ts` 定义了一组跨计算器共享的数值（包括 `modulePowerW`、`moduleAreaM2`、`plantCapacityKw`、`tiltAngleDeg`、`annualEnergyKwh`、`rowPitchM`、`stringPowerKw`、`designWindKpa`、`siteLatitudeDeg`、`gcrPct`），
通过 `state/SharedValuesProvider.tsx`（包在 `main.tsx` 最外层）用 Context + localStorage 持久化。

**产出方**（算出某个值后，useEffect 同步写入）：

```tsx
const { setValue } = useSharedValues();
useEffect(() => { setValue('modulePowerW', modulePower); }, [modulePower]);
```

**消费方**（读取并提供"一键取用"按钮）：

```tsx
const { values } = useSharedValues();
<PullValueButton label="从「组件功率计算」获取" value={values.modulePowerW} onPull={setPower} />
```

已打通的链路：`组件功率计算（CTM法）` → `组件面积与功率密度` / `场地布置容量估算` →
`年发电量估算` → `碳减排量计算`；以及 `组件最佳安装倾角估算` → `阵列前后排间距`（倾角 β）。
新增一条联动只需：① 在 `SharedValues` 接口加一个 key；② 产出方 useEffect 写入；
③ 消费方放一个 `PullValueButton`。**注意只建立单向关系**（一个产出方对一个或多个消费方），
不要让两个计算器的同名字段互相写入同一个 key——哪个页面后挂载就会用它的默认值覆盖另一个，
这是本项目特意避开的一个陷阱（例如"离网蓄电池容量"和"离网方阵容量匹配"都有"日均用电量"输入，
但没有做成互相同步，因为它们是两个独立输入而非产出-消费关系）。

## 功能扩展：可视化示意图

`components/visuals/` 下是纯 SVG 原理图与数据图表组件（不依赖图表库），接受文字标注作为 props。
目前有 9 个：`RowSpacingDiagram`、`WindDirectionDiagram`、`StringVoltageGauge`、`ShadingDiagram`、
`CableDropChart`、`AnnualYieldChart`、`DegradationChart`、`ConduitCrossSectionDiagram`、
`UtilizationBarGroup`，分别嵌入对应计算器的 `CalcPage` 内、`CalcGrid` 之前（用 `.calc-diagram-wrap` 包裹）。
新增示意图可参考任一文件的写法：纯几何绘制 + 从父组件传入的实时计算结果做动态标注。

## 功能扩展：打印 / 导出 PDF

未引入任何新依赖（避免在没有 Node 环境验证的情况下引入不确定性），而是复用浏览器自带的
打印能力：`CalcToolbar.tsx` 的"打印/导出PDF"按钮调用 `window.print()`，`App.css` 中的
`@media print` 规则隐藏导航/工具条，只保留计算器标题、说明、图示与结果区；`CalcPanel.tsx`
的 `CalcPage` 还额外渲染了一段仅在打印时可见的免责声明 + 时间戳（`.print-only` 类，屏幕上
`display: none`）。用户在打印对话框里选择"另存为 PDF"即可完成导出。

## 功能扩展：中英双语

- **界面框架**（Header、Sidebar、Home、MobileNav、SearchBox、ThemeToggle、CalcToolbar）已
  完整支持中英切换：`i18n/translations.ts` 是文案字典，`i18n/LocaleContext.tsx` 提供
  `useLocale()`（返回 `{ locale, t, toggleLocale }`），状态持久化到 localStorage；
  `components/LanguageToggle.tsx` 是界面右上角的切换按钮。
- **分类与计算器导航标题**：`modules/registry.ts` 的 `CategoryMeta`/`CalcMeta` 增加了可选的
  `titleEn` 字段，全部 8 个分类与 56 个计算器都已填好英文标题，导航处用
  `localizedTitle(locale, title, titleEn)` 选择显示哪个。
- **计算器详情页**（标题/说明/字段标签/结果文案）：**全部 56 个计算器已完整双语化**。写法是
  在组件内定义一个 `COPY = { zh: {...}, en: {...} }` 对象，用
  `const { locale } = useLocale(); const copy = COPY[locale];` 取当前语言的文案，所有
  label/description/unit 都从 `copy.xxx` 读取。新增计算器时请遵循同一模式，保持双语同步维护。

## 已知限制 / 后续规划

- 计算逻辑：少数模块已抽出导出纯函数并由 `golden-values.test.ts` 覆盖（风荷载、雪荷载、电缆压降、
  支架重量、配重、电池容量、现金流，以及新增的 POA 转置、逆变器校核、跨步/接触电压、基础方量）；
  其余模块仍为组件内 `useMemo` 内联计算，修改公式时须同步更新 `formulaSpecs.ts` 文案与黄金值期望。
- 输入范围提示（`rangeHint`）只做经验提示、不拦截输入；安全约束必须写进模块的 `valid` 校验。
- 计算器间联动目前打通了两条链路："组件功率→面积密度/场地布局→年发电量→碳减排量"以及
  "最佳倾角→阵列间距"，其余计算器之间（例如阵列间距的 pitch 结果、组串数量的建议串数）
  如果也想互相引用，可按同样模式扩展 `SharedValues`——注意保持单向产出-消费关系，避免
  两个计算器互相覆盖同一个共享值。
- 打印导出目前只做了单个计算器页面的导出，暂不支持"把收藏的多个计算器批量导出成一份报告"。
- 新增计算器时，若希望保持与现有 41 个一致的双语体验，务必同步补充该计算器的 `COPY = {zh,en}`
  对象，否则会退化为"导航英文、内容中文"的过渡状态。
- 打印能力已扩展：单个计算器页与计算书抽屉（多条目合并打印/导出 MD·CSV·PDF）均可打印。

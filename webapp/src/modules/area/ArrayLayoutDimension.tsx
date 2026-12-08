import React, { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, PullValueButton } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useSharedValues } from '../../state/sharedValues';
import { useCalcState } from '../../hooks/useCalcState';

const MODULE_ORIENTATIONS = [
  { id: '182-land', len: 2278, wid: 1134, power: 550, zh: '182-72 横装 (2278×1134)', en: '182-72 Landscape (2278×1134)' },
  { id: '182-port', len: 1134, wid: 2278, power: 550, zh: '182-72 竖装 (1134×2278)', en: '182-72 Portrait (1134×2278)' },
  { id: '210-land', len: 2384, wid: 1303, power: 660, zh: '210-66 横装 (2384×1303)', en: '210-66 Landscape (2384×1303)' },
  { id: '210-port', len: 1303, wid: 2384, power: 660, zh: '210-66 竖装 (1303×2384)', en: '210-66 Portrait (1303×2384)' },
] as const;

const DEFAULTS = {
  layoutMode: 'dense' as 'dense' | 'ground',
  moduleLength: 2278,
  moduleWidth: 1134,
  gap: 20,
  rows: 13,
  cols: 13,
  walkwayMargin: 8,
  modulePower: 550,
  tableRows: 2,
  tableCount: 10,
  tiltDeg: 30,
  rowPitchM: 4.8,
};

const COPY = {
  zh: {
    title: '阵列排列尺寸与占地面积计算',
    description:
      '支持「紧凑方阵」与「多排地面倾角阵列」双模式：按组件尺寸、行列数、组件间隙及前后排中心距（Row Pitch），计算阵列外形尺寸、净通道间距、地面 GCR 覆盖率及含通道占地面积与装机容量。',
    note: '紧凑方阵模式适用于屋面平铺或单组支架台面尺寸核算；多排地面阵列模式结合「阵列前后排间距」算出的排中心距与倾角，可真实反映斜坡投影与前后排空隙占地面积。',
    modeDense: '紧凑行列方阵',
    modeGround: '多排地面倾角阵列',
    presetLabel: '组件规格与排布方向预设',
    swapBtn: '横向 ↔ 纵向尺寸互换',
    moduleLength: '单块组件横向尺寸',
    moduleWidth: '单块组件纵向尺寸',
    gap: '组件间距（横向/纵向边缘间隙）',
    gapWarn: '常规中压块间隙典型取值 15～30 mm，过大将浪费支架与土地',
    cols: '每排横向排列列数',
    rows: '纵向排列行数',
    tableRows: '单排支架纵向层数（如 1P/2P）',
    tableCount: '前后排组数（阵列排数）',
    tiltDeg: '支架安装倾角 β',
    pullTilt: '从「最佳安装倾角」获取',
    rowPitchM: '前后排中心距（Pitch）',
    pullPitch: '从「阵列前后排间距」获取',
    walkwayMargin: '维护通道预留比例',
    walkwayWarn: '屋面/方阵维护通道预留比例典型取值 5%～20%',
    modulePower: '单组件标称功率（选填）',
    modulePowerWarn: '常规单块晶硅组件功率通常在 200～800 Wp 之间',
    pullPower: '从「组件功率计算」获取',
    kpiFootprint: '含通道总占地',
    kpiPower: '阵列装机容量',
    kpiModules: '组件总数',
    moduleCount: '组件总数量',
    unitPcs: '块',
    totalLength: '阵列横向总长度',
    totalWidth: '阵列纵向总跨度',
    tableSlopeWidth: '单排支架斜面宽度 L',
    projectedDepth: '单排水平投影进深 L·cosβ',
    rowClearance: '前后排净间隙 D',
    groundGcr: '阵列表观地面覆盖率 GCR',
    perimeter: '阵列外围周长',
    coreArea: '核心投影占地面积',
    totalArea: '含维护通道总占地面积',
    totalAreaMu: '折合占地面积（亩）',
    muUnit: '亩',
    arrayPower: '阵列总装机容量',
    footprintDensity: '含通道占地功率密度',
    pitchShortWarn: '所设前后排中心距小于单排支架水平投影进深，前后排将发生物理重叠，请增大排距或减小层数。',
    invalidInput: '请输入有效正数：组件尺寸 > 0，间隙 ≥ 0，行列/排数 ≥ 1，倾角 0～89°，排距 > 0，预留比例 ≥ 0，功率 > 0。',
  },
  en: {
    title: 'Array Layout Dimensions',
    description:
      'Supports both Dense Matrix and Multi-Row Ground Array modes: calculates overall length/depth, perimeter, row clearance, ground GCR, total footprint with walkways, and installed array power.',
    note: 'Dense Matrix mode suits flush roofs or single-table footprints. Multi-Row Ground Array mode pulls row pitch and tilt from "Row-to-Row Spacing" to capture true tilted projection and inter-row land footprint.',
    modeDense: 'Dense Matrix',
    modeGround: 'Multi-Row Ground Array',
    presetLabel: 'Module dimension & orientation presets',
    swapBtn: 'Swap Horizontal ↔ Vertical',
    moduleLength: 'Single module horizontal dimension',
    moduleWidth: 'Single module vertical dimension',
    gap: 'Module gap (edge clearance)',
    gapWarn: 'Standard mid-clamp edge gap is typically 15–30 mm',
    cols: 'Columns per row (horizontal)',
    rows: 'Number of rows (vertical)',
    tableRows: 'Modules stacked per table (e.g. 1P/2P)',
    tableCount: 'Number of front-to-back rows',
    tiltDeg: 'Array tilt angle β',
    pullTilt: 'Pull from "Optimal Tilt"',
    rowPitchM: 'Row center-to-center pitch',
    pullPitch: 'Pull from "Row-to-Row Spacing"',
    walkwayMargin: 'Maintenance walkway margin',
    walkwayWarn: 'Typical maintenance walkway allowance is 5%–20%',
    modulePower: 'Single module power',
    modulePowerWarn: 'Standard commercial c-Si module power is typically 200–800 Wp',
    pullPower: 'Pull from "Module Power Calc"',
    kpiFootprint: 'Total Footprint',
    kpiPower: 'Array Power',
    kpiModules: 'Total Modules',
    moduleCount: 'Total module count',
    unitPcs: 'pcs',
    totalLength: 'Array total horizontal length',
    totalWidth: 'Array total vertical span',
    tableSlopeWidth: 'Single-table slope length L',
    projectedDepth: 'Projected table depth L·cosβ',
    rowClearance: 'Net inter-row clearance D',
    groundGcr: 'Array ground GCR',
    perimeter: 'Array perimeter',
    coreArea: 'Core projected footprint',
    totalArea: 'Total footprint incl. walkways',
    totalAreaMu: 'Equivalent footprint (mu)',
    muUnit: 'mu',
    arrayPower: 'Array installed capacity',
    footprintDensity: 'Footprint power density',
    pitchShortWarn: 'Row pitch is smaller than projected table depth — rows overlap physically! Increase row pitch or reduce modules per table.',
    invalidInput: 'Enter valid inputs: module dims > 0, gap ≥ 0, counts ≥ 1, tilt 0–89°, pitch > 0, walkway ≥ 0, power > 0.',
  },
};

export default function ArrayLayoutDimension() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values } = useSharedValues();
  const { state, setField, setState, reset } = useCalcState('array-layout-dimension', DEFAULTS);
  const {
    layoutMode,
    moduleLength,
    moduleWidth,
    gap,
    rows,
    cols,
    walkwayMargin,
    modulePower,
    tableRows,
    tableCount,
    tiltDeg,
    rowPitchM,
  } = state;

  const handleSwap = () => {
    setState((prev) => ({
      ...prev,
      moduleLength: prev.moduleWidth,
      moduleWidth: prev.moduleLength,
    }));
  };

  const result = useMemo(() => {
    const baseValid =
      Number.isFinite(moduleLength) &&
      moduleLength > 0 &&
      Number.isFinite(moduleWidth) &&
      moduleWidth > 0 &&
      Number.isFinite(gap) &&
      gap >= 0 &&
      Number.isFinite(cols) &&
      cols >= 1 &&
      Number.isFinite(walkwayMargin) &&
      walkwayMargin >= 0 &&
      Number.isFinite(modulePower) &&
      modulePower > 0;
    if (!baseValid) return null;

    const c = Math.floor(cols);
    const totalLength = (moduleLength * c + gap * (c - 1)) / 1000; // m

    if (layoutMode === 'dense') {
      if (!Number.isFinite(rows) || rows < 1) return null;
      const r = Math.floor(rows);
      const totalWidth = (moduleWidth * r + gap * (r - 1)) / 1000; // m
      const perimeter = 2 * (totalLength + totalWidth);
      const coreArea = totalLength * totalWidth;
      const totalArea = coreArea * (1 + walkwayMargin / 100);
      const totalAreaMu = totalArea / 666.6667;
      const moduleCount = r * c;
      const arrayPowerKw = (moduleCount * modulePower) / 1000;
      const footprintDensity = totalArea > 0 ? (moduleCount * modulePower) / totalArea : 0;
      return {
        totalLength,
        totalWidth,
        perimeter,
        coreArea,
        totalArea,
        totalAreaMu,
        moduleCount,
        arrayPowerKw,
        footprintDensity,
        groundMetrics: null,
      };
    }

    const groundValid =
      Number.isFinite(tableRows) &&
      tableRows >= 1 &&
      Number.isFinite(tableCount) &&
      tableCount >= 1 &&
      Number.isFinite(tiltDeg) &&
      tiltDeg >= 0 &&
      tiltDeg <= 89 &&
      Number.isFinite(rowPitchM) &&
      rowPitchM > 0;
    if (!groundValid) return null;

    const tr = Math.floor(tableRows);
    const tc = Math.floor(tableCount);
    const tableSlopeWidth = (moduleWidth * tr + gap * (tr - 1)) / 1000;
    const projectedDepth = tableSlopeWidth * Math.cos((tiltDeg * Math.PI) / 180);
    const rowClearance = rowPitchM - projectedDepth;
    const totalWidth = (tc - 1) * rowPitchM + projectedDepth;
    const groundGcrPct = (tableSlopeWidth / rowPitchM) * 100;
    const perimeter = 2 * (totalLength + totalWidth);
    const coreArea = totalLength * totalWidth;
    const totalArea = coreArea * (1 + walkwayMargin / 100);
    const totalAreaMu = totalArea / 666.6667;
    const moduleCount = c * tr * tc;
    const arrayPowerKw = (moduleCount * modulePower) / 1000;
    const footprintDensity = totalArea > 0 ? (moduleCount * modulePower) / totalArea : 0;

    return {
      totalLength,
      totalWidth,
      perimeter,
      coreArea,
      totalArea,
      totalAreaMu,
      moduleCount,
      arrayPowerKw,
      footprintDensity,
      groundMetrics: {
        tableSlopeWidth,
        projectedDepth,
        rowClearance,
        groundGcrPct,
      },
    };
  }, [layoutMode, moduleLength, moduleWidth, gap, rows, cols, walkwayMargin, modulePower, tableRows, tableCount, tiltDeg, rowPitchM]);

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiFootprint, value: result.totalArea.toFixed(1), unit: 'm²', tone: 'good' },
        { label: copy.kpiPower, value: result.arrayPowerKw.toFixed(2), unit: 'kWp', tone: 'good' },
        { label: copy.kpiModules, value: result.moduleCount.toLocaleString(), unit: copy.unitPcs },
      ]
    : [{ label: copy.kpiFootprint, value: '—', unit: 'm²', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="segmented-control mb-sm">
              <button
                type="button"
                className={`segmented-btn ${layoutMode === 'dense' ? 'active' : ''}`}
                onClick={() => setField('layoutMode', 'dense')}
              >
                {copy.modeDense}
              </button>
              <button
                type="button"
                className={`segmented-btn ${layoutMode === 'ground' ? 'active' : ''}`}
                onClick={() => setField('layoutMode', 'ground')}
              >
                {copy.modeGround}
              </button>
            </div>
            <div className="calc-group-label">{copy.presetLabel}</div>
            <div className="preset-bar">
              {MODULE_ORIENTATIONS.map((p) => {
                const isActive = moduleLength === p.len && moduleWidth === p.wid;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`preset-btn ${isActive ? 'active' : ''}`}
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        moduleLength: p.len,
                        moduleWidth: p.wid,
                        modulePower: p.power,
                      }))
                    }
                  >
                    {p[locale]}
                  </button>
                );
              })}
              <button type="button" className="calc-action-btn" onClick={handleSwap}>
                {copy.swapBtn}
              </button>
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.moduleLength}
                unit="mm"
                value={moduleLength}
                onChange={(v) => setField('moduleLength', v)}
                step={1}
                min={100}
              />
              <NumberField
                label={copy.moduleWidth}
                unit="mm"
                value={moduleWidth}
                onChange={(v) => setField('moduleWidth', v)}
                step={1}
                min={100}
              />
            </div>
            <NumberField
              label={copy.gap}
              unit="mm"
              value={gap}
              onChange={(v) => setField('gap', v)}
              step={1}
              min={0}
              rangeHint={{ min: 10, max: 40, message: copy.gapWarn }}
            />
            <NumberField label={copy.cols} value={cols} onChange={(v) => setField('cols', v)} step={1} min={1} />
            {layoutMode === 'dense' ? (
              <NumberField label={copy.rows} value={rows} onChange={(v) => setField('rows', v)} step={1} min={1} />
            ) : (
              <>
                <div className="calc-row-2col">
                  <NumberField
                    label={copy.tableRows}
                    value={tableRows}
                    onChange={(v) => setField('tableRows', v)}
                    step={1}
                    min={1}
                  />
                  <NumberField
                    label={copy.tableCount}
                    value={tableCount}
                    onChange={(v) => setField('tableCount', v)}
                    step={1}
                    min={1}
                  />
                </div>
                <NumberField
                  label={copy.tiltDeg}
                  unit="°"
                  value={tiltDeg}
                  onChange={(v) => setField('tiltDeg', v)}
                  step={1}
                  min={0}
                  max={89}
                />
                <PullValueButton
                  label={copy.pullTilt}
                  value={values.tiltAngleDeg}
                  onPull={(v) => setField('tiltDeg', Number(v.toFixed(1)))}
                  formatValue={(v) => `${v.toFixed(1)}°`}
                />
                <NumberField
                  label={copy.rowPitchM}
                  unit="m"
                  value={rowPitchM}
                  onChange={(v) => setField('rowPitchM', v)}
                  step={0.1}
                  min={0.5}
                />
                <PullValueButton
                  label={copy.pullPitch}
                  value={values.rowPitchM}
                  onPull={(v) => setField('rowPitchM', Number(v.toFixed(3)))}
                  formatValue={(v) => `${v.toFixed(2)} m`}
                />
              </>
            )}
            <NumberField
              label={copy.walkwayMargin}
              unit="%"
              value={walkwayMargin}
              onChange={(v) => setField('walkwayMargin', v)}
              step={1}
              min={0}
              max={50}
              rangeHint={{ min: 0, max: 25, message: copy.walkwayWarn }}
            />
            <NumberField
              label={copy.modulePower}
              unit="Wp"
              value={modulePower}
              onChange={(v) => setField('modulePower', v)}
              step={5}
              min={1}
              rangeHint={{ min: 200, max: 800, message: copy.modulePowerWarn }}
            />
            <PullValueButton
              label={copy.pullPower}
              value={values.modulePowerW}
              onPull={(v) => setField('modulePower', v)}
              formatValue={(v) => `${v.toFixed(1)} W`}
            />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.moduleCount} value={result.moduleCount.toLocaleString()} unit={copy.unitPcs} />
              <ResultRow label={copy.totalLength} value={result.totalLength.toFixed(2)} unit="m" />
              <ResultRow label={copy.totalWidth} value={result.totalWidth.toFixed(2)} unit="m" />
              {result.groundMetrics ? (
                <>
                  <ResultRow label={copy.tableSlopeWidth} value={result.groundMetrics.tableSlopeWidth.toFixed(2)} unit="m" />
                  <ResultRow label={copy.projectedDepth} value={result.groundMetrics.projectedDepth.toFixed(2)} unit="m" />
                  <ResultRow
                    label={copy.rowClearance}
                    value={result.groundMetrics.rowClearance.toFixed(2)}
                    unit="m"
                    tone={result.groundMetrics.rowClearance < 0 ? 'bad' : 'good'}
                  />
                  <ResultRow label={copy.groundGcr} value={result.groundMetrics.groundGcrPct.toFixed(1)} unit="%" />
                </>
              ) : null}
              <ResultRow label={copy.perimeter} value={result.perimeter.toFixed(2)} unit="m" />
              <ResultRow label={copy.coreArea} value={result.coreArea.toFixed(1)} unit="m²" />
              <ResultRow label={copy.totalArea} value={result.totalArea.toFixed(1)} unit="m²" tone="good" />
              <ResultRow label={copy.totalAreaMu} value={result.totalAreaMu.toFixed(3)} unit={copy.muUnit} />
              <ResultRow label={copy.arrayPower} value={result.arrayPowerKw.toFixed(2)} unit="kWp" tone="good" />
              <ResultRow label={copy.footprintDensity} value={result.footprintDensity.toFixed(1)} unit="W/m²" />
              {result.groundMetrics && result.groundMetrics.rowClearance < 0 ? (
                <ResultMessage tone="bad">{copy.pitchShortWarn}</ResultMessage>
              ) : null}
            </>
          ) : (
            <>
              <ResultRow label={copy.totalArea} value="—" unit="m²" tone="bad" />
              <ResultMessage tone="bad">{copy.invalidInput}</ResultMessage>
            </>
          )
        }
      />
    </CalcPage>
  );
}

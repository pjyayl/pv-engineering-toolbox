import React, { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, PullValueButton } from '../../components/fields';
import DegradationChart from '../../components/visuals/DegradationChart';
import { useLocale } from '../../i18n/LocaleContext';
import { useSharedValues } from '../../state/sharedValues';
import { useCalcState } from '../../hooks/useCalcState';

const MILESTONES = [1, 5, 10, 15, 20, 25, 30, 35, 40];

const TECH_PRESETS = [
  { id: 'perc', firstYear: 2.0, annual: 0.55, years: 25, zh: 'PERC (2%+0.55%, 25年)', en: 'PERC (2%+0.55%, 25y)' },
  { id: 'topcon', firstYear: 1.0, annual: 0.4, years: 30, zh: 'N-TOPCon (1%+0.40%, 30年)', en: 'N-TOPCon (1%+0.40%, 30y)' },
  { id: 'hjt', firstYear: 1.0, annual: 0.375, years: 30, zh: 'HJT (1%+0.375%, 30年)', en: 'HJT (1%+0.375%, 30y)' },
  { id: 'bc', firstYear: 1.0, annual: 0.35, years: 30, zh: 'BC (1%+0.35%, 30年)', en: 'BC (1%+0.35%, 30y)' },
] as const;

const DEFAULTS = {
  p0: 550,
  firstYear: 2,
  annual: 0.55,
  years: 25,
  warrantyModel: 'compound' as 'compound' | 'linear',
  viewMode: 'milestones' as 'milestones' | 'yearly',
};

const COPY = {
  zh: {
    title: '组件效率（功率）衰减计算',
    description:
      '支持「递乘折减模型」与「质保书线性相加模型」，估算组件运行期内各年份的输出功率、保持率、相对传统 PERC 基准的发电留存增益，并支持一键导出逐年衰减 CSV。',
    note: '质保书常见两种表达：递乘模型 P(y)=P0·(1-d1)·(1-da)^(y-1)，以及线性相加质保模型 P(y)=P0·[1 - d1 - (y-1)·da]（例如 TOPCon 30 年 87.4% 质保 = 1% + 29×0.4%）。不同技术路线衰减差异较大，本表未计及温度、PID 等现场额外损失。',
    presetLabel: '常见技术路线质保预设',
    p0: '初始标称功率 P0',
    pullPower: '从「组件功率计算」获取',
    firstYear: '首年衰减率',
    firstYearWarn: '常规晶硅组件首年衰减率典型取值 0.5%～3%，超出该范围请核实厂家质保数据',
    annual: '年衰减率（第2年起）',
    annualUnit: '%/年',
    annualWarn: '常规晶硅组件年衰减率典型取值 0.3%～0.7%，超出该范围请核实厂家质保数据',
    years: '计算年限',
    yearUnit: '年',
    modelLabel: '衰减数学模型',
    modelCompound: '递乘折减模型',
    modelLinear: '质保书线性相加',
    viewMilestones: '关键节点',
    viewYearly: '逐年明细',
    exportCsv: '导出逐年衰减表 CSV',
    year: '年份',
    power: '功率',
    ratio: '保持率',
    kpiEndPower: (y: number) => `第${y}年功率`,
    kpiCumulative: '累计衰减',
    kpiAvgRetention: '平均保持率',
    chartTitle: '组件功率质保衰减曲线',
    chartYearUnit: '年',
    yearLabel: (y: number) => `第 ${y} 年`,
    endPower: (y: number) => `第 ${y} 年末输出功率`,
    cumulative: (y: number) => `第 ${y} 年累计衰减`,
    avgRetention: '全寿命期平均保持率',
    eqFullYears: '等效满发年数（折合）',
    vsPercGain: '相对 PERC 基准（2%+0.55%）累计增益',
    invalidInput: '请输入有效参数：初始功率 P0 > 0，计算年限 1～40 年，首年及年衰减率均需在 [0, 100) 范围内。',
  },
  en: {
    title: 'Module Power Degradation',
    description:
      'Supports both Compound and Additive Linear warranty models to compute output power, retention ratio, extra retention vs. PERC baseline, and one-click CSV export.',
    note: 'Two common warranty formulations exist: Compound P(y)=P0·(1-d1)·(1-da)^(y-1) and Additive Linear P(y)=P0·[1 - d1 - (y-1)·da] (e.g. TOPCon 30-yr 87.4% = 1% + 29×0.4%). Extra field losses (temperature, PID) are excluded.',
    presetLabel: 'Technology warranty presets',
    p0: 'Initial nameplate power P0',
    pullPower: 'Pull from "Module Power Calc"',
    firstYear: 'First-year degradation rate',
    firstYearWarn: 'Conventional crystalline-silicon modules typically have 0.5%–3% first-year degradation — verify against manufacturer warranty data',
    annual: 'Annual degradation rate (from year 2)',
    annualUnit: '%/yr',
    annualWarn: 'Conventional crystalline-silicon modules typically have 0.3%–0.7% annual degradation — verify against manufacturer warranty data',
    years: 'Calculation horizon',
    yearUnit: 'yrs',
    modelLabel: 'Degradation formula model',
    modelCompound: 'Compound Step',
    modelLinear: 'Additive Linear Warranty',
    viewMilestones: 'Milestones',
    viewYearly: 'Year-by-Year',
    exportCsv: 'Export Full Schedule CSV',
    year: 'Year',
    power: 'Power',
    ratio: 'Retention',
    kpiEndPower: (y: number) => `Year-${y} Power`,
    kpiCumulative: 'Cumulative Loss',
    kpiAvgRetention: 'Avg Retention',
    chartTitle: 'Module Warranty Degradation Curve',
    chartYearUnit: 'Yr',
    yearLabel: (y: number) => `Year ${y}`,
    endPower: (y: number) => `Year ${y} output power`,
    cumulative: (y: number) => `Cumulative degradation by year ${y}`,
    avgRetention: 'Lifetime average retention',
    eqFullYears: 'Equivalent full-output years',
    vsPercGain: 'Cumulative retention gain vs PERC (2%+0.55%)',
    invalidInput: 'Enter valid inputs: P0 > 0, horizon 1–40 years, and degradation rates in [0, 100).',
  },
};

export default function DegradationTable() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values } = useSharedValues();

  const { state, setField, setState, reset } = useCalcState('degradation-table', DEFAULTS);
  const { p0, firstYear, annual, years, warrantyModel, viewMode } = state;

  const applyPreset = (p: (typeof TECH_PRESETS)[number]) => {
    setState((prev) => ({
      ...prev,
      firstYear: p.firstYear,
      annual: p.annual,
      years: p.years,
    }));
  };

  const data = useMemo(() => {
    const valid =
      Number.isFinite(p0) &&
      p0 > 0 &&
      Number.isFinite(firstYear) &&
      firstYear >= 0 &&
      firstYear < 100 &&
      Number.isFinite(annual) &&
      annual >= 0 &&
      annual < 100 &&
      Number.isFinite(years) &&
      years >= 1 &&
      years <= 40;
    if (!valid) return null;

    const nYears = Math.round(years);
    const calcFactor = (y: number, d1Pct: number, daPct: number) => {
      if (warrantyModel === 'linear') {
        return Math.max(0, 1 - d1Pct / 100 - (y - 1) * (daPct / 100));
      }
      return (1 - d1Pct / 100) * Math.pow(1 - daPct / 100, y - 1);
    };

    const allYears = Array.from({ length: nYears }, (_, idx) => {
      const y = idx + 1;
      const factor = calcFactor(y, firstYear, annual);
      const power = p0 * factor;
      const ratio = factor * 100;
      return { year: y, power, ratio };
    });

    const percBaselineSum = Array.from({ length: nYears }, (_, idx) => calcFactor(idx + 1, 2.0, 0.55)).reduce(
      (sum, f) => sum + f,
      0
    );

    const milestoneSet = MILESTONES.filter((y) => y <= nYears);
    if (milestoneSet[milestoneSet.length - 1] !== nYears) milestoneSet.push(nYears);

    const rows = viewMode === 'yearly' ? allYears : allYears.filter((r) => milestoneSet.includes(r.year));
    const endRow = allYears[allYears.length - 1];
    const sumRetentionRatio = allYears.reduce((sum, r) => sum + r.ratio / 100, 0);
    const avgRetention = (sumRetentionRatio / nYears) * 100;
    const vsPercPct = percBaselineSum > 0 ? ((sumRetentionRatio - percBaselineSum) / percBaselineSum) * 100 : 0;
    const vsPercEqYears = sumRetentionRatio - percBaselineSum;

    return { nYears, allYears, rows, endRow, avgRetention, sumRetentionRatio, vsPercPct, vsPercEqYears };
  }, [p0, firstYear, annual, years, warrantyModel, viewMode]);

  const handleExportCsv = () => {
    if (!data) return;
    const header =
      locale === 'zh'
        ? '年份,输出功率(Wp),保持率(%),累计衰减(%)'
        : 'Year,Output Power (Wp),Retention (%),Cumulative Loss (%)';
    const lines = data.allYears.map(
      (r) => `${r.year},${r.power.toFixed(2)},${r.ratio.toFixed(2)},${(100 - r.ratio).toFixed(2)}`
    );
    const csv = `\uFEFF${header}\n${lines.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `module-degradation-${data.nYears}yr.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpis: CalcKpiItem[] = data
    ? [
        { label: copy.kpiEndPower(data.nYears), value: data.endRow.power.toFixed(1), unit: 'Wp', tone: 'good' },
        { label: copy.kpiCumulative, value: (100 - data.endRow.ratio).toFixed(2), unit: '%', tone: 'warn' },
        { label: copy.kpiAvgRetention, value: data.avgRetention.toFixed(2), unit: '%', tone: 'good' },
      ]
    : [{ label: copy.power, value: '—', unit: 'Wp', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      {data ? (
        <div className="calc-diagram-wrap">
          <DegradationChart
            points={data.allYears}
            p0={p0}
            labels={{
              title: copy.chartTitle,
              yearUnit: copy.chartYearUnit,
              retention: copy.ratio,
            }}
          />
        </div>
      ) : null}
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.modelLabel}</div>
            <div className="segmented-control mb-sm">
              <button
                type="button"
                className={`segmented-btn ${warrantyModel === 'compound' ? 'active' : ''}`}
                onClick={() => setField('warrantyModel', 'compound')}
              >
                {copy.modelCompound}
              </button>
              <button
                type="button"
                className={`segmented-btn ${warrantyModel === 'linear' ? 'active' : ''}`}
                onClick={() => setField('warrantyModel', 'linear')}
              >
                {copy.modelLinear}
              </button>
            </div>
            <div className="calc-group-label">{copy.presetLabel}</div>
            <div className="preset-bar">
              {TECH_PRESETS.map((p) => {
                const isActive = firstYear === p.firstYear && annual === p.annual && years === p.years;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`preset-btn ${isActive ? 'active' : ''}`}
                    onClick={() => applyPreset(p)}
                  >
                    {p[locale]}
                  </button>
                );
              })}
            </div>
            <NumberField label={copy.p0} unit="Wp" value={p0} onChange={(v) => setField('p0', v)} step={5} min={1} />
            <PullValueButton
              label={copy.pullPower}
              value={values.modulePowerW}
              onPull={(v) => setField('p0', v)}
              formatValue={(v) => `${v.toFixed(1)} W`}
            />
            <NumberField
              label={copy.firstYear}
              unit="%"
              value={firstYear}
              onChange={(v) => setField('firstYear', v)}
              step={0.1}
              min={0}
              max={50}
              rangeHint={{ min: 0.5, max: 3, message: copy.firstYearWarn }}
            />
            <NumberField
              label={copy.annual}
              unit={copy.annualUnit}
              value={annual}
              onChange={(v) => setField('annual', v)}
              step={0.05}
              min={0}
              max={20}
              rangeHint={{ min: 0.3, max: 0.7, message: copy.annualWarn }}
            />
            <NumberField
              label={copy.years}
              unit={copy.yearUnit}
              value={years}
              onChange={(v) => setField('years', v)}
              step={1}
              min={1}
              max={40}
            />
          </>
        }
        results={
          data ? (
            <div className="degradation-table">
              <div className="segmented-control mb-sm">
                <button
                  type="button"
                  className={`segmented-btn ${viewMode === 'milestones' ? 'active' : ''}`}
                  onClick={() => setField('viewMode', 'milestones')}
                >
                  {copy.viewMilestones}
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${viewMode === 'yearly' ? 'active' : ''}`}
                  onClick={() => setField('viewMode', 'yearly')}
                >
                  {copy.viewYearly} ({data.nYears})
                </button>
              </div>
              <div className="degradation-table-head">
                <span>{copy.year}</span>
                <span>{copy.power}</span>
                <span>{copy.ratio}</span>
              </div>
              <div className={viewMode === 'yearly' ? 'degradation-table-scroll' : undefined}>
                {data.rows.map((r) => (
                  <div className="degradation-table-row" key={r.year}>
                    <span className="degradation-year">{copy.yearLabel(r.year)}</span>
                    <span className="degradation-power">{r.power.toFixed(1)} Wp</span>
                    <span className="degradation-ratio-cell">
                      <span className="degradation-bar-track" aria-hidden="true">
                        <span className="degradation-bar-fill" style={{ width: `${Math.max(0, Math.min(100, r.ratio))}%` }} />
                      </span>
                      <span className="degradation-ratio">{r.ratio.toFixed(2)}%</span>
                    </span>
                  </div>
                ))}
              </div>
              <ResultRow label={copy.endPower(data.nYears)} value={data.endRow.power.toFixed(1)} unit="Wp" tone="good" />
              <ResultRow label={copy.cumulative(data.nYears)} value={(100 - data.endRow.ratio).toFixed(2)} unit="%" tone="warn" />
              <ResultRow label={copy.avgRetention} value={data.avgRetention.toFixed(2)} unit="%" tone="good" />
              <ResultRow
                label={copy.eqFullYears}
                value={`${data.sumRetentionRatio.toFixed(2)} / ${data.nYears}`}
                unit={copy.yearUnit}
              />
              {Math.abs(data.vsPercEqYears) >= 0.01 ? (
                <ResultRow
                  label={copy.vsPercGain}
                  value={`${data.vsPercPct >= 0 ? '+' : ''}${data.vsPercPct.toFixed(2)}% (${data.vsPercEqYears >= 0 ? '+' : ''}${data.vsPercEqYears.toFixed(2)} ${copy.yearUnit})`}
                  tone={data.vsPercPct >= 0 ? 'good' : 'warn'}
                />
              ) : null}
              <button type="button" className="calc-action-btn" onClick={handleExportCsv}>
                {copy.exportCsv}
              </button>
            </div>
          ) : (
            <>
              <ResultRow label={copy.power} value="—" unit="Wp" tone="bad" />
              <ResultMessage tone="bad">{copy.invalidInput}</ResultMessage>
            </>
          )
        }
      />
    </CalcPage>
  );
}

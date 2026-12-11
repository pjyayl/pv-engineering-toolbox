import { useEffect, useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, PullValueButton } from '../../components/fields';
import AnnualYieldChart from '../../components/visuals/AnnualYieldChart';
import { useSharedValues } from '../../state/sharedValues';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const IRR_ZONES = [
  { id: 'c1', peakHours: 1850, zh: 'I类资源区 1850h', en: 'Zone I (1850h)' },
  { id: 'c2', peakHours: 1550, zh: 'II类资源区 1550h', en: 'Zone II (1550h)' },
  { id: 'c3', peakHours: 1300, zh: 'III类资源区 1300h', en: 'Zone III (1300h)' },
  { id: 'c4', peakHours: 1000, zh: 'IV类资源区 1000h', en: 'Zone IV (1000h)' },
] as const;

const TARIFF_PRESETS = [
  { id: 'ppa', selfRatio: 0, selfTariff: 0.38, exportTariff: 0.38, zh: '全额上网 (0.38)', en: 'Full Grid (0.38)' },
  { id: 'ci', selfRatio: 70, selfTariff: 0.72, exportTariff: 0.38, zh: '工商业自发自用 (70%)', en: 'C&I 70% Self-Use' },
  { id: 'res', selfRatio: 40, selfTariff: 0.55, exportTariff: 0.38, zh: '户用余电上网 (40%)', en: 'Residential 40%' },
] as const;

/** 中国典型月辐照占比（%），程序自动归一到 100% */
const MONTH_SHARE = [5.5, 6.2, 8.6, 9.7, 10.6, 10.2, 9.5, 9.3, 8.4, 7.6, 6.4, 5.4];

const DEFAULTS = {
  capacity: 1000,
  peakHours: 1300,
  pr: 0.8,
  lifetimeYears: 25,
  firstYearDeg: 2.0,
  annualDeg: 0.45,
  selfUseRatio: 70,
  selfUseTariff: 0.72,
  exportTariff: 0.38,
};

const COPY = {
  zh: {
    monthHeader: '月份',
    monthEnergy: '月发电量',
    monthChartTitle: '逐月发电量分布（按典型月辐照占比）',
    peakMonth: '峰值月',
    title: '年发电量与收益估算',
    description:
      '按装机容量、年等效峰值日照小时数与系统综合效率（PR）计算理论基准发电量 E0 = Pmp × H × PR，并计入首年及逐年衰减计算第 1 年实际发电量 E1、容量系数、全寿命周期累计发电量与售电收益。',
    note: '理论基准 E0 = Pmp × H × PR（未扣首年衰减），第 1 年实际发电量 E1 = E0 × (1 - d1)，第 y 年按 E0 × (1 - d1) × (1 - da)^(y-1) 逐年递减，与上方柱状图逐年之和完全一致。系统 PR 典型取值 0.75～0.85；第 1 年实际发电量 E1 已自动同步至「碳减排量计算」。',
    zoneLabel: '辐照资源参考预设',
    capacity: '系统装机容量 Pmp',
    pullLabel: '从「场地布置容量估算」获取',
    peakHours: '年等效峰值日照小时数 H',
    peakHoursUnit: 'h/年',
    peakHoursWarn: '常规光伏场址年等效峰值日照小时数一般为 800～2300 h/年，请核实气象辐照数据',
    pullPoaLabel: '从「倾斜面辐射量换算（POA）」获取倾斜面峰值小时',
    peakHoursOver8760: '年等效峰值日照小时数超过全年总小时数 8760 h，物理上不可能，请核实输入。',
    pr: '系统综合效率 PR',
    prWarn: '常规地面电站系统综合效率典型取值 0.75～0.85，超出该范围请核实假设是否合理',
    degradationGroup: '全寿命期衰减参数',
    lifetimeYears: '运行年限',
    yearUnit: '年',
    firstYearDeg: '首年衰减率',
    firstYearDegWarn: '常规晶硅组件首年衰减率典型取值 0.5%～3.0%',
    annualDeg: '年均衰减率',
    annualDegUnit: '%/年',
    annualDegWarn: '常规晶硅组件逐年衰减率典型取值 0.3%～0.8%',
    revenueGroup: '电价与收益估算（选填）',
    selfUseRatio: '自发自用比例',
    selfUseTariff: '自发自用替代电价',
    exportTariff: '余电上网电价',
    tariffUnit: '元/kWh',
    tariffWarn: '常规电价区间一般为 0.1～1.5 元/kWh',
    kpiYear1: '第1年实际发电量',
    kpiYield: '第1年比发电量',
    kpiRevenue: (y: number) => `${y}年累计毛收益`,
    chartTitle: '全寿命期逐年发电量预测',
    chartYearPrefix: '第',
    chartUnit: 'MWh',
    nominalEnergy: '理论基准发电量 E0（未扣衰减）',
    energy: '第 1 年实际发电量 E1（含首年衰减）',
    energyUnit: 'kWh/年',
    energyMwh: '折合第 1 年实际发电量（MWh）',
    energyMwhUnit: 'MWh/年',
    monthlyAvg: '第 1 年月均发电量',
    monthlyUnit: 'MWh/月',
    specificYield: '第 1 年单位比发电量',
    specificYieldUnit: 'kWh/kWp',
    fullLoadHours: '第 1 年等效满发小时数',
    capacityFactor: '第 1 年容量系数（CF）',
    lifetimeEnergy: (y: number) => `${y} 年累计总发电量`,
    avgAnnualEnergy: (y: number) => `${y} 年平均年发电量`,
    blendedTariff: '综合加权电价',
    year1Revenue: '第 1 年预估发电毛收益',
    lifetimeRevenue: (y: number) => `${y} 年累计发电毛收益`,
    revWanPerYr: '万元/年',
    revWan: '万元',
    invalidInput: '请输入有效的参数：装机容量 > 0、峰值日照 ≥ 0、PR 在 (0, 1]、年限 1～40 年、衰减率 [0, 100)、自用比例 [0, 100]、电价 ≥ 0。',
  },
  en: {
    monthHeader: 'Month',
    monthEnergy: 'Monthly energy',
    monthChartTitle: 'Monthly generation (typical irradiation share)',
    peakMonth: 'Peak month',
    title: 'Annual Generation & Revenue Estimate',
    description:
      'Computes nominal base generation E0 = Pmp × H × PR and applies first-year and annual degradation consistently across Year-1 yield E1, capacity factor, lifetime cumulative MWh, chart bars, and revenue.',
    note: 'Nominal E0 = Pmp × H × PR (before Year-1 degradation); Year-1 actual E1 = E0 × (1 - d1); Year y uses E0 × (1 - d1) × (1 - da)^(y-1), matching the chart bar sum exactly. System PR is typically 0.75–0.85. Year-1 actual E1 syncs automatically for "Carbon Reduction Calculation".',
    zoneLabel: 'Solar resource presets',
    capacity: 'System installed capacity Pmp',
    pullLabel: 'Pull from "Site Layout Capacity"',
    peakHours: 'Annual equivalent peak sun hours H',
    peakHoursUnit: 'h/yr',
    peakHoursWarn: 'Annual peak sun hours are typically 800–2,300 h/yr — verify against local irradiance data',
    pullPoaLabel: 'Pull tilted-plane peak hours from "POA Irradiance"',
    peakHoursOver8760: 'Annual peak sun hours exceed 8,760 h/yr (total hours in a year) — please check your input.',
    pr: 'System performance ratio PR',
    prWarn: 'Conventional ground-mount plant PR is typically 0.75–0.85 — verify your assumption if outside this range',
    degradationGroup: 'Lifetime degradation parameters',
    lifetimeYears: 'Operating lifetime',
    yearUnit: 'yrs',
    firstYearDeg: 'First-year degradation',
    firstYearDegWarn: 'Typical crystalline-silicon first-year degradation is 0.5%–3.0%',
    annualDeg: 'Annual degradation rate',
    annualDegUnit: '%/yr',
    annualDegWarn: 'Typical crystalline-silicon annual degradation is 0.3%–0.8%',
    revenueGroup: 'Tariff & Revenue Estimate',
    selfUseRatio: 'Self-consumption ratio',
    selfUseTariff: 'Self-use electricity tariff',
    exportTariff: 'Grid export / FiT tariff',
    tariffUnit: 'CNY/kWh',
    tariffWarn: 'Typical electricity tariffs range from 0.1–1.5 CNY/kWh',
    kpiYear1: 'Year-1 Generation',
    kpiYield: 'Year-1 Specific Yield',
    kpiRevenue: (y: number) => `${y}-Year Revenue`,
    chartTitle: 'Lifetime Annual Yield Projection',
    chartYearPrefix: 'Y',
    chartUnit: 'MWh',
    nominalEnergy: 'Nominal base generation E0 (pre-deg.)',
    energy: 'Year-1 actual generation E1 (after d1)',
    energyUnit: 'kWh/yr',
    energyMwh: 'Year-1 actual generation (MWh)',
    energyMwhUnit: 'MWh/yr',
    monthlyAvg: 'Year-1 monthly average yield',
    monthlyUnit: 'MWh/mo',
    specificYield: 'Year-1 specific yield',
    specificYieldUnit: 'kWh/kWp',
    fullLoadHours: 'Year-1 equivalent full-load hours',
    capacityFactor: 'Year-1 capacity factor (CF)',
    lifetimeEnergy: (y: number) => `${y}-year cumulative generation`,
    avgAnnualEnergy: (y: number) => `${y}-year average annual generation`,
    blendedTariff: 'Blended weighted tariff',
    year1Revenue: 'Year-1 gross revenue',
    lifetimeRevenue: (y: number) => `${y}-year cumulative revenue`,
    revWanPerYr: 'k CNY/yr',
    revWan: 'k CNY',
    invalidInput: 'Enter valid values: capacity > 0, peak hours ≥ 0, PR in (0, 1], lifetime 1–40 yrs, degradation [0, 100), self-use [0, 100], tariffs ≥ 0.',
  },
};

export default function AnnualGeneration() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values, setValue } = useSharedValues();
  const { state, setField, setState, reset } = useCalcState('annual-generation', DEFAULTS);
  const { capacity, peakHours, pr, lifetimeYears, firstYearDeg, annualDeg, selfUseRatio, selfUseTariff, exportTariff } = state;

  const result = useMemo(() => {
    const valid =
      Number.isFinite(capacity) &&
      capacity > 0 &&
      Number.isFinite(peakHours) &&
      peakHours >= 0 &&
      Number.isFinite(pr) &&
      pr > 0 &&
      pr <= 1 &&
      Number.isFinite(lifetimeYears) &&
      lifetimeYears >= 1 &&
      lifetimeYears <= 40 &&
      Number.isFinite(firstYearDeg) &&
      firstYearDeg >= 0 &&
      firstYearDeg < 100 &&
      Number.isFinite(annualDeg) &&
      annualDeg >= 0 &&
      annualDeg < 100 &&
      Number.isFinite(selfUseRatio) &&
      selfUseRatio >= 0 &&
      selfUseRatio <= 100 &&
      Number.isFinite(selfUseTariff) &&
      selfUseTariff >= 0 &&
      Number.isFinite(exportTariff) &&
      exportTariff >= 0;
    if (!valid) return null;

    const years = Math.round(lifetimeYears);
    const nominalEnergy = capacity * peakHours * pr; // kWh/yr (Year-0 nominal E0)
    const d1 = 1 - firstYearDeg / 100;
    const da = 1 - annualDeg / 100;
    const year1Energy = nominalEnergy * d1; // kWh/yr (Year-1 actual E1)
    const fullLoadHours = year1Energy / capacity; // kWh/kWp == h/yr
    const capacityFactorPct = (fullLoadHours / 8760) * 100;

    let lifetimeKwh = 0;
    for (let y = 1; y <= years; y++) {
      lifetimeKwh += nominalEnergy * d1 * Math.pow(da, y - 1);
    }
    const avgAnnualKwh = lifetimeKwh / years;

    const blendedTariff = (selfUseRatio / 100) * selfUseTariff + (1 - selfUseRatio / 100) * exportTariff;
    const year1RevCny = year1Energy * blendedTariff;
    const lifetimeRevCny = lifetimeKwh * blendedTariff;

    const shareSum = MONTH_SHARE.reduce((a, b) => a + b, 0);
    const months = MONTH_SHARE.map((sh, idx) => ({
      month: idx + 1,
      energy: (year1Energy * sh) / shareSum,
    }));
    const peakMonth = months.reduce((best, m) => (m.energy > best.energy ? m : best), months[0]);
    return {
      nominalEnergy,
      year1Energy,
      fullLoadHours,
      capacityFactorPct,
      years,
      lifetimeKwh,
      avgAnnualKwh,
      blendedTariff,
      year1RevCny,
      lifetimeRevCny,
      months,
      peakMonth,
    };
  }, [capacity, peakHours, pr, lifetimeYears, firstYearDeg, annualDeg, selfUseRatio, selfUseTariff, exportTariff]);

  // 把算出的第 1 年实际发电量 E1 同步写入跨计算器共享值，供"碳减排量计算"一键取用
  useEffect(() => {
    setValue('annualEnergyKwh', result && result.year1Energy > 0 ? result.year1Energy : null);
  }, [result, setValue]);

  const formatRevKpi = (cny: number) =>
    locale === 'zh' ? (cny / 10000).toFixed(1) : (cny / 1000).toFixed(1);

  const kpis: CalcKpiItem[] = result
    ? [
        {
          label: copy.kpiYear1,
          value: (result.year1Energy / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 }),
          unit: 'MWh',
          tone: 'good',
        },
        {
          label: copy.kpiYield,
          value: result.fullLoadHours.toFixed(0),
          unit: copy.specificYieldUnit,
        },
        {
          label: copy.kpiRevenue(result.years),
          value: formatRevKpi(result.lifetimeRevCny),
          unit: copy.revWan,
          tone: 'good',
        },
      ]
    : [{ label: copy.kpiYear1, value: '—', unit: 'MWh', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      {result && result.nominalEnergy > 0 ? (
        <div className="calc-diagram-wrap">
          <AnnualYieldChart
            years={result.years}
            year1Kwh={result.nominalEnergy}
            firstYearDegPct={firstYearDeg}
            annualDegPct={annualDeg}
            labels={{
              title: copy.chartTitle,
              yearPrefix: copy.chartYearPrefix,
              unit: copy.chartUnit,
            }}
          />
        </div>
      ) : null}
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.zoneLabel}</div>
            <div className="preset-bar">
              {IRR_ZONES.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  className={`preset-btn ${peakHours === z.peakHours ? 'active' : ''}`}
                  onClick={() => setField('peakHours', z.peakHours)}
                >
                  {z[locale]}
                </button>
              ))}
            </div>
            <NumberField label={copy.capacity} unit="kWp" value={capacity} onChange={(v) => setField('capacity', v)} step={1} min={0.1} />
            <PullValueButton
              label={copy.pullLabel}
              value={values.plantCapacityKw}
              onPull={(v) => setField('capacity', v)}
              formatValue={(v) => `${v.toFixed(1)} kWp`}
            />
            <NumberField
              label={copy.peakHours}
              unit={copy.peakHoursUnit}
              value={peakHours}
              onChange={(v) => setField('peakHours', v)}
              step={10}
              min={0}
              rangeHint={{ min: 800, max: 2300, message: copy.peakHoursWarn }}
            />
            <PullValueButton
              label={copy.pullPoaLabel}
              value={values.poaPeakHours}
              onPull={(v) => setField('peakHours', v)}
              formatValue={(v) => `${v.toFixed(0)} h`}
            />
            <NumberField
              label={copy.pr}
              value={pr}
              onChange={(v) => setField('pr', v)}
              step={0.01}
              min={0.1}
              max={1}
              rangeHint={{ min: 0.75, max: 0.85, message: copy.prWarn }}
            />

            <div className="calc-group-label">{copy.degradationGroup}</div>
            <NumberField
              label={copy.lifetimeYears}
              unit={copy.yearUnit}
              value={lifetimeYears}
              onChange={(v) => setField('lifetimeYears', v)}
              step={1}
              min={1}
              max={40}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.firstYearDeg}
                unit="%"
                value={firstYearDeg}
                onChange={(v) => setField('firstYearDeg', v)}
                step={0.1}
                min={0}
                max={50}
                rangeHint={{ min: 0.5, max: 3, message: copy.firstYearDegWarn }}
              />
              <NumberField
                label={copy.annualDeg}
                unit={copy.annualDegUnit}
                value={annualDeg}
                onChange={(v) => setField('annualDeg', v)}
                step={0.05}
                min={0}
                max={20}
                rangeHint={{ min: 0.3, max: 0.8, message: copy.annualDegWarn }}
              />
            </div>

            <div className="calc-group-label">{copy.revenueGroup}</div>
            <div className="preset-bar">
              {TARIFF_PRESETS.map((t) => {
                const isActive =
                  selfUseRatio === t.selfRatio &&
                  Math.abs(selfUseTariff - t.selfTariff) < 0.001 &&
                  Math.abs(exportTariff - t.exportTariff) < 0.001;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`preset-btn ${isActive ? 'active' : ''}`}
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        selfUseRatio: t.selfRatio,
                        selfUseTariff: t.selfTariff,
                        exportTariff: t.exportTariff,
                      }))
                    }
                  >
                    {t[locale]}
                  </button>
                );
              })}
            </div>
            <NumberField
              label={copy.selfUseRatio}
              unit="%"
              value={selfUseRatio}
              onChange={(v) => setField('selfUseRatio', v)}
              step={5}
              min={0}
              max={100}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.selfUseTariff}
                unit={copy.tariffUnit}
                value={selfUseTariff}
                onChange={(v) => setField('selfUseTariff', v)}
                step={0.01}
                min={0}
                rangeHint={{ min: 0.1, max: 1.5, message: copy.tariffWarn }}
              />
              <NumberField
                label={copy.exportTariff}
                unit={copy.tariffUnit}
                value={exportTariff}
                onChange={(v) => setField('exportTariff', v)}
                step={0.01}
                min={0}
                rangeHint={{ min: 0.1, max: 1.5, message: copy.tariffWarn }}
              />
            </div>
          </>
        }
        results={
          result ? (
            <>
              <table className="calc-subtable">
                <thead>
                  <tr>
                    <th>{copy.monthHeader}</th>
                    <th>{copy.monthEnergy} (kWh)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.months.map((m) => (
                    <tr key={m.month}>
                      <td>{m.month}</td>
                      <td>{Math.round(m.energy).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <ResultRow
                label={copy.peakMonth}
                value={
                  locale === 'zh'
                    ? `${result.peakMonth.month} 月（${Math.round(result.peakMonth.energy).toLocaleString()} kWh）`
                    : `Month ${result.peakMonth.month} (${Math.round(result.peakMonth.energy).toLocaleString()} kWh)`
                }
              />
              <ResultRow
                label={copy.nominalEnergy}
                value={(result.nominalEnergy / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}
                unit={copy.energyMwhUnit}
              />
              <ResultRow
                label={copy.energy}
                value={result.year1Energy.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                unit={copy.energyUnit}
                tone="good"
              />
              <ResultRow
                label={copy.energyMwh}
                value={(result.year1Energy / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}
                unit={copy.energyMwhUnit}
              />
              <ResultRow
                label={copy.monthlyAvg}
                value={(result.year1Energy / 12000).toLocaleString(undefined, { maximumFractionDigits: 1 })}
                unit={copy.monthlyUnit}
              />
              <ResultRow label={copy.specificYield} value={result.fullLoadHours.toFixed(0)} unit={copy.specificYieldUnit} />
              <ResultRow label={copy.capacityFactor} value={result.capacityFactorPct.toFixed(2)} unit="%" />
              <ResultRow
                label={copy.lifetimeEnergy(result.years)}
                value={(result.lifetimeKwh / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                unit="MWh"
                tone="good"
              />
              <ResultRow
                label={copy.avgAnnualEnergy(result.years)}
                value={(result.avgAnnualKwh / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}
                unit={copy.energyMwhUnit}
              />
              <ResultRow label={copy.blendedTariff} value={result.blendedTariff.toFixed(4)} unit={copy.tariffUnit} />
              <ResultRow label={copy.year1Revenue} value={formatRevKpi(result.year1RevCny)} unit={copy.revWanPerYr} tone="good" />
              <ResultRow
                label={copy.lifetimeRevenue(result.years)}
                value={formatRevKpi(result.lifetimeRevCny)}
                unit={copy.revWan}
                tone="good"
              />
              {peakHours > 8760 ? <ResultMessage tone="warn">{copy.peakHoursOver8760}</ResultMessage> : null}
            </>
          ) : (
            <>
              <ResultRow label={copy.energy} value="—" unit={copy.energyUnit} tone="bad" />
              <ResultMessage tone="bad">{copy.invalidInput}</ResultMessage>
            </>
          )
        }
      />
    </CalcPage>
  );
}

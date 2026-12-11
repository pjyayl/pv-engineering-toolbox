import { useEffect, useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';
import { useSharedValues } from '../../state/sharedValues';

const CHEM_PRESETS = [
  { id: 'lfp', zh: '磷酸铁锂 LFP', en: 'LiFePO4 (LFP)', cycles80: 6000, dodRef: 80 },
  { id: 'nmc', zh: '三元 NMC', en: 'NMC ternary', cycles80: 3000, dodRef: 80 },
  { id: 'lead', zh: '铅酸/胶体', en: 'Lead-acid / GEL', cycles80: 800, dodRef: 50 },
] as const;

const DEFAULTS = {
  chemistry: 'lfp' as string,
  cyclesAtRefDod: 6000,
  refDod: 80,
  operatingDod: 90,
  cyclesPerDay: 1,
  daysPerYear: 330,
  serviceYears: 10,
  eolSoh: 60,
  calendarDegPerYear: 1,
};

const COPY = {
  zh: {
    title: '电池循环寿命与吞吐量衰减模型',
    description:
      '用 DoD-循环寿命经验曲线（N ∝ DoD^-k）与等效全循环吞吐量法，估算给定运行策略下的循环寿命、年容量衰减与到达寿命终止（EOL）的年限，并输出年衰减率供储能经济性取用。替换"每年固定衰减 2%"的硬编码口径。',
    note: '经验式：N(DoD) = Nref·(DoDref/DoD)^k，k≈1.5～2.0（LFP 取 1.7）；等效吞吐量 = Σ|ΔSOC|/2 的全循环当量。年衰减 = 循环衰减（到 EOL 的线性插值）+ 日历衰减（时间项）；高温与高倍率会加速，精确模型需温度/倍率加速因子。',
    groupBatt: '电池与策略',
    chemistry: '电芯体系',
    cyclesRef: '标称循环寿命（参考 DoD 下）',
    refDod: '参考放电深度 DoDref',
    operatingDod: '运行放电深度 DoD',
    cyclesPerDay: '日均等效循环次数（充+放合为一次）',
    daysPerYear: '年运行天数',
    serviceYears: '评估年限',
    eolSoh: '寿命终止 SOH（%）',
    calendarDeg: '日历衰减率',
    cyclesAtDod: '该 DoD 下循环寿命',
    equivCyclesPerYear: '年等效循环次数',
    lifetimeYears: '循环寿命年限（到 EOL）',
    annualDegPct: '年容量衰减率（循环+日历）',
    totalThroughput: '评估期累计等效循环',
    verdict: '寿命评估',
    okMsg: (y: string, d: string) => `预计 ${y} 年到达寿命终止，年容量衰减约 ${d}%——储能经济性请按该衰减率建模。`,
    shortMsg: (y: string) => `循环寿命仅约 ${y} 年，短于评估年限：须按电池更换计入全周期成本，或降低 DoD/循环频次。`,
    invalidMsg: '请输入有效值：标称循环 ≥ 100、DoD 在 (0, 100]、循环频次 0～10、年天数 1～365、年限 1～40、EOL SOH 40～90%、日历衰减 0～5%。',
    kpiLife: '循环寿命',
    kpiDeg: '年衰减率',
    kpiCycles: '该 DoD 循环寿命',
  },
  en: {
    title: 'Battery Cycle Life & Throughput Degradation',
    description:
      'DoD–cycle-life power law (N ∝ DoD^-k) plus equivalent-full-cycle throughput to estimate cycle life, annual capacity fade and years to end-of-life. Replaces the hard-coded "2%/yr" fade assumption.',
    note: 'N(DoD) = Nref·(DoDref/DoD)^k with k≈1.5–2.0 (1.7 for LFP); throughput counts equivalent full cycles (Σ|ΔSOC|/2). Annual fade = cycling fade (linear to EOL) + calendar fade; high temperature/rate accelerate degradation — use acceleration factors for production-grade models.',
    groupBatt: 'Cell & strategy',
    chemistry: 'Chemistry',
    cyclesRef: 'Rated cycle life (at ref. DoD)',
    refDod: 'Reference DoD',
    operatingDod: 'Operating DoD',
    cyclesPerDay: 'Equivalent cycles per day',
    daysPerYear: 'Operating days per year',
    serviceYears: 'Assessment horizon',
    eolSoh: 'End-of-life SOH (%)',
    calendarDeg: 'Calendar fade rate',
    cyclesAtDod: 'Cycle life at this DoD',
    equivCyclesPerYear: 'Equivalent cycles per year',
    lifetimeYears: 'Cycle life to EOL (years)',
    annualDegPct: 'Annual capacity fade (cycle + calendar)',
    totalThroughput: 'Cumulative equiv. cycles over horizon',
    verdict: 'Life assessment',
    okMsg: (y: string, d: string) => `End-of-life in about ${y} years at ≈${d}%/yr fade — model storage economics with this rate.`,
    shortMsg: (y: string) => `Cycle life is only ≈${y} years, shorter than the horizon: budget a battery replacement or reduce DoD/cycling.`,
    invalidMsg: 'Enter valid values: rated cycles ≥ 100, DoD in (0, 100], cycles/day 0–10, days 1–365, horizon 1–40, EOL SOH 40–90%, calendar fade 0–5%.',
    kpiLife: 'Cycle Life',
    kpiDeg: 'Annual Fade',
    kpiCycles: 'Cycles at DoD',
  },
};

export interface BatteryDegradationParams {
  cyclesAtRefDod: number;
  refDod: number;
  operatingDod: number;
  cyclesPerDay: number;
  daysPerYear: number;
  serviceYears: number;
  eolSoh: number;
  calendarDegPerYear: number;
  exponentK: number;
}

/** 电池循环寿命与衰减（纯函数）：DoD 幂律 + 吞吐量线性到 EOL + 日历项 */
export function computeBatteryDegradation(p: BatteryDegradationParams) {
  const { cyclesAtRefDod, refDod, operatingDod, cyclesPerDay, daysPerYear, serviceYears, eolSoh, calendarDegPerYear, exponentK } = p;
  const valid =
    Number.isFinite(cyclesAtRefDod) && cyclesAtRefDod >= 100 &&
    Number.isFinite(refDod) && refDod > 0 && refDod <= 100 &&
    Number.isFinite(operatingDod) && operatingDod > 0 && operatingDod <= 100 &&
    Number.isFinite(cyclesPerDay) && cyclesPerDay >= 0 && cyclesPerDay <= 10 &&
    Number.isFinite(daysPerYear) && daysPerYear >= 1 && daysPerYear <= 365 &&
    Number.isFinite(serviceYears) && serviceYears >= 1 && serviceYears <= 40 &&
    Number.isFinite(eolSoh) && eolSoh >= 40 && eolSoh <= 90 &&
    Number.isFinite(calendarDegPerYear) && calendarDegPerYear >= 0 && calendarDegPerYear <= 5 &&
    Number.isFinite(exponentK) && exponentK > 0 && exponentK <= 4;
  if (!valid) return null;

  const cyclesAtDod = cyclesAtRefDod * Math.pow(refDod / operatingDod, exponentK);
  const equivPerYear = cyclesPerDay * daysPerYear;
  const lifetimeYears = equivPerYear > 0 ? cyclesAtDod / equivPerYear : Infinity;
  const fadeSpan = 100 - eolSoh;
  const cycleFadePerYear = equivPerYear > 0 && cyclesAtDod > 0 ? (fadeSpan * equivPerYear) / cyclesAtDod : 0;
  const annualDegPct = cycleFadePerYear + calendarDegPerYear;
  const totalThroughput = equivPerYear * serviceYears;

  return {
    cyclesAtDod,
    equivPerYear,
    lifetimeYears,
    annualDegPct,
    totalThroughput,
  };
}

export default function BatteryDegradation() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { setValue } = useSharedValues();
  const { state, setField, setState, reset } = useCalcState('battery-degradation', DEFAULTS);
  const { chemistry, cyclesAtRefDod, refDod, operatingDod, cyclesPerDay, daysPerYear, serviceYears, eolSoh, calendarDegPerYear } = state;

  const exponentK = CHEM_PRESETS.find((c) => c.id === chemistry)?.id === 'lead' ? 1.3 : 1.7;

  const applyPreset = (id: string) => {
    const preset = CHEM_PRESETS.find((c) => c.id === id);
    if (!preset) return;
    setState((prev) => ({
      ...prev,
      chemistry: id,
      cyclesAtRefDod: preset.cycles80,
      refDod: preset.dodRef,
      operatingDod: preset.dodRef,
    }));
  };

  const result = useMemo(
    () =>
      computeBatteryDegradation({
        cyclesAtRefDod, refDod, operatingDod, cyclesPerDay, daysPerYear,
        serviceYears, eolSoh, calendarDegPerYear, exponentK,
      }),
    [cyclesAtRefDod, refDod, operatingDod, cyclesPerDay, daysPerYear, serviceYears, eolSoh, calendarDegPerYear, exponentK],
  );

  useEffect(() => {
    setValue('batteryAnnualDegPct', result ? result.annualDegPct : null);
  }, [result, setValue]);

  const lifeLabel = result
    ? Number.isFinite(result.lifetimeYears)
      ? result.lifetimeYears.toFixed(1)
      : '∞'
    : '—';

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiLife, value: lifeLabel, unit: Number.isFinite(result.lifetimeYears) ? (locale === 'en' ? 'yr' : '年') : undefined, tone: result.lifetimeYears >= serviceYears ? 'good' : 'warn' },
        { label: copy.kpiDeg, value: result.annualDegPct.toFixed(2), unit: '%/yr' },
        { label: copy.kpiCycles, value: Math.round(result.cyclesAtDod).toLocaleString(), unit: locale === 'en' ? 'cycles' : '次' },
      ]
    : [{ label: copy.kpiLife, value: '—', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupBatt}</div>
            <SelectField
              label={copy.chemistry}
              value={chemistry}
              onChange={(v) => applyPreset(v)}
              options={CHEM_PRESETS.map((c) => ({ value: c.id, label: locale === 'en' ? c.en : c.zh }))}
            />
            <div className="calc-row-2col">
              <NumberField label={copy.cyclesRef} value={cyclesAtRefDod} onChange={(v) => setField('cyclesAtRefDod', v)} step={100} min={100} />
              <NumberField label={copy.refDod} unit="%" value={refDod} onChange={(v) => setField('refDod', v)} step={1} min={10} max={100} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.operatingDod} unit="%" value={operatingDod} onChange={(v) => setField('operatingDod', v)} step={1} min={10} max={100} />
              <NumberField label={copy.calendarDeg} unit={locale === 'en' ? '%/yr' : '%/年'} value={calendarDegPerYear} onChange={(v) => setField('calendarDegPerYear', v)} step={0.1} min={0} max={5} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.cyclesPerDay} value={cyclesPerDay} onChange={(v) => setField('cyclesPerDay', v)} step={0.5} min={0} max={10} />
              <NumberField label={copy.daysPerYear} value={daysPerYear} onChange={(v) => setField('daysPerYear', Math.round(v))} step={1} min={1} max={365} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.serviceYears} unit={locale === 'en' ? 'yr' : '年'} value={serviceYears} onChange={(v) => setField('serviceYears', Math.round(v))} step={1} min={1} max={40} />
              <NumberField label={copy.eolSoh} unit="%" value={eolSoh} onChange={(v) => setField('eolSoh', v)} step={1} min={40} max={90} />
            </div>
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.cyclesAtDod} value={Math.round(result.cyclesAtDod).toLocaleString()} unit={locale === 'en' ? 'cycles' : '次'} tone="good" />
              <ResultRow label={copy.equivCyclesPerYear} value={result.equivPerYear.toFixed(0)} unit={locale === 'en' ? 'cycles/yr' : '次/年'} />
              <ResultRow label={copy.lifetimeYears} value={lifeLabel} unit={Number.isFinite(result.lifetimeYears) ? (locale === 'en' ? 'yr' : '年') : undefined} tone={result.lifetimeYears >= serviceYears ? 'good' : 'warn'} />
              <ResultRow label={copy.annualDegPct} value={result.annualDegPct.toFixed(2)} unit="%/yr" tone="good" />
              <ResultRow label={copy.totalThroughput} value={Math.round(result.totalThroughput).toLocaleString()} unit={locale === 'en' ? 'cycles' : '次'} />
              {result.lifetimeYears >= serviceYears ? (
                <ResultMessage tone="good">{copy.okMsg(lifeLabel, result.annualDegPct.toFixed(2))}</ResultMessage>
              ) : (
                <ResultMessage tone="warn">{copy.shortMsg(lifeLabel)}</ResultMessage>
              )}
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}

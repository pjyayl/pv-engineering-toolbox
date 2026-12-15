import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const DEFAULTS = {
  peakLoadKw: 2000,
  targetKw: 1400,
  peakDurationH: 3,
  dodPct: 90,
  efficiency: 88,
  demandPrice: 40,
  demandMonths: 12,
  ratchetPct: 60,
  unitCostPerKwh: 1200,
  omPct: 1,
  cyclingDaysPerMonth: 22,
};

const COPY = {
  zh: {
    title: '储能需量削减容量配置',
    description:
      '按削峰目标与峰段持续时长配置储能放电功率与可用容量，并计入需量电价（含棘轮条款）与投资回收期。用于工商业用户侧储能的需量管理方案。',
    note: '所需放电功率 = 峰值 − 目标；可用能量 = 峰段时长 × 放电功率 /（DoD×效率）。棘轮条款下计费需量取实际峰值与过去 11 个月最高需量的 60% 之较高者；本工具按用户目标值与棘轮下限取较大者作可削减口径。',
    groupLoad: '负荷与目标',
    groupBatt: '储能配置',
    groupEcon: '需量电价与经济性',
    peakLoad: '原始峰值负荷',
    targetKw: '目标需量（削峰后）',
    peakDuration: '日峰段持续时长',
    dod: '可用放电深度 DoD',
    efficiency: '放电效率',
    demandPrice: '需量电价',
    demandMonths: '计费月数',
    ratchet: '棘轮比例（过去最高需量）',
    unitCost: '单位投资',
    omPct: '年运维费率',
    cyclingDays: '月运行天数（削峰日）',
    cutKw: '需削减功率',
    requiredPower: '储能放电功率配置',
    requiredEnergy: '所需可用容量（净）',
    requiredNominal: '所需额定容量（含 DoD）',
    monthlySaving: '月需量节省（含棘轮后）',
    ratchetFloor: '棘轮下限需量',
    effectiveCut: '有效可削减功率（棘轮后）',
    annualSaving: '年需量节省',
    annualThroughput: '年削峰放电量',
    annualCycles: '年等效削峰次数',
    capex: '项目投资',
    payback: '回收期（仅需量收益）',
    okMsg: (p: string, e: string) => `需配置约 ${p} kW / ${e} kWh 沿峰段持续放电，月需量节省已按棘轮下限折算。`,
    badMsg: '目标需量不高于棘轮下限，有效削减为零——请降低棘轮比例预期或提高目标值。',
    invalidMsg: '请输入有效值：峰值/目标 > 0 且峰值 ≥ 目标、时长 > 0、DoD/效率 0～100%、电价 ≥ 0。',
    kpiCut: '需削减功率',
    kpiEnergy: '所需额定容量',
    kpiPayback: '回收期',
  },
  en: {
    title: 'Storage Demand-Shaving Sizing',
    description:
      'Sizes discharge power and usable energy from the shaving target and peak duration, with demand-charge savings (incl. ratchet clause) and payback. For C&I user-side storage demand management.',
    note: 'Required discharge = peak − target; usable energy = peak duration × power / (DoD·efficiency). With a ratchet, billed demand is the higher of actual peak and 60% of the highest demand in the prior 11 months; savings here use the larger of target and ratchet floor.',
    groupLoad: 'Load & target',
    groupBatt: 'Storage configuration',
    groupEcon: 'Demand price & economics',
    peakLoad: 'Original peak load',
    targetKw: 'Target demand (after shaving)',
    peakDuration: 'Daily peak duration',
    dod: 'Usable DoD',
    efficiency: 'Discharge efficiency',
    demandPrice: 'Demand charge',
    demandMonths: 'Billed months',
    ratchet: 'Ratchet ratio (prior max)',
    unitCost: 'Unit capex',
    omPct: 'Annual O&M rate',
    cyclingDays: 'Operating days/month (shaving days)',
    cutKw: 'Power to shave',
    requiredPower: 'Required discharge power',
    requiredEnergy: 'Required usable energy (net)',
    requiredNominal: 'Required rated capacity (incl. DoD)',
    monthlySaving: 'Monthly demand saving (post-ratchet)',
    ratchetFloor: 'Ratchet floor demand',
    effectiveCut: 'Effective shavable power (post-ratchet)',
    annualSaving: 'Annual demand saving',
    annualThroughput: 'Annual shaving throughput',
    annualCycles: 'Annual shaving cycles',
    capex: 'Project investment',
    payback: 'Payback (demand savings only)',
    okMsg: (p: string, e: string) => `Configure ≈${p} kW / ${e} kWh to ride through the peak; monthly saving already reflects the ratchet floor.`,
    badMsg: 'Target is at or below the ratchet floor — effective shaving is zero; lower the ratchet expectation or raise the target.',
    invalidMsg: 'Enter valid values: peak/target > 0 with peak ≥ target, duration > 0, DoD/efficiency 0–100%, prices ≥ 0.',
    kpiCut: 'Power to Shave',
    kpiEnergy: 'Rated Capacity',
    kpiPayback: 'Payback',
  },
};

export interface DemandShavingParams {
  peakLoadKw: number;
  targetKw: number;
  peakDurationH: number;
  dodPct: number;
  efficiency: number;
  demandPrice: number;
  demandMonths: number;
  ratchetPct: number;
  unitCostPerKwh: number;
  omPct: number;
  cyclingDaysPerMonth: number;
}

/** 需量削减配置（纯函数）：功率/能量按峰段持续时长，收益按棘轮下限 */
export function computeDemandShaving(p: DemandShavingParams) {
  const {
    peakLoadKw, targetKw, peakDurationH, dodPct, efficiency,
    demandPrice, demandMonths, ratchetPct, unitCostPerKwh, omPct, cyclingDaysPerMonth,
  } = p;
  const valid =
    Number.isFinite(peakLoadKw) && peakLoadKw > 0 &&
    Number.isFinite(targetKw) && targetKw > 0 && targetKw <= peakLoadKw &&
    Number.isFinite(peakDurationH) && peakDurationH > 0 &&
    Number.isFinite(dodPct) && dodPct > 0 && dodPct <= 100 &&
    Number.isFinite(efficiency) && efficiency > 0 && efficiency <= 100 &&
    Number.isFinite(demandPrice) && demandPrice >= 0 &&
    Number.isFinite(demandMonths) && demandMonths >= 0 && demandMonths <= 12 &&
    Number.isFinite(ratchetPct) && ratchetPct >= 0 && ratchetPct <= 100 &&
    Number.isFinite(unitCostPerKwh) && unitCostPerKwh > 0 &&
    Number.isFinite(omPct) && omPct >= 0 &&
    Number.isFinite(cyclingDaysPerMonth) && cyclingDaysPerMonth >= 0 && cyclingDaysPerMonth <= 31;
  if (!valid) return null;

  const cutKw = peakLoadKw - targetKw;
  const requiredPower = cutKw;
  const requiredUsable = (cutKw * peakDurationH) / Math.max(0.05, efficiency / 100);
  const requiredNominal = requiredUsable / (dodPct / 100);
  const ratchetFloor = peakLoadKw * (ratchetPct / 100);
  const effectiveTarget = Math.max(targetKw, ratchetFloor);
  const effectiveCut = Math.max(0, peakLoadKw - effectiveTarget);
  const monthlySaving = effectiveCut * demandPrice;
  const annualSaving = monthlySaving * demandMonths;
  const annualCycles = cyclingDaysPerMonth * demandMonths;
  const annualThroughputKwh = effectiveCut * peakDurationH * annualCycles;
  const capex = requiredNominal * unitCostPerKwh;
  const om = (capex * omPct) / 100;
  const netAnnual = annualSaving - om;
  const payback = netAnnual > 0 ? capex / netAnnual : null;

  return {
    cutKw,
    requiredPower,
    requiredUsable,
    requiredNominal,
    ratchetFloor,
    effectiveCut,
    monthlySaving,
    annualSaving,
    annualCycles,
    annualThroughputKwh,
    capex,
    payback,
    feasible: effectiveCut > 0,
  };
}

export default function DemandShaving() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('demand-shaving', DEFAULTS);
  const {
    peakLoadKw, targetKw, peakDurationH, dodPct, efficiency,
    demandPrice, demandMonths, ratchetPct, unitCostPerKwh, omPct, cyclingDaysPerMonth,
  } = state;

  const result = useMemo(
    () =>
      computeDemandShaving({
        peakLoadKw, targetKw, peakDurationH, dodPct, efficiency,
        demandPrice, demandMonths, ratchetPct, unitCostPerKwh, omPct, cyclingDaysPerMonth,
      }),
    [peakLoadKw, targetKw, peakDurationH, dodPct, efficiency, demandPrice, demandMonths, ratchetPct, unitCostPerKwh, omPct, cyclingDaysPerMonth],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiCut, value: result.requiredPower.toFixed(0), unit: 'kW', tone: result.feasible ? 'good' : 'bad' },
        { label: copy.kpiEnergy, value: result.requiredNominal.toFixed(0), unit: 'kWh', tone: 'good' },
        {
          label: copy.kpiPayback,
          value: result.payback !== null ? result.payback.toFixed(1) : '∞',
          unit: result.payback !== null ? (locale === 'en' ? 'yr' : '年') : undefined,
          tone: result.payback !== null && result.payback <= 7 ? 'good' : 'warn',
        },
      ]
    : [{ label: copy.kpiCut, value: '—', unit: 'kW', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupLoad}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.peakLoad} unit="kW" value={peakLoadKw} onChange={(v) => setField('peakLoadKw', v)} step={50} min={1} />
              <NumberField label={copy.targetKw} unit="kW" value={targetKw} onChange={(v) => setField('targetKw', v)} step={50} min={1} />
            </div>
            <NumberField label={copy.peakDuration} unit={locale === 'en' ? 'h/day' : 'h/日'} value={peakDurationH} onChange={(v) => setField('peakDurationH', v)} step={0.5} min={0.25} max={12} />
            <div className="calc-group-label">{copy.groupBatt}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.dod} unit="%" value={dodPct} onChange={(v) => setField('dodPct', v)} step={1} min={10} max={100} />
              <NumberField label={copy.efficiency} unit="%" value={efficiency} onChange={(v) => setField('efficiency', v)} step={1} min={50} max={100} />
            </div>
            <div className="calc-group-label">{copy.groupEcon}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.demandPrice} unit={locale === 'en' ? 'CNY/kW·mo' : '元/kW·月'} value={demandPrice} onChange={(v) => setField('demandPrice', v)} step={1} min={0} />
              <NumberField label={copy.demandMonths} unit={locale === 'en' ? 'months' : '月'} value={demandMonths} onChange={(v) => setField('demandMonths', Math.round(v))} step={1} min={0} max={12} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.ratchet} unit="%" value={ratchetPct} onChange={(v) => setField('ratchetPct', v)} step={5} min={0} max={100} />
              <NumberField label={copy.cyclingDays} value={cyclingDaysPerMonth} onChange={(v) => setField('cyclingDaysPerMonth', Math.round(v))} step={1} min={0} max={31} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.unitCost} unit={locale === 'en' ? 'CNY/kWh' : '元/kWh'} value={unitCostPerKwh} onChange={(v) => setField('unitCostPerKwh', v)} step={50} min={1} />
              <NumberField label={copy.omPct} unit="%" value={omPct} onChange={(v) => setField('omPct', v)} step={0.1} min={0} />
            </div>
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.cutKw} value={result.cutKw.toFixed(0)} unit="kW" />
              <ResultRow label={copy.requiredPower} value={result.requiredPower.toFixed(0)} unit="kW" tone="good" />
              <ResultRow label={copy.requiredEnergy} value={result.requiredUsable.toFixed(0)} unit="kWh" />
              <ResultRow label={copy.requiredNominal} value={result.requiredNominal.toFixed(0)} unit="kWh" tone="good" />
              <ResultRow label={copy.ratchetFloor} value={result.ratchetFloor.toFixed(0)} unit="kW" tone="warn" />
              <ResultRow label={copy.effectiveCut} value={result.effectiveCut.toFixed(0)} unit="kW" tone={result.feasible ? 'good' : 'bad'} />
              <ResultRow label={copy.monthlySaving} value={Math.round(result.monthlySaving).toLocaleString()} unit={locale === 'en' ? 'CNY/mo' : '元/月'} />
              <ResultRow label={copy.annualSaving} value={Math.round(result.annualSaving).toLocaleString()} unit={locale === 'en' ? 'CNY/yr' : '元/年'} tone="good" />
              <ResultRow label={copy.annualCycles} value={String(result.annualCycles)} unit={locale === 'en' ? 'cycles/yr' : '次/年'} />
              <ResultRow label={copy.annualThroughput} value={Math.round(result.annualThroughputKwh).toLocaleString()} unit="kWh" />
              <ResultRow label={copy.capex} value={Math.round(result.capex).toLocaleString()} unit={locale === 'en' ? 'CNY' : '元'} />
              <ResultRow label={copy.payback} value={result.payback !== null ? result.payback.toFixed(1) : '∞'} unit={result.payback !== null ? (locale === 'en' ? 'yr' : '年') : undefined} tone={result.payback !== null && result.payback <= 7 ? 'good' : 'warn'} />
              {result.feasible ? (
                <ResultMessage tone="good">{copy.okMsg(result.requiredPower.toFixed(0), result.requiredNominal.toFixed(0))}</ResultMessage>
              ) : (
                <ResultMessage tone="bad">{copy.badMsg}</ResultMessage>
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

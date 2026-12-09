import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';
import { UNITS } from '../../components/units';

const DEFAULTS = {
  capacityKwh: 1000,
  powerKw: 500,
  dodPct: 90,
  roundTripEff: 88,
  cyclesPerDay: 1,
  daysPerYear: 330,
  peakTariff: 1.2,
  valleyTariff: 0.35,
  demandCutKw: 200,
  demandPrice: 40,
  demandMonths: 12,
  unitCostPerKwh: 1200,
  omPct: 1,
  lifetimeYears: 10,
  discountRate: 6,
};

const COPY = {
  zh: {
    title: '工商业储能并网经济性',
    description:
      '按峰谷价差套利与需量管理两类收益，计算工商业储能系统的日/年收益、投资回收期、内部收益率与平准化储能成本 LCOS，并校核循环次数是否在电池寿命范围内。用于用户侧储能方案的收益测算与容量选型对比。',
    note: '套利收益按每天固定次数的完整充放循环、全年固定运行天数估算，未做逐时分时电价与负荷曲线匹配；不含容量电价、需求响应补偿、辅助服务收益与电池梯次利用残值；电池衰减按年容量衰减近似计入循环次数校核。实际测算应以负荷曲线与当地峰谷时段为准。',
    groupSystem: '系统参数',
    groupTariff: '电价与收益',
    groupCost: '投资与寿命',
    capacityKwh: '储能容量',
    powerKw: '额定功率 PCS',
    dodPct: '放电深度 DOD',
    roundTripEff: '系统往返效率',
    roundTripHelp: '含 PCS 与电池充放电损耗，一般 85%～90%',
    cyclesPerDay: '每日充放次数',
    daysPerYear: '年运行天数',
    peakTariff: '峰段电价',
    valleyTariff: '谷段电价',
    demandCutKw: '需量削减',
    demandPrice: '需量电价',
    demandMonths: '需量计费月数',
    unitCostPerKwh: '单位投资',
    omPct: '年运维费率',
    lifetimeYears: '运营年限',
    discountRate: '折现率',
    usableKwh: '单次可用电量',
    dailyArb: '日套利收益',
    annualArb: '年套利收益',
    demandSave: '年需量节省',
    annualBenefit: '年总收益',
    capex: '项目投资',
    omCost: '年运维成本',
    netAnnual: '年净收益',
    payback: '静态回收期',
    irr: '内部收益率 IRR',
    lcos: '平准化储能成本 LCOS',
    cyclesTotal: '全周期等效循环',
    cyclesWarnMsg: (c: string, l: string) => `按当前充放频次，${l} 年累计循环 ${c} 次，已超过常见电池寿命（6000～8000 次），需降低频次或缩短运营年限。`,
    cyclesOkMsg: (c: string) => `全周期等效循环 ${c} 次，在常见电池寿命范围内。`,
    okMsg: (pb: string, irr: string, lcos: string) => `静态回收期 ${pb} 年、IRR ${irr}%、LCOS ${lcos} 元/kWh，项目具备投资价值。`,
    badMsg: (pb: string) => `回收期 ${pb} 年偏长（超出常见工商业储能 5～7 年的可接受区间），需提高峰谷价差、增加需量削减或降低单位投资。`,
    noReturnMsg: '年净收益为负，方案在当前电价结构下不可行。',
    noPayback: '运营期内未收回',
    kpiPayback: '回收期',
    kpiIrr: 'IRR',
    kpiLcos: 'LCOS',
  },
  en: {
    title: 'C&I Storage Grid-tied Economics',
    description:
      'Computes daily/annual arbitrage and demand-charge savings, payback, IRR and levelised cost of storage (LCOS) for a commercial & industrial BESS, and checks lifetime equivalent cycles against typical battery life. For user-side storage ROI and capacity comparison.',
    note: 'Arbitrage assumes a fixed number of full cycles per day over a fixed number of operating days; no time-of-use or load-profile matching; excludes capacity charges, demand-response revenue, ancillary services and second-life residual value. Degradation is approximated through the cycle check. Use actual load profiles and local peak/valley windows for a bankable estimate.',
    groupSystem: 'System',
    groupTariff: 'Tariff & revenue',
    groupCost: 'Capex & life',
    capacityKwh: 'Battery capacity',
    powerKw: 'PCS rated power',
    dodPct: 'Depth of discharge',
    roundTripEff: 'Round-trip efficiency',
    roundTripHelp: 'Including PCS and battery losses, typically 85–90%',
    cyclesPerDay: 'Cycles per day',
    daysPerYear: 'Operating days per year',
    peakTariff: 'Peak tariff',
    valleyTariff: 'Valley tariff',
    demandCutKw: 'Demand reduction',
    demandPrice: 'Demand charge',
    demandMonths: 'Billed months',
    unitCostPerKwh: 'Unit capex',
    omPct: 'Annual O&M rate',
    lifetimeYears: 'Operating years',
    discountRate: 'Discount rate',
    usableKwh: 'Usable energy per cycle',
    dailyArb: 'Daily arbitrage',
    annualArb: 'Annual arbitrage',
    demandSave: 'Annual demand saving',
    annualBenefit: 'Total annual benefit',
    capex: 'Investment',
    omCost: 'Annual O&M',
    netAnnual: 'Net annual benefit',
    payback: 'Simple payback',
    irr: 'IRR',
    lcos: 'LCOS',
    cyclesTotal: 'Lifetime equivalent cycles',
    cyclesWarnMsg: (c: string, l: string) => `${c} cycles over ${l} years exceeds typical battery life (6000–8000) — reduce cycling or shorten the life.`,
    cyclesOkMsg: (c: string) => `${c} lifetime equivalent cycles — within typical battery life.`,
    okMsg: (pb: string, irr: string, lcos: string) => `Payback ${pb} years, IRR ${irr}%, LCOS ${lcos} CNY/kWh — viable.`,
    badMsg: (pb: string) => `Payback ${pb} years is long (typical C&I storage target is 5–7 years) — raise the peak/valley spread, add demand reduction or cut capex.`,
    noReturnMsg: 'Net annual benefit is negative — the scheme is not viable under these tariffs.',
    noPayback: 'Not recovered within life',
    kpiPayback: 'Payback',
    kpiIrr: 'IRR',
    kpiLcos: 'LCOS',
  },
};

function solveIrr(cashflows: number[]): number | null {
  const npvAt = (r: number) => cashflows.reduce((acc, cf, i) => acc + cf / Math.pow(1 + r, i), 0);
  let lo = -0.9;
  let hi = 2;
  let fLo = npvAt(lo);
  let fHi = npvAt(hi);
  if (fLo * fHi > 0) return null;
  for (let i = 0; i < 200; i += 1) {
    const mid = (lo + hi) / 2;
    const fMid = npvAt(mid);
    if (Math.abs(fMid) < 1e-6) return mid;
    if (fLo * fMid < 0) {
      hi = mid;
      fHi = fMid;
    } else {
      lo = mid;
      fLo = fMid;
    }
  }
  return (lo + hi) / 2;
}

export default function BessEconomics() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const u = UNITS[locale];
  const { state, setField, reset } = useCalcState('bess-economics', DEFAULTS);
  const {
    capacityKwh,
    powerKw,
    dodPct,
    roundTripEff,
    cyclesPerDay,
    daysPerYear,
    peakTariff,
    valleyTariff,
    demandCutKw,
    demandPrice,
    demandMonths,
    unitCostPerKwh,
    omPct,
    lifetimeYears,
    discountRate,
  } = state;

  const result = useMemo(() => {
    const valid =
      Number.isFinite(capacityKwh) &&
      capacityKwh > 0 &&
      Number.isFinite(dodPct) &&
      dodPct > 0 &&
      dodPct <= 100 &&
      Number.isFinite(roundTripEff) &&
      roundTripEff > 30 &&
      roundTripEff <= 100 &&
      Number.isFinite(peakTariff) &&
      peakTariff > 0 &&
      Number.isFinite(valleyTariff) &&
      valleyTariff >= 0 &&
      Number.isFinite(unitCostPerKwh) &&
      unitCostPerKwh > 0 &&
      Number.isFinite(lifetimeYears) &&
      lifetimeYears >= 3 &&
      lifetimeYears <= 25;
    if (!valid) return { valid: false as const };

    const usable = capacityKwh * (dodPct / 100);
    const eta = roundTripEff / 100;
    // 单次套利 = 放电收入 − 充电成本（充电量 = 放电量 / 往返效率）
    const dailyArb = usable * peakTariff - (usable / eta) * valleyTariff;
    const annualArb = dailyArb * cyclesPerDay * daysPerYear;
    const demandSave = demandCutKw * demandPrice * demandMonths;
    const annualBenefit = annualArb + demandSave;
    const capex = capacityKwh * unitCostPerKwh;
    const om = (capex * omPct) / 100;
    const netAnnual = annualBenefit - om;
    const payback = netAnnual > 0 ? capex / netAnnual : null;
    const cyclesTotal = cyclesPerDay * daysPerYear * lifetimeYears;

    const flows: number[] = [-capex];
    let energyPv = 0;
    let costPv = capex;
    const r = discountRate / 100;
    for (let y = 1; y <= lifetimeYears; y += 1) {
      // 容量年衰减 2%（收益随可用容量下降）
      const deg = Math.pow(0.98, y - 1);
      const net = annualBenefit * deg - om;
      flows.push(net);
      energyPv += (usable * cyclesPerDay * daysPerYear * deg) / Math.pow(1 + r, y);
      costPv += om / Math.pow(1 + r, y);
    }
    const irr = solveIrr(flows);
    const lcos = energyPv > 0 ? costPv / energyPv : 0;
    const powerRatio = capacityKwh > 0 ? powerKw / capacityKwh : 0;

    return {
      valid: true as const,
      usable,
      dailyArb,
      annualArb,
      demandSave,
      annualBenefit,
      capex,
      om,
      netAnnual,
      payback,
      irr,
      lcos,
      cyclesTotal,
      cyclesOk: cyclesTotal <= 8000,
      powerRatio,
    };
  }, [
    capacityKwh,
    powerKw,
    dodPct,
    roundTripEff,
    cyclesPerDay,
    daysPerYear,
    peakTariff,
    valleyTariff,
    demandCutKw,
    demandPrice,
    demandMonths,
    unitCostPerKwh,
    omPct,
    lifetimeYears,
    discountRate,
  ]);

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        {
          label: copy.kpiPayback,
          value: result.payback !== null ? result.payback.toFixed(1) : copy.noPayback,
          unit: result.payback !== null ? (locale === 'zh' ? '年' : 'yr') : undefined,
          tone: result.payback !== null && result.payback <= 7 ? 'good' : 'warn',
        },
        {
          label: copy.kpiIrr,
          value: result.irr !== null ? (result.irr * 100).toFixed(1) : '—',
          unit: '%',
          tone: result.irr !== null && result.irr >= 0.08 ? 'good' : 'warn',
        },
        { label: copy.kpiLcos, value: result.lcos.toFixed(3), unit: locale === 'zh' ? '元/kWh' : 'CNY/kWh' },
      ]
    : undefined;

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupSystem}</div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.capacityKwh}
                unit="kWh"
                value={capacityKwh}
                onChange={(v) => setField('capacityKwh', v)}
                step={50}
                min={10}
              />
              <NumberField
                label={copy.powerKw}
                unit="kW"
                value={powerKw}
                onChange={(v) => setField('powerKw', v)}
                step={25}
                min={5}
              />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.dodPct}
                unit="%"
                value={dodPct}
                onChange={(v) => setField('dodPct', v)}
                step={1}
                min={30}
                max={100}
              />
              <NumberField
                label={copy.roundTripEff}
                unit="%"
                help={copy.roundTripHelp}
                value={roundTripEff}
                onChange={(v) => setField('roundTripEff', v)}
                step={1}
                min={50}
                max={100}
              />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.cyclesPerDay}
                value={cyclesPerDay}
                onChange={(v) => setField('cyclesPerDay', v)}
                step={0.5}
                min={0.5}
              />
              <NumberField
                label={copy.daysPerYear}
                unit={u.day}
                value={daysPerYear}
                onChange={(v) => setField('daysPerYear', v)}
                step={10}
                min={100}
                max={365}
              />
            </div>
            <div className="calc-group-label">{copy.groupTariff}</div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.peakTariff}
                unit={u.yuanKwh}
                value={peakTariff}
                onChange={(v) => setField('peakTariff', v)}
                step={0.05}
                min={0}
              />
              <NumberField
                label={copy.valleyTariff}
                unit={u.yuanKwh}
                value={valleyTariff}
                onChange={(v) => setField('valleyTariff', v)}
                step={0.05}
                min={0}
              />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.demandCutKw}
                unit="kW"
                value={demandCutKw}
                onChange={(v) => setField('demandCutKw', v)}
                step={10}
                min={0}
              />
              <NumberField
                label={copy.demandPrice}
                unit={u.yuanKwMonth}
                value={demandPrice}
                onChange={(v) => setField('demandPrice', v)}
                step={5}
                min={0}
              />
            </div>
            <NumberField
              label={copy.demandMonths}
              unit={u.month}
              value={demandMonths}
              onChange={(v) => setField('demandMonths', v)}
              step={1}
              min={0}
              max={12}
            />
            <div className="calc-group-label">{copy.groupCost}</div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.unitCostPerKwh}
                unit={u.yuanKwh}
                value={unitCostPerKwh}
                onChange={(v) => setField('unitCostPerKwh', v)}
                step={50}
                min={100}
                rangeHint={{ min: 500, max: 2500, message: copy.note }}
              />
              <NumberField label={copy.omPct} unit="%" value={omPct} onChange={(v) => setField('omPct', v)} step={0.1} min={0} />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.lifetimeYears}
                unit={u.year}
                value={lifetimeYears}
                onChange={(v) => setField('lifetimeYears', Math.round(v))}
                step={1}
                min={3}
                max={25}
              />
              <NumberField
                label={copy.discountRate}
                unit="%"
                value={discountRate}
                onChange={(v) => setField('discountRate', v)}
                step={0.5}
                min={0}
                max={20}
              />
            </div>
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.netAnnual} value="—" />
              <ResultMessage tone="bad">{copy.roundTripHelp}</ResultMessage>
            </>
          ) : (
            <>
              <ResultRow label={copy.usableKwh} value={result.usable.toFixed(0)} unit="kWh" />
              <ResultRow label={copy.dailyArb} value={result.dailyArb.toFixed(0)} unit={u.yuanDay} tone={result.dailyArb > 0 ? 'good' : 'bad'} />
              <ResultRow label={copy.annualArb} value={Math.round(result.annualArb).toLocaleString()} unit={u.yuanYear} />
              <ResultRow label={copy.demandSave} value={Math.round(result.demandSave).toLocaleString()} unit={u.yuanYear} />
              <ResultRow label={copy.annualBenefit} value={Math.round(result.annualBenefit).toLocaleString()} unit={u.yuanYear} tone="good" />
              <ResultRow label={copy.capex} value={Math.round(result.capex).toLocaleString()} unit={u.yuan} />
              <ResultRow label={copy.omCost} value={Math.round(result.om).toLocaleString()} unit={u.yuanYear} />
              <ResultRow
                label={copy.netAnnual}
                value={Math.round(result.netAnnual).toLocaleString()}
                unit={u.yuanYear}
                tone={result.netAnnual > 0 ? 'good' : 'bad'}
              />
              <ResultRow
                label={copy.payback}
                value={result.payback !== null ? result.payback.toFixed(1) : copy.noPayback}
                unit={result.payback !== null ? u.year : undefined}
                tone={result.payback !== null && result.payback <= 7 ? 'good' : 'warn'}
              />
              <ResultRow
                label={copy.irr}
                value={result.irr !== null ? (result.irr * 100).toFixed(2) : '—'}
                unit="%"
                tone={result.irr !== null && result.irr >= 0.08 ? 'good' : 'warn'}
              />
              <ResultRow label={copy.lcos} value={result.lcos.toFixed(3)} unit={u.yuanKwh} />
              <ResultRow
                label={copy.cyclesTotal}
                value={Math.round(result.cyclesTotal).toLocaleString()}
                unit={u.cycles}
                tone={result.cyclesOk ? 'good' : 'bad'}
              />
              {result.netAnnual <= 0 ? (
                <ResultMessage tone="bad">{copy.noReturnMsg}</ResultMessage>
              ) : result.payback !== null && result.payback <= 7 ? (
                <ResultMessage tone="good">
                  {copy.okMsg(
                    result.payback.toFixed(1),
                    result.irr !== null ? (result.irr * 100).toFixed(1) : '—',
                    result.lcos.toFixed(3),
                  )}
                </ResultMessage>
              ) : (
                <ResultMessage tone="warn">
                  {copy.badMsg(result.payback !== null ? result.payback.toFixed(1) : '—')}
                </ResultMessage>
              )}
              {result.cyclesOk ? (
                <ResultMessage tone="good">{copy.cyclesOkMsg(Math.round(result.cyclesTotal).toLocaleString())}</ResultMessage>
              ) : (
                <ResultMessage tone="bad">
                  {copy.cyclesWarnMsg(Math.round(result.cyclesTotal).toLocaleString(), String(lifetimeYears))}
                </ResultMessage>
              )}
            </>
          )
        }
      />
    </CalcPage>
  );
}

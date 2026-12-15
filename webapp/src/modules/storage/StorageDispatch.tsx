import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const DEFAULTS = {
  capacityKwh: 1000,
  powerKw: 500,
  dodPct: 90,
  chargeEff: 94,
  dischargeEff: 94,
  peakTariff: 1.2,
  valleyTariff: 0.35,
  flatTariff: 0.65,
  peakHours: '11-14,18-21' as string,
  valleyHours: '0-7,23-24' as string,
  initialSoc: 50,
  operatingDays: 330,
};

const COPY = {
  zh: {
    title: '储能逐时调度与套利模拟',
    description:
      '按 24 小时分时电价窗口逐时模拟充放电调度（谷充、峰放、SOC 约束、功率与效率），给出日/年套利收益、等效循环与实际放电深度。比"每日整循环 × 价差"的粗算更贴合真实 EMS 策略。',
    note: '采用周期稳态 24h 闭环调度作为日/年套利基准（消去首日初始 SOC 带来的虚假虚高）：谷段充满，峰段放空；若峰平电价差覆盖往返效率（峰价×η充×η放 > 平价），在下一谷段前存在待供峰段时自动平段补电（两充两放）。',
    groupBatt: '电池与变流器',
    groupPrice: '分时电价窗口',
    capacity: '额定容量',
    power: 'PCS 额定功率',
    dod: '放电深度上限 DoD',
    chargeEff: '充电效率',
    dischargeEff: '放电效率',
    peakTariff: '峰段电价',
    valleyTariff: '谷段电价',
    flatTariff: '平段电价',
    peakHours: '峰段时窗（如 11-14,18-21）',
    valleyHours: '谷段时窗（如 0-7,23-24）',
    initialSoc: '初始 SOC',
    operatingDays: '年运行天数',
    dailyEnergy: '单日放电量（稳态）',
    dailyCycles: '等效循环/日',
    dailyProfit: '单日套利净收益（稳态）',
    day1Profit: '首日净收益（按初始 SOC）',
    annualProfit: '年套利净收益',
    socMin: '最低 SOC（触底小时数）',
    verdict: '调度可行性',
    okMsg: (a: string) => `年净套利约 ${a} 元，调度在功率/SOC 约束内可实现；实际 EMS 还需叠加需量与备用策略。`,
    badMsg: '当前价差不足以覆盖往返损耗，逐时套利为负——请核对分时电价或降低效率损耗假设。',
    invalidMsg: '请输入有效值：容量/功率 > 0、DoD 与效率 0～100%、电价 ≥ 0、初始 SOC 0～100%、运行天数 1～365。',
    kpiDaily: '日套利',
    kpiAnnual: '年套利',
    kpiCycles: '等效循环/日',
  },
  en: {
    title: 'Storage Hourly Dispatch & Arbitrage',
    description:
      'Hour-by-hour dispatch simulation against time-of-use windows (valley charge, peak discharge, SOC and power limits, efficiencies) — daily/annual arbitrage, equivalent cycles and realized DoD. Closer to a real EMS than "one full cycle × spread".',
    note: 'Uses converged 24h periodic steady-state dispatch for daily/annual arbitrage (removing initial-SOC distortion): charges during valleys, discharges during peaks, and tops up during flat hours before upcoming peaks whenever peak·ηc·ηd > flat tariff.',
    groupBatt: 'Battery & PCS',
    groupPrice: 'Time-of-use windows',
    capacity: 'Rated capacity',
    power: 'PCS rated power',
    dod: 'Max depth of discharge',
    chargeEff: 'Charge efficiency',
    dischargeEff: 'Discharge efficiency',
    peakTariff: 'Peak tariff',
    valleyTariff: 'Valley tariff',
    flatTariff: 'Flat tariff',
    peakHours: 'Peak window (e.g. 11-14,18-21)',
    valleyHours: 'Valley window (e.g. 0-7,23-24)',
    initialSoc: 'Initial SOC',
    operatingDays: 'Operating days per year',
    dailyEnergy: 'Daily discharged (steady-state)',
    dailyCycles: 'Equivalent cycles/day',
    dailyProfit: 'Daily net arbitrage (steady-state)',
    day1Profit: 'Day-1 net arbitrage (at initial SOC)',
    annualProfit: 'Annual net arbitrage',
    socMin: 'Minimum SOC hours at floor',
    verdict: 'Dispatch feasibility',
    okMsg: (a: string) => `≈${a} CNY/yr net arbitrage, feasible within power/SOC limits; layer demand & reserve strategies in the real EMS.`,
    badMsg: 'The spread cannot cover round-trip losses — hourly arbitrage is negative; check tariffs or efficiency assumptions.',
    invalidMsg: 'Enter valid values: capacity/power > 0, DoD & efficiencies 0–100%, tariffs ≥ 0, initial SOC 0–100%, days 1–365.',
    kpiDaily: 'Daily Arbitrage',
    kpiAnnual: 'Annual Arbitrage',
    kpiCycles: 'Eq. Cycles/Day',
  },
};

export interface StorageDispatchParams {
  capacityKwh: number;
  powerKw: number;
  dodPct: number;
  chargeEff: number;
  dischargeEff: number;
  peakTariff: number;
  valleyTariff: number;
  flatTariff: number;
  peakHours: string;
  valleyHours: string;
  initialSoc: number;
  operatingDays: number;
}

function parseWindows(s: string): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const part of s.split(',')) {
    const m = part.trim().match(/^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)$/);
    if (!m) continue;
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (Number.isFinite(a) && Number.isFinite(b)) out.push([a, b]);
  }
  return out;
}
function inWindow(hour: number, wins: Array<[number, number]>): boolean {
  return wins.some(([a, b]) => {
    if (a === b) return false;
    return b > a ? hour >= a && hour < b : hour >= a || hour < b;
  });
}

/** 逐时调度套利（纯函数）：周期稳态 24h 代表日 × 年运行天数（同时返回首日从 initialSoc 出发的对比） */
export function computeStorageDispatch(p: StorageDispatchParams) {
  const {
    capacityKwh, powerKw, dodPct, chargeEff, dischargeEff,
    peakTariff, valleyTariff, flatTariff, peakHours, valleyHours, initialSoc, operatingDays,
  } = p;
  const valid =
    Number.isFinite(capacityKwh) && capacityKwh > 0 &&
    Number.isFinite(powerKw) && powerKw > 0 &&
    Number.isFinite(dodPct) && dodPct > 0 && dodPct <= 100 &&
    Number.isFinite(chargeEff) && chargeEff > 0 && chargeEff <= 100 &&
    Number.isFinite(dischargeEff) && dischargeEff > 0 && dischargeEff <= 100 &&
    Number.isFinite(peakTariff) && peakTariff >= 0 &&
    Number.isFinite(valleyTariff) && valleyTariff >= 0 &&
    Number.isFinite(flatTariff) && flatTariff >= 0 &&
    Number.isFinite(initialSoc) && initialSoc >= 0 && initialSoc <= 100 &&
    Number.isFinite(operatingDays) && operatingDays >= 1 && operatingDays <= 365;
  if (!valid) return null;

  const peakWins = parseWindows(peakHours);
  const valleyWins = parseWindows(valleyHours);
  if (peakWins.length === 0 && valleyWins.length === 0) return null;

  const usableMax = capacityKwh;
  const usableMin = capacityKwh * (1 - dodPct / 100);
  const etaC = chargeEff / 100;
  const etaD = dischargeEff / 100;
  const flatChargeBeneficial = peakTariff * etaC * etaD > flatTariff;

  const hourKind = Array.from({ length: 24 }, (_, h) => {
    const mid = h + 0.5;
    if (inWindow(mid, peakWins)) return 'peak' as const;
    if (inWindow(mid, valleyWins)) return 'valley' as const;
    return 'flat' as const;
  });

  // 每个平段小时前瞻：统计到达下一谷段之前待服务的峰段小时数（两充两放经济性判断）
  const peaksBeforeNextValley = Array.from({ length: 24 }, (_, h) => {
    if (hourKind[h] !== 'flat' || !flatChargeBeneficial) return 0;
    let peaks = 0;
    for (let step = 1; step < 24; step += 1) {
      const k = hourKind[(h + step) % 24];
      if (k === 'valley') break;
      if (k === 'peak') peaks += 1;
    }
    return peaks;
  });

  const runDay = (startSoc: number) => {
    let soc = Math.min(usableMax, Math.max(usableMin, startSoc));
    let discharged = 0;
    let charged = 0;
    let profit = 0;
    let floorHours = 0;
    let ceilHours = 0;

    for (let h = 0; h < 24; h += 1) {
      const kind = hourKind[h];
      if (kind === 'valley') {
        const room = (usableMax - soc) / etaC;
        const buy = Math.min(powerKw, room);
        soc += buy * etaC;
        charged += buy;
        profit -= buy * valleyTariff;
        if (soc >= usableMax - 1e-9) ceilHours += 1;
      } else if (kind === 'peak') {
        const avail = Math.max(0, soc - usableMin);
        const sellStored = Math.min(avail, powerKw / etaD);
        const sell = sellStored * etaD;
        soc -= sellStored;
        discharged += sell;
        profit += sell * peakTariff;
        if (soc <= usableMin + 1e-9) floorHours += 1;
      } else if (peaksBeforeNextValley[h] > 0) {
        const neededStored = peaksBeforeNextValley[h] * (powerKw / etaD);
        const targetSoc = Math.min(usableMax, usableMin + neededStored);
        if (soc < targetSoc) {
          const room = (targetSoc - soc) / etaC;
          const buy = Math.min(powerKw, room);
          soc += buy * etaC;
          charged += buy;
          profit -= buy * flatTariff;
        }
      }
    }

    return { soc, discharged, charged, profit, floorHours, ceilHours };
  };

  // 首日从用户 initialSoc 出发，随后收敛至周期稳态（startSoc == endSoc，防初始 SOC 套利幻觉）
  const day1 = runDay((initialSoc / 100) * capacityKwh);
  let steady = day1;
  let prevStart = (initialSoc / 100) * capacityKwh;
  for (let iter = 0; iter < 5; iter += 1) {
    if (Math.abs(steady.soc - prevStart) < 1e-6) break;
    prevStart = steady.soc;
    steady = runDay(prevStart);
  }

  const eqCycles = capacityKwh > 0 ? steady.discharged / capacityKwh : 0;
  return {
    dailyCharged: steady.charged,
    dailyDischarged: steady.discharged,
    dailyProfit: steady.profit,
    day1Profit: day1.profit,
    annualProfit: steady.profit * operatingDays,
    eqCycles,
    annualCycles: eqCycles * operatingDays,
    finalSoc: day1.soc,
    floorHours: steady.floorHours,
    ceilHours: steady.ceilHours,
    feasible: steady.profit > 0,
  };
}

export default function StorageDispatch() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('storage-dispatch', DEFAULTS);
  const {
    capacityKwh, powerKw, dodPct, chargeEff, dischargeEff,
    peakTariff, valleyTariff, flatTariff, peakHours, valleyHours, initialSoc, operatingDays,
  } = state;

  const result = useMemo(
    () =>
      computeStorageDispatch({
        capacityKwh, powerKw, dodPct, chargeEff, dischargeEff,
        peakTariff, valleyTariff, flatTariff, peakHours, valleyHours, initialSoc, operatingDays,
      }),
    [capacityKwh, powerKw, dodPct, chargeEff, dischargeEff, peakTariff, valleyTariff, flatTariff, peakHours, valleyHours, initialSoc, operatingDays],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiDaily, value: Math.round(result.dailyProfit).toLocaleString(), unit: locale === 'en' ? 'CNY' : '元', tone: result.feasible ? 'good' : 'bad' },
        { label: copy.kpiAnnual, value: Math.round(result.annualProfit).toLocaleString(), unit: locale === 'en' ? 'CNY/yr' : '元/年', tone: result.feasible ? 'good' : 'bad' },
        { label: copy.kpiCycles, value: result.eqCycles.toFixed(2) },
      ]
    : [{ label: copy.kpiDaily, value: '—', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupBatt}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.capacity} unit="kWh" value={capacityKwh} onChange={(v) => setField('capacityKwh', v)} step={50} min={1} />
              <NumberField label={copy.power} unit="kW" value={powerKw} onChange={(v) => setField('powerKw', v)} step={25} min={1} />
            </div>
            <div className="calc-row-3col">
              <NumberField label={copy.dod} unit="%" value={dodPct} onChange={(v) => setField('dodPct', v)} step={1} min={10} max={100} />
              <NumberField label={copy.chargeEff} unit="%" value={chargeEff} onChange={(v) => setField('chargeEff', v)} step={1} min={50} max={100} />
              <NumberField label={copy.dischargeEff} unit="%" value={dischargeEff} onChange={(v) => setField('dischargeEff', v)} step={1} min={50} max={100} />
            </div>
            <NumberField label={copy.initialSoc} unit="%" value={initialSoc} onChange={(v) => setField('initialSoc', v)} step={5} min={0} max={100} />
            <div className="calc-group-label">{copy.groupPrice}</div>
            <div className="calc-row-3col">
              <NumberField label={copy.peakTariff} unit={locale === 'en' ? 'CNY/kWh' : '元/kWh'} value={peakTariff} onChange={(v) => setField('peakTariff', v)} step={0.05} min={0} />
              <NumberField label={copy.valleyTariff} unit={locale === 'en' ? 'CNY/kWh' : '元/kWh'} value={valleyTariff} onChange={(v) => setField('valleyTariff', v)} step={0.05} min={0} />
              <NumberField label={copy.flatTariff} unit={locale === 'en' ? 'CNY/kWh' : '元/kWh'} value={flatTariff} onChange={(v) => setField('flatTariff', v)} step={0.05} min={0} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="sd-peak-hours"><span>{copy.peakHours}</span></label>
              <input id="sd-peak-hours" type="text" className="field-input" value={peakHours} onChange={(e) => setField('peakHours', e.target.value)} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="sd-valley-hours"><span>{copy.valleyHours}</span></label>
              <input id="sd-valley-hours" type="text" className="field-input" value={valleyHours} onChange={(e) => setField('valleyHours', e.target.value)} />
            </div>
            <NumberField label={copy.operatingDays} value={operatingDays} onChange={(v) => setField('operatingDays', Math.round(v))} step={1} min={1} max={365} />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.dailyEnergy} value={result.dailyDischarged.toFixed(0)} unit="kWh" tone="good" />
              <ResultRow label={copy.dailyProfit} value={Math.round(result.dailyProfit).toLocaleString()} unit={locale === 'en' ? 'CNY/day' : '元/日'} tone={result.feasible ? 'good' : 'bad'} />
              <ResultRow label={copy.day1Profit} value={Math.round(result.day1Profit).toLocaleString()} unit={locale === 'en' ? 'CNY' : '元'} />
              <ResultRow label={copy.annualProfit} value={Math.round(result.annualProfit).toLocaleString()} unit={locale === 'en' ? 'CNY/yr' : '元/年'} tone={result.feasible ? 'good' : 'bad'} />
              <ResultRow label={copy.dailyCycles} value={result.eqCycles.toFixed(2)} />
              <ResultRow label={copy.socMin} value={String(result.floorHours)} unit={locale === 'en' ? 'h/day' : 'h/日'} tone={result.floorHours > 0 ? 'warn' : 'default'} />
              <ResultRow label={copy.verdict} value={result.feasible ? copy.okMsg(Math.round(result.annualProfit).toLocaleString()).split(' ')[0] : copy.badMsg} tone={result.feasible ? 'good' : 'bad'} />
              {result.feasible ? (
                <ResultMessage tone="good">{copy.okMsg(Math.round(result.annualProfit).toLocaleString())}</ResultMessage>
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
import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, PullValueButton } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';
import { useSharedValues } from '../../state/sharedValues';
import { UNITS } from '../../components/units';

const DEFAULTS = {
  capacityKwp: 1000,
  unitCostPerW: 3.2,
  yieldPerKwp: 1200,
  selfUseRatio: 80,
  selfUseTariff: 0.65,
  exportTariff: 0.35,
  omPerKwpYear: 40,
  firstYearDeg: 2,
  annualDeg: 0.5,
  lifetimeYears: 25,
  discountRate: 6,
};

const COPY = {
  zh: {
    title: '项目现金流 / IRR / LCOE',
    description:
      '按装机容量、单位造价、发电量、消纳比例与电价生成全生命周期现金流表，计算静态与动态回收期、25 年净现值 NPV、内部收益率 IRR 与平准化度电成本 LCOE。用于客户投资回报测算与投标经济性对比。',
    note: '不考虑融资成本、税费、补贴退坡、土地/屋顶租金与保险；运维费不随通胀调整；自发自用比例与电价按全年平均简化，未做逐时分时电价建模。实际财务评价应按项目财务模型与当地电价政策执行。',
    groupBase: '项目条件',
    groupTariff: '电价与消纳',
    groupCost: '成本与寿命',
    capacityKwp: '装机容量',
    pullCapacity: '从「场地布置容量估算」获取装机',
    unitCostPerW: '单位造价',
    unitCostHelp: '含组件、逆变器、支架、电气与施工，元/W',
    yieldPerKwp: '首年单位发电量',
    yieldPerKwpHelp: 'kWh/kWp，可由「系统 PR 分项」或「年发电量估算」获取',
    selfUseRatio: '自发自用比例',
    selfUseTariff: '自用电价',
    exportTariff: '上网电价',
    omPerKwpYear: '年运维成本',
    omHelp: '按装机计，元/kWp·年',
    firstYearDeg: '首年衰减',
    annualDeg: '年衰减率',
    lifetimeYears: '运营期',
    discountRate: '折现率',
    capex: '项目总投资',
    year1Revenue: '首年售电收入',
    omCost: '年运维成本',
    payback: '静态回收期',
    paybackDyn: '动态回收期',
    npv: '净现值 NPV（25 年）',
    irr: '内部收益率 IRR',
    lcoe: '平准化度电成本 LCOE',
    totalNet: '全周期净收益',
    verdict: '投资评价',
    good: '收益良好',
    normal: '收益一般',
    bad: '收益偏低',
    tableYear: '年',
    tableEnergy: '发电量',
    tableCash: '净现金流',
    tableCum: '累计现金流',
    okMsg: (irr: string, pb: string) => `IRR = ${irr}%，静态回收期 ${pb} 年，高于基准折现率，项目具备投资价值。`,
    badMsg: (irr: string, r: string) => `IRR = ${irr}% 低于折现率 ${r}%，按当前造价与电价不具备经济性，需降本或提高消纳比例。`,
    noPayback: '运营期内未收回投资',
    kpiIrr: 'IRR',
    kpiPayback: '回收期',
    kpiLcoe: 'LCOE',
  },
  en: {
    title: 'Project Cash Flow / IRR / LCOE',
    description:
      'Builds a full-lifecycle cash flow from capacity, unit cost, yield, self-consumption ratio and tariffs, then computes simple and discounted payback, 25-year NPV, IRR and LCOE. For customer ROI estimates and bid economics.',
    note: 'Excludes financing, taxes, subsidy step-downs, land/roof rent and insurance; O&M is not inflation-adjusted; self-consumption and tariffs are annual averages rather than time-of-use modelling. Real appraisal should follow the project financial model and local tariff policy.',
    groupBase: 'Project',
    groupTariff: 'Tariff & consumption',
    groupCost: 'Cost & life',
    capacityKwp: 'DC capacity',
    pullCapacity: 'Pull capacity from Site Layout Capacity',
    unitCostPerW: 'Unit capex',
    unitCostHelp: 'Modules, inverter, mounting, electrical, installation — CNY/W',
    yieldPerKwp: 'First-year specific yield',
    yieldPerKwpHelp: 'kWh/kWp, from the PR breakdown or annual generation tools',
    selfUseRatio: 'Self-consumption ratio',
    selfUseTariff: 'Self-use tariff',
    exportTariff: 'Export tariff',
    omPerKwpYear: 'Annual O&M',
    omHelp: 'Per kWp per year, CNY',
    firstYearDeg: 'First-year degradation',
    annualDeg: 'Annual degradation',
    lifetimeYears: 'Operating life',
    discountRate: 'Discount rate',
    capex: 'Total investment',
    year1Revenue: 'Year-1 revenue',
    omCost: 'Annual O&M cost',
    payback: 'Simple payback',
    paybackDyn: 'Discounted payback',
    npv: 'NPV (25 years)',
    irr: 'IRR',
    lcoe: 'LCOE',
    totalNet: 'Lifetime net profit',
    verdict: 'Investment view',
    good: 'Attractive',
    normal: 'Moderate',
    bad: 'Weak',
    tableYear: 'Year',
    tableEnergy: 'Energy',
    tableCash: 'Net cash',
    tableCum: 'Cumulative',
    okMsg: (irr: string, pb: string) => `IRR = ${irr}% with ${pb}-year payback — above the discount rate, economically viable.`,
    badMsg: (irr: string, r: string) => `IRR = ${irr}% is below the ${r}% discount rate — not viable at this capex/tariff; cut cost or raise self-consumption.`,
    noPayback: 'Not recovered within the operating life',
    kpiIrr: 'IRR',
    kpiPayback: 'Payback',
    kpiLcoe: 'LCOE',
  },
};

/** 二分法求 IRR：给定逐年净现金流（index 0 为初始投资，负值） */
function solveIrr(cashflows: number[]): number | null {
  const npvAt = (r: number) => cashflows.reduce((acc, cf, i) => acc + cf / Math.pow(1 + r, i), 0);
  let lo = -0.9;
  let hi = 1.5;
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

export interface CashflowParams {
  capacityKwp: number;
  unitCostPerW: number;
  yieldPerKwp: number;
  selfUseRatio: number;
  selfUseTariff: number;
  exportTariff: number;
  omPerKwpYear: number;
  firstYearDeg: number;
  annualDeg: number;
  lifetimeYears: number;
  discountRate: number;
}

/** 逐年现金流 / NPV / IRR / LCOE（纯函数） */
export function computeCashflow(p: CashflowParams) {
  const { capacityKwp, unitCostPerW, yieldPerKwp, selfUseRatio, selfUseTariff, exportTariff, omPerKwpYear, firstYearDeg, annualDeg, lifetimeYears, discountRate } = p;
    const valid =
      Number.isFinite(capacityKwp) &&
      capacityKwp > 0 &&
      Number.isFinite(unitCostPerW) &&
      unitCostPerW > 0 &&
      Number.isFinite(yieldPerKwp) &&
      yieldPerKwp > 0 &&
      Number.isFinite(lifetimeYears) &&
      lifetimeYears >= 5 &&
      lifetimeYears <= 40;
    if (!valid) return { valid: false as const };

    const capex = capacityKwp * unitCostPerW * 1000; // 元
    const om = capacityKwp * omPerKwpYear;
    const r = discountRate / 100;
    const ratio = Math.min(1, Math.max(0, selfUseRatio / 100));
    const blended = ratio * selfUseTariff + (1 - ratio) * exportTariff;

    const years: { year: number; energy: number; cash: number; cum: number; cumDisc: number }[] = [];
    let cum = 0;
    let cumDisc = 0;
    let energyPv = 0;
    let costPv = capex;
    let payback: number | null = null;
    let paybackDyn: number | null = null;
    const flows: number[] = [-capex];

    for (let y = 1; y <= lifetimeYears; y += 1) {
      const degFactor = (1 - firstYearDeg / 100) * Math.pow(1 - annualDeg / 100, y - 1);
      const energy = capacityKwp * yieldPerKwp * degFactor;
      const revenue = energy * blended;
      const net = revenue - om;
      const df = Math.pow(1 + r, -y);
      cum += net;
      cumDisc += net * df;
      energyPv += energy * df;
      costPv += (om * df) as number;
      if (payback === null && cum >= capex) payback = y - 1 + (capex - (cum - net)) / net;
      if (paybackDyn === null && cumDisc >= capex) paybackDyn = y - 1 + (capex - (cumDisc - net * df)) / (net * df);
      years.push({ year: y, energy, cash: net, cum: cum - capex, cumDisc: cumDisc - capex });
      flows.push(net);
    }

    const npv = flows.reduce((acc, cf, i) => acc + cf / Math.pow(1 + r, i), 0);
    const irr = solveIrr(flows);
    const lcoe = energyPv > 0 ? costPv / energyPv : 0;
    const totalNet = cum - capex;
    const level: 'good' | 'normal' | 'bad' =
      irr === null ? 'bad' : irr >= 0.08 ? 'good' : irr >= r ? 'normal' : 'bad';

    return {
      valid: true as const,
      capex,
      om,
      blended,
      year1Energy: capacityKwp * yieldPerKwp * (1 - firstYearDeg / 100),
      year1Revenue: capacityKwp * yieldPerKwp * (1 - firstYearDeg / 100) * blended,
      payback,
      paybackDyn,
      npv,
      irr,
      lcoe,
      totalNet,
      level,
      years,
    };
}

export default function CashflowIrr() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const u = UNITS[locale];
  const { state, setField, reset } = useCalcState('cashflow-irr', DEFAULTS);
  const { values } = useSharedValues();
  const {
    capacityKwp,
    unitCostPerW,
    yieldPerKwp,
    selfUseRatio,
    selfUseTariff,
    exportTariff,
    omPerKwpYear,
    firstYearDeg,
    annualDeg,
    lifetimeYears,
    discountRate,
  } = state;

  const result = useMemo(
    () =>
      computeCashflow({
        capacityKwp,
        unitCostPerW,
        yieldPerKwp,
        selfUseRatio,
        selfUseTariff,
        exportTariff,
        omPerKwpYear,
        firstYearDeg,
        annualDeg,
        lifetimeYears,
        discountRate,
      }),
    [capacityKwp, unitCostPerW, yieldPerKwp, selfUseRatio, selfUseTariff, exportTariff, omPerKwpYear, firstYearDeg, annualDeg, lifetimeYears, discountRate],
  );

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        {
          label: copy.kpiIrr,
          value: result.irr !== null ? (result.irr * 100).toFixed(1) : '—',
          unit: '%',
          tone: result.level === 'good' ? 'good' : result.level === 'normal' ? 'warn' : 'bad',
        },
        {
          label: copy.kpiPayback,
          value: result.payback !== null ? result.payback.toFixed(1) : copy.noPayback,
          unit: result.payback !== null ? (locale === 'zh' ? '年' : 'yr') : undefined,
        },
        { label: copy.kpiLcoe, value: result.lcoe.toFixed(3), unit: locale === 'zh' ? '元/kWh' : 'CNY/kWh' },
      ]
    : undefined;

  const tableRows = result.valid
    ? result.years.filter((y) => y.year <= 5 || y.year % 5 === 0 || y.year === result.years.length)
    : [];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupBase}</div>
            <NumberField
              label={copy.capacityKwp}
              unit="kWp"
              value={capacityKwp}
              onChange={(v) => setField('capacityKwp', v)}
              step={10}
              min={1}
            />
            <PullValueButton
              label={copy.pullCapacity}
              value={values.plantCapacityKw}
              onPull={(v) => setField('capacityKwp', v)}
              formatValue={(v) => v.toFixed(0)}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.unitCostPerW}
                unit={u.yuanW}
                help={copy.unitCostHelp}
                value={unitCostPerW}
                onChange={(v) => setField('unitCostPerW', v)}
                step={0.1}
                min={0.5}
                rangeHint={{ min: 1.8, max: 6, message: copy.unitCostHelp }}
              />
              <NumberField
                label={copy.yieldPerKwp}
                unit="kWh/kWp"
                help={copy.yieldPerKwpHelp}
                value={yieldPerKwp}
                onChange={(v) => setField('yieldPerKwp', v)}
                step={10}
                min={100}
                rangeHint={{ min: 700, max: 2000, message: copy.yieldPerKwpHelp }}
              />
            </div>
            <div className="calc-group-label">{copy.groupTariff}</div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.selfUseRatio}
                unit="%"
                value={selfUseRatio}
                onChange={(v) => setField('selfUseRatio', v)}
                step={5}
                min={0}
                max={100}
              />
              <NumberField
                label={copy.omPerKwpYear}
                unit={u.yuanKwp}
                help={copy.omHelp}
                value={omPerKwpYear}
                onChange={(v) => setField('omPerKwpYear', v)}
                step={5}
                min={0}
              />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.selfUseTariff}
                unit={u.yuanKwh}
                value={selfUseTariff}
                onChange={(v) => setField('selfUseTariff', v)}
                step={0.01}
                min={0}
              />
              <NumberField
                label={copy.exportTariff}
                unit={u.yuanKwh}
                value={exportTariff}
                onChange={(v) => setField('exportTariff', v)}
                step={0.01}
                min={0}
              />
            </div>
            <div className="calc-group-label">{copy.groupCost}</div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.firstYearDeg}
                unit="%"
                value={firstYearDeg}
                onChange={(v) => setField('firstYearDeg', v)}
                step={0.1}
                min={0}
                max={10}
              />
              <NumberField
                label={copy.annualDeg}
                unit="%"
                value={annualDeg}
                onChange={(v) => setField('annualDeg', v)}
                step={0.05}
                min={0}
                max={2}
              />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.lifetimeYears}
                unit={u.year}
                value={lifetimeYears}
                onChange={(v) => setField('lifetimeYears', Math.round(v))}
                step={1}
                min={5}
                max={40}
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
              <ResultRow label={copy.capex} value="—" />
              <ResultMessage tone="bad">{copy.unitCostHelp}</ResultMessage>
            </>
          ) : (
            <>
              <ResultRow label={copy.capex} value={Math.round(result.capex).toLocaleString()} unit={u.yuan} />
              <ResultRow label={copy.year1Revenue} value={Math.round(result.year1Revenue).toLocaleString()} unit={u.yuan} />
              <ResultRow label={copy.omCost} value={Math.round(result.om).toLocaleString()} unit={u.yuanYear} />
              <ResultRow
                label={copy.payback}
                value={result.payback !== null ? result.payback.toFixed(1) : copy.noPayback}
                unit={result.payback !== null ? u.year : undefined}
                tone={result.payback !== null ? 'good' : 'bad'}
              />
              <ResultRow
                label={copy.paybackDyn}
                value={result.paybackDyn !== null ? result.paybackDyn.toFixed(1) : copy.noPayback}
                unit={result.paybackDyn !== null ? (locale === 'zh' ? '年' : 'yr') : undefined}
              />
              <ResultRow label={copy.npv} value={Math.round(result.npv).toLocaleString()} unit={u.yuan} tone={result.npv >= 0 ? 'good' : 'bad'} />
              <ResultRow
                label={copy.irr}
                value={result.irr !== null ? (result.irr * 100).toFixed(2) : '—'}
                unit="%"
                tone={result.level === 'good' ? 'good' : result.level === 'normal' ? 'warn' : 'bad'}
              />
              <ResultRow label={copy.lcoe} value={result.lcoe.toFixed(3)} unit={u.yuanKwh} />
              <ResultRow
                label={copy.totalNet}
                value={Math.round(result.totalNet).toLocaleString()}
                unit={u.yuan}
                tone={result.totalNet >= 0 ? 'good' : 'bad'}
              />
              <table className="calc-subtable">
                <thead>
                  <tr>
                    <th>{copy.tableYear}</th>
                    <th>{copy.tableEnergy}</th>
                    <th>{copy.tableCash}</th>
                    <th>{copy.tableCum}</th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row) => (
                    <tr key={row.year}>
                      <td>{row.year}</td>
                      <td>{Math.round(row.energy).toLocaleString()}</td>
                      <td>{Math.round(row.cash).toLocaleString()}</td>
                      <td>{Math.round(row.cum).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {result.level === 'bad' ? (
                <ResultMessage tone="bad">
                  {copy.badMsg(result.irr !== null ? (result.irr * 100).toFixed(1) : '—', String(discountRate))}
                </ResultMessage>
              ) : (
                <ResultMessage tone="good">
                  {copy.okMsg(
                    result.irr !== null ? (result.irr * 100).toFixed(1) : '—',
                    result.payback !== null ? result.payback.toFixed(1) : copy.noPayback,
                  )}
                </ResultMessage>
              )}
            </>
          )
        }
      />
    </CalcPage>
  );
}

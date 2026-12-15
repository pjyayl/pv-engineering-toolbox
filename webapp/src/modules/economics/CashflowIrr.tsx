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
  omInflation: 0,
  tariffEscalation: 0,
  debtRatio: 0,
  loanRate: 0,
  loanTenorYears: 0,
  incomeTaxRate: 0,
  inverterReplaceYear: 0,
  inverterReplaceCostPerW: 0,
  greenCertPrice: 0,
  greenCertRatio: 0,
  carbonPrice: 0,
  emissionFactor: 0.58,
};

const COPY = {
  zh: {
    title: '项目现金流 / IRR / LCOE',
    description:
      '按装机容量、单位造价、发电量、消纳比例与电价生成全生命周期现金流表，计算静态与动态回收期、25 年净现值 NPV、内部收益率 IRR 与平准化度电成本 LCOE。用于客户投资回报测算与投标经济性对比。',
    note: '基础口径为无融资/无税简化；展开「财务完整化」可叠加运维通胀、电价升级、等额本息融资、所得税、逆变器更换与绿证碳收益并表（默认中性不改变结果）。自发自用比例与电价仍为全年平均，逐时耦合请用「逐时发电量模拟」。',
    groupBase: '项目条件',
    groupTariff: '电价与消纳',
    groupCost: '成本与寿命',
    groupFinance: '财务完整化（默认中性，可选）',
    omInflation: '运维费年通胀',
    tariffEscalation: '电价年升级率',
    debtRatio: '债务融资占比',
    loanRate: '贷款年利率',
    loanTenorYears: '贷款期限',
    incomeTaxRate: '所得税率',
    inverterReplaceYear: '逆变器更换年份（0=不计）',
    inverterReplaceCostPerW: '更换单位成本',
    greenCertPrice: '绿证单价',
    greenCertRatioF: '绿证可核发比例',
    carbonPriceF: '碳价',
    emissionFactorF: '排放因子',
    sensitivityTitle: '敏感性：IRR（行=造价系数，列=电价系数）',
    debtService: '年还本付息（等额本息）',
    replaceCostLabel: '逆变器更换总成本',
    capacityKwp: '装机容量',
    pullCapacity: '从「场地布置容量估算」获取装机',
    unitCostPerW: '单位造价',
    unitCostHelp: '含组件、逆变器、支架、电气与施工，元/W',
    yieldPerKwp: '额定首年单位发电量（未衰减）',
    yieldPerKwpHelp: 'kWh/kWp（STC 未衰减口径）；由「系统 PR 分项 / 年发电量估算」取数时，须使用其额定值（已含首年衰减的第 1 年产出需还原），否则会重复扣首年衰减',
    pullNominalYield: '从「系统 PR 分项」获取额定产出（未扣首年衰减）',
    selfUseRatio: '自发自用比例',
    selfUseTariff: '自用电价',
    exportTariff: '上网电价',
    omPerKwpYear: '年运维成本',
    omHelp: '按装机计，元/kWp·年',
    firstYearDeg: '首年衰减',
    annualDeg: '年衰减率',
    lifetimeYears: '运营期',
    discountRate: '折现率',
    capex: '项目总投资（CAPEX）',
    equityCapex: '自有资金出资额',
    year1Revenue: '首年售电收入',
    omCost: '年运维成本',
    payback: '静态回收期',
    paybackDyn: '动态回收期',
    npv: (y: number) => `净现值 NPV（${y} 年）`,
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
    note: 'Base case excludes financing/taxes; expand "Full financials" to layer O&M inflation, tariff escalation, annuity debt service, income tax, inverter replacement and green-cert/carbon revenue (neutral by default). Self-consumption/tariffs remain annual averages — use Hourly Simulation for hourly coupling.',
    groupBase: 'Project',
    groupTariff: 'Tariff & consumption',
    groupCost: 'Cost & life',
    groupFinance: 'Full financials (neutral by default)',
    omInflation: 'O&M inflation',
    tariffEscalation: 'Tariff escalation',
    debtRatio: 'Debt financing share',
    loanRate: 'Loan rate',
    loanTenorYears: 'Loan tenor',
    incomeTaxRate: 'Income tax rate',
    inverterReplaceYear: 'Inverter replacement year (0 = none)',
    inverterReplaceCostPerW: 'Replacement unit cost',
    greenCertPrice: 'Certificate price',
    greenCertRatioF: 'Certifiable share',
    carbonPriceF: 'Carbon price',
    emissionFactorF: 'Emission factor',
    sensitivityTitle: 'Sensitivity: IRR (rows = capex ×, cols = tariff ×)',
    debtService: 'Annual debt service (annuity)',
    replaceCostLabel: 'Total inverter replacement cost',
    capacityKwp: 'DC capacity',
    pullCapacity: 'Pull capacity from Site Layout Capacity',
    unitCostPerW: 'Unit capex',
    unitCostHelp: 'Modules, inverter, mounting, electrical, installation — CNY/W',
    yieldPerKwp: 'Nominal first-year yield (pre-degradation)',
    yieldPerKwpHelp: 'kWh/kWp at STC (before degradation); if you pull from PR breakdown / annual generation, use the nominal value (undo any first-year degradation already applied), otherwise degradation is deducted twice',
    pullNominalYield: 'Pull nominal rating from "PR Loss Breakdown" (before year-1 degradation)',
    selfUseRatio: 'Self-consumption ratio',
    selfUseTariff: 'Self-use tariff',
    exportTariff: 'Export tariff',
    omPerKwpYear: 'Annual O&M',
    omHelp: 'Per kWp per year, CNY',
    firstYearDeg: 'First-year degradation',
    annualDeg: 'Annual degradation',
    lifetimeYears: 'Operating life',
    discountRate: 'Discount rate',
    capex: 'Total CAPEX',
    equityCapex: 'Equity investment',
    year1Revenue: 'Year-1 revenue',
    omCost: 'Annual O&M cost',
    payback: 'Simple payback',
    paybackDyn: 'Discounted payback',
    npv: (y: number) => `NPV (${y} years)`,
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
  /** 财务完整化扩展项（全部可选，缺省中性 → 与旧口径数值一致） */
  omInflation?: number; // 运维费年通胀 %
  tariffEscalation?: number; // 电价年升级 %
  debtRatio?: number; // 债务融资占比 %
  loanRate?: number; // 贷款年利率 %
  loanTenorYears?: number; // 贷款期限年
  incomeTaxRate?: number; // 所得税率 %
  inverterReplaceYear?: number; // 逆变器更换年份（0=不计）
  inverterReplaceCostPerW?: number; // 更换单位成本 元/W
  greenCertPrice?: number; // 绿证单价 元/张（1000 kWh/张）
  greenCertRatio?: number; // 可核发比例 %
  carbonPrice?: number; // 碳价 元/tCO2
  emissionFactor?: number; // tCO2/MWh
  sensitivity?: boolean; // 是否计算敏感性（造价±20% × 电价±20% 的 IRR 矩阵）
}

/** 逐年现金流 / NPV / IRR / LCOE（纯函数）
 *  口径约定：yieldPerKwp 为"未衰减的额定首年单位发电量"（STC 口径），
 *  第 1 年实际发电量 = yieldPerKwp × (1 − 首年衰减)，后续逐年乘 (1 − 年衰减)。
 *  因此从「年发电量估算 / 系统 PR 分项」取数时，应使用其"额定（未衰减）"值，
 *  不含首年衰减的实际第 1 年产出——两处产出口径若已含首年衰减，须还原后再传入，
 *  否则会重复扣一次首年衰减（约 2% 系统性低估）。
 */
export function computeCashflow(p: CashflowParams) {
  const { capacityKwp, unitCostPerW, yieldPerKwp, selfUseRatio, selfUseTariff, exportTariff, omPerKwpYear, firstYearDeg, annualDeg, lifetimeYears, discountRate } = p;
  const omInflation = p.omInflation ?? 0;
  const tariffEscalation = p.tariffEscalation ?? 0;
  const debtRatio = p.debtRatio ?? 0;
  const loanRate = p.loanRate ?? 0;
  const loanTenorYears = p.loanTenorYears ?? 0;
  const incomeTaxRate = p.incomeTaxRate ?? 0;
  const inverterReplaceYear = p.inverterReplaceYear ?? 0;
  const inverterReplaceCostPerW = p.inverterReplaceCostPerW ?? 0;
  const greenCertPrice = p.greenCertPrice ?? 0;
  const greenCertRatio = p.greenCertRatio ?? 0;
  const carbonPrice = p.carbonPrice ?? 0;
  const emissionFactor = p.emissionFactor ?? 0;
  const wantSensitivity = p.sensitivity ?? false;
    // 全字段校验：电价可为负、年衰减 >100%、折现率 −100% 都会污染 NPV/LCOE，必须在入口拦截
    const valid =
      Number.isFinite(capacityKwp) &&
      capacityKwp > 0 &&
      Number.isFinite(unitCostPerW) &&
      unitCostPerW > 0 &&
      Number.isFinite(yieldPerKwp) &&
      yieldPerKwp > 0 &&
      Number.isFinite(selfUseRatio) &&
      selfUseRatio >= 0 &&
      selfUseRatio <= 100 &&
      Number.isFinite(selfUseTariff) &&
      selfUseTariff >= 0 &&
      Number.isFinite(exportTariff) &&
      exportTariff >= 0 &&
      Number.isFinite(omPerKwpYear) &&
      omPerKwpYear >= 0 &&
      Number.isFinite(firstYearDeg) &&
      firstYearDeg >= 0 &&
      firstYearDeg < 100 &&
      Number.isFinite(annualDeg) &&
      annualDeg >= 0 &&
      annualDeg < 100 &&
      Number.isFinite(lifetimeYears) &&
      lifetimeYears >= 5 &&
      lifetimeYears <= 40 &&
      Number.isFinite(discountRate) &&
      discountRate > -50 &&
      discountRate <= 100 &&
      Number.isFinite(omInflation) && omInflation >= -10 && omInflation <= 20 &&
      Number.isFinite(tariffEscalation) && tariffEscalation >= -10 && tariffEscalation <= 20 &&
      Number.isFinite(debtRatio) && debtRatio >= 0 && debtRatio <= 100 &&
      Number.isFinite(loanRate) && loanRate >= 0 && loanRate <= 30 &&
      Number.isFinite(loanTenorYears) && loanTenorYears >= 0 && loanTenorYears <= 40 &&
      Number.isFinite(incomeTaxRate) && incomeTaxRate >= 0 && incomeTaxRate <= 60 &&
      Number.isFinite(inverterReplaceYear) && inverterReplaceYear >= 0 && inverterReplaceYear <= 40 &&
      Number.isFinite(inverterReplaceCostPerW) && inverterReplaceCostPerW >= 0 &&
      Number.isFinite(greenCertPrice) && greenCertPrice >= 0 &&
      Number.isFinite(greenCertRatio) && greenCertRatio >= 0 && greenCertRatio <= 100 &&
      Number.isFinite(carbonPrice) && carbonPrice >= 0 &&
      Number.isFinite(emissionFactor) && emissionFactor >= 0;
    if (!valid) return { valid: false as const };

    const capex = capacityKwp * unitCostPerW * 1000; // 元
    const equityOut = capex * (1 - debtRatio / 100); // 资本金初期自有出资（融资部分通过还本付息体现）
    const om = capacityKwp * omPerKwpYear;
    const r = discountRate / 100;
    const ratio = Math.min(1, Math.max(0, selfUseRatio / 100));
    const blended = ratio * selfUseTariff + (1 - ratio) * exportTariff;

    const years: { year: number; energy: number; cash: number; cum: number; cumDisc: number }[] = [];
    let cum = 0;
    let cumDisc = 0;
    let energyPv = 0;
    let costPv = capex; // LCOE 按全投资（无杠杆平准度电成本）口径，避免与还本付息重复计算
    let payback: number | null = equityOut <= 0 ? 0 : null;
    let paybackDyn: number | null = equityOut <= 0 ? 0 : null;
    const flows: number[] = [-equityOut];

    // 融资等额本息年偿付（债务比例 × CAPEX，期限内；中性时为 0）
    const debtPrincipal = capex * (debtRatio / 100);
    const loanR = loanRate / 100;
    const annualDebtService =
      debtPrincipal > 0 && loanTenorYears > 0 && loanR > 0
        ? (debtPrincipal * loanR) / (1 - Math.pow(1 + loanR, -loanTenorYears))
        : debtPrincipal > 0 && loanTenorYears > 0
          ? debtPrincipal / loanTenorYears
          : 0;
    const replaceCost = inverterReplaceYear > 0 ? capacityKwp * inverterReplaceCostPerW * 1000 : 0;

    const buildFlows = (capexMult: number, tariffMult: number): number[] => {
      const equityMult = equityOut * capexMult;
      const fl: number[] = [-equityMult];
      for (let y = 1; y <= lifetimeYears; y += 1) {
        const degFactor = (1 - firstYearDeg / 100) * Math.pow(1 - annualDeg / 100, y - 1);
        const energy = capacityKwp * yieldPerKwp * degFactor;
        const tariffY = blended * tariffMult * Math.pow(1 + tariffEscalation / 100, y - 1);
        const omY = om * Math.pow(1 + omInflation / 100, y - 1);
        const greenRev = (energy / 1000) * (greenCertRatio / 100) * greenCertPrice;
        const carbonRev = (energy / 1000) * emissionFactor * carbonPrice;
        const debtY = y <= loanTenorYears ? annualDebtService * capexMult : 0;
        const replaceY = y === Math.round(inverterReplaceYear) ? replaceCost : 0;
        const preTax = energy * tariffY + greenRev + carbonRev - omY - debtY - replaceY;
        const taxY = incomeTaxRate > 0 ? Math.max(0, preTax) * (incomeTaxRate / 100) : 0;
        fl.push(preTax - taxY);
      }
      return fl;
    };

    for (let y = 1; y <= lifetimeYears; y += 1) {
      const degFactor = (1 - firstYearDeg / 100) * Math.pow(1 - annualDeg / 100, y - 1);
      const energy = capacityKwp * yieldPerKwp * degFactor;
      const tariffY = blended * Math.pow(1 + tariffEscalation / 100, y - 1);
      const omY = om * Math.pow(1 + omInflation / 100, y - 1);
      const greenRev = (energy / 1000) * (greenCertRatio / 100) * greenCertPrice;
      const carbonRev = (energy / 1000) * emissionFactor * carbonPrice;
      const debtY = y <= loanTenorYears ? annualDebtService : 0;
      const replaceY = y === Math.round(inverterReplaceYear) ? replaceCost : 0;
      const preTax = energy * tariffY + greenRev + carbonRev - omY - debtY - replaceY;
      const taxY = incomeTaxRate > 0 ? Math.max(0, preTax) * (incomeTaxRate / 100) : 0;
      const net = preTax - taxY;
      const df = Math.pow(1 + r, -y);
      cum += net;
      cumDisc += net * df;
      energyPv += energy * df;
      costPv += (omY + replaceY) * df;
      if (payback === null && cum >= equityOut && net > 0) payback = y - 1 + (equityOut - (cum - net)) / net;
      if (paybackDyn === null && cumDisc >= equityOut && net > 0) paybackDyn = y - 1 + (equityOut - (cumDisc - net * df)) / (net * df);
      years.push({ year: y, energy, cash: net, cum: cum - equityOut, cumDisc: cumDisc - equityOut });
      flows.push(net);
    }

    const sensitivity = wantSensitivity
      ? [0.8, 1.0, 1.2].map((cm) => [0.8, 1.0, 1.2].map((tm) => {
          const irrS = solveIrr(buildFlows(cm, tm));
          return irrS === null ? null : irrS * 100;
        }))
      : null;

    const npv = flows.reduce((acc, cf, i) => acc + cf / Math.pow(1 + r, i), 0);
    const irr = equityOut > 0 ? solveIrr(flows) : null;
    const lcoe = energyPv > 0 ? costPv / energyPv : 0;
    const totalNet = cum - equityOut;
    // 评价等级必须与折现率挂钩：IRR 高于折现率才算良好，否则与界面"IRR 高于基准折现率"的结论自相矛盾
    const level: 'good' | 'normal' | 'bad' =
      irr === null ? (npv > 0 && equityOut === 0 ? 'good' : 'bad') : irr >= r + 0.02 ? 'good' : irr >= r ? 'normal' : 'bad';

    return {
      valid: true as const,
      capex,
      equityOut,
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
      sensitivity,
      annualDebtService,
      replaceCost,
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
    omInflation,
    tariffEscalation,
    debtRatio,
    loanRate,
    loanTenorYears,
    incomeTaxRate,
    inverterReplaceYear,
    inverterReplaceCostPerW,
    greenCertPrice,
    greenCertRatio,
    carbonPrice,
    emissionFactor,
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
        omInflation,
        tariffEscalation,
        debtRatio,
        loanRate,
        loanTenorYears,
        incomeTaxRate,
        inverterReplaceYear,
        inverterReplaceCostPerW,
        greenCertPrice,
        greenCertRatio,
        carbonPrice,
        emissionFactor,
        sensitivity: true,
      }),
    [capacityKwp, unitCostPerW, yieldPerKwp, selfUseRatio, selfUseTariff, exportTariff, omPerKwpYear, firstYearDeg, annualDeg, lifetimeYears, discountRate, omInflation, tariffEscalation, debtRatio, loanRate, loanTenorYears, incomeTaxRate, inverterReplaceYear, inverterReplaceCostPerW, greenCertPrice, greenCertRatio, carbonPrice, emissionFactor],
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
            <PullValueButton
              label={copy.pullNominalYield}
              value={values.nominalYieldPerKwp}
              onPull={(v) => setField('yieldPerKwp', v)}
              formatValue={(v) => `${v.toFixed(0)} kWh/kWp`}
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
            <div className="calc-group-label">{copy.groupFinance}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.omInflation} unit="%" value={omInflation} onChange={(v) => setField('omInflation', v)} step={0.5} min={-10} max={20} />
              <NumberField label={copy.tariffEscalation} unit="%" value={tariffEscalation} onChange={(v) => setField('tariffEscalation', v)} step={0.5} min={-10} max={20} />
            </div>
            <div className="calc-row-3col">
              <NumberField label={copy.debtRatio} unit="%" value={debtRatio} onChange={(v) => setField('debtRatio', v)} step={5} min={0} max={100} />
              <NumberField label={copy.loanRate} unit="%" value={loanRate} onChange={(v) => setField('loanRate', v)} step={0.1} min={0} max={30} />
              <NumberField label={copy.loanTenorYears} unit={u.year} value={loanTenorYears} onChange={(v) => setField('loanTenorYears', Math.round(v))} step={1} min={0} max={40} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.incomeTaxRate} unit="%" value={incomeTaxRate} onChange={(v) => setField('incomeTaxRate', v)} step={1} min={0} max={60} />
              <NumberField label={copy.inverterReplaceYear} unit={u.year} value={inverterReplaceYear} onChange={(v) => setField('inverterReplaceYear', Math.round(v))} step={1} min={0} max={40} />
            </div>
            <NumberField label={copy.inverterReplaceCostPerW} unit={u.yuanW} value={inverterReplaceCostPerW} onChange={(v) => setField('inverterReplaceCostPerW', v)} step={0.1} min={0} />
            <div className="calc-row-3col">
              <NumberField label={copy.greenCertPrice} unit={locale === 'en' ? 'CNY/cert' : '元/张'} value={greenCertPrice} onChange={(v) => setField('greenCertPrice', v)} step={1} min={0} />
              <NumberField label={copy.greenCertRatioF} unit="%" value={greenCertRatio} onChange={(v) => setField('greenCertRatio', v)} step={5} min={0} max={100} />
              <NumberField label={copy.carbonPriceF} unit={locale === 'en' ? 'CNY/t' : '元/吨'} value={carbonPrice} onChange={(v) => setField('carbonPrice', v)} step={5} min={0} />
            </div>
            <NumberField label={copy.emissionFactorF} unit={locale === 'en' ? 't/MWh' : 't/MWh'} value={emissionFactor} onChange={(v) => setField('emissionFactor', v)} step={0.01} min={0} />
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
              {debtRatio > 0 ? (
                <ResultRow label={copy.equityCapex} value={Math.round(result.equityOut).toLocaleString()} unit={u.yuan} />
              ) : null}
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
              <ResultRow label={copy.npv(lifetimeYears)} value={Math.round(result.npv).toLocaleString()} unit={u.yuan} tone={result.npv >= 0 ? 'good' : 'bad'} />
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
              {result.annualDebtService > 0 ? (
                <ResultRow label={copy.debtService} value={Math.round(result.annualDebtService).toLocaleString()} unit={u.yuanYear} />
              ) : null}
              {result.replaceCost > 0 ? (
                <ResultRow label={copy.replaceCostLabel} value={Math.round(result.replaceCost).toLocaleString()} unit={u.yuan} />
              ) : null}
              {result.sensitivity ? (
                <>
                  <div className="calc-group-label">{copy.sensitivityTitle}</div>
                  <table className="calc-subtable">
                    <thead>
                      <tr>
                        <th>×0.8</th>
                        <th>×1.0</th>
                        <th>×1.2</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.sensitivity.map((row, ri) => (
                        <tr key={ri}>
                          {row.map((v, ci) => (
                            <td key={ci}>{v === null ? '—' : `${v.toFixed(1)}%`}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              ) : null}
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

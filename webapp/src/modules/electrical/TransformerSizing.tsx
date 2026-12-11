import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField, PullValueButton } from '../../components/fields';
import UtilizationBarGroup from '../../components/visuals/UtilizationBarGroup';
import { useLocale } from '../../i18n/LocaleContext';
import { useSharedValues } from '../../state/sharedValues';
import { useCalcState } from '../../hooks/useCalcState';

const STANDARD_KVA = [
  30, 50, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000,
];

type LossSeries = 'scb13' | 'scb14' | 'scb18' | 's20' | 'custom';

/** Representative no-load (P0, kW) and load loss (Pk, kW) by standard kVA rating */
const LOSS_TABLE: Record<number, { scb13: [number, number]; scb14: [number, number]; scb18: [number, number]; s20: [number, number] }> = {
  30: { scb13: [0.16, 0.62], scb14: [0.14, 0.56], scb18: [0.11, 0.49], s20: [0.09, 0.54] },
  50: { scb13: [0.22, 0.87], scb14: [0.19, 0.78], scb18: [0.16, 0.68], s20: [0.12, 0.75] },
  80: { scb13: [0.30, 1.25], scb14: [0.26, 1.12], scb18: [0.21, 0.98], s20: [0.16, 1.08] },
  100: { scb13: [0.34, 1.50], scb14: [0.29, 1.35], scb18: [0.24, 1.18], s20: [0.18, 1.30] },
  125: { scb13: [0.40, 1.78], scb14: [0.34, 1.60], scb18: [0.28, 1.40], s20: [0.21, 1.55] },
  160: { scb13: [0.48, 2.13], scb14: [0.41, 1.92], scb18: [0.33, 1.68], s20: [0.24, 1.85] },
  200: { scb13: [0.56, 2.50], scb14: [0.48, 2.25], scb18: [0.39, 1.98], s20: [0.28, 2.18] },
  250: { scb13: [0.65, 2.95], scb14: [0.56, 2.65], scb18: [0.45, 2.32], s20: [0.32, 2.55] },
  315: { scb13: [0.76, 3.45], scb14: [0.65, 3.10], scb18: [0.53, 2.72], s20: [0.36, 3.00] },
  400: { scb13: [0.89, 4.10], scb14: [0.76, 3.70], scb18: [0.62, 3.25], s20: [0.41, 3.60] },
  500: { scb13: [1.04, 4.90], scb14: [0.88, 4.40], scb18: [0.72, 3.85], s20: [0.45, 4.30] },
  630: { scb13: [1.20, 5.90], scb14: [1.02, 5.30], scb18: [0.83, 4.65], s20: [0.54, 5.15] },
  800: { scb13: [1.40, 7.00], scb14: [1.19, 6.30], scb18: [0.96, 5.50], s20: [0.66, 6.15] },
  1000: { scb13: [1.60, 8.15], scb14: [1.36, 7.35], scb18: [1.09, 6.35], s20: [0.78, 7.20] },
  1250: { scb13: [1.90, 9.70], scb14: [1.62, 8.70], scb18: [1.30, 7.55], s20: [0.92, 8.50] },
  1600: { scb13: [2.25, 11.7], scb14: [1.91, 10.5], scb18: [1.55, 9.10], s20: [1.12, 10.2] },
  2000: { scb13: [2.70, 13.8], scb14: [2.30, 12.4], scb18: [1.85, 10.8], s20: [1.34, 12.1] },
  2500: { scb13: [3.20, 16.5], scb14: [2.70, 14.8], scb18: [2.20, 12.8], s20: [1.55, 14.2] },
  3150: { scb13: [3.85, 19.8], scb14: [3.28, 17.8], scb18: [2.65, 15.5], s20: [1.88, 17.0] },
  4000: { scb13: [4.60, 23.8], scb14: [3.90, 21.4], scb18: [3.15, 18.6], s20: [2.25, 20.5] },
  5000: { scb13: [5.50, 28.5], scb14: [4.68, 25.6], scb18: [3.80, 22.2], s20: [2.70, 24.5] },
  6300: { scb13: [6.60, 34.2], scb14: [5.60, 30.8], scb18: [4.55, 26.8], s20: [3.25, 29.5] },
  8000: { scb13: [7.90, 41.5], scb14: [6.70, 37.3], scb18: [5.45, 32.5], s20: [3.90, 35.8] },
  10000: { scb13: [9.40, 49.5], scb14: [8.00, 44.5], scb18: [6.50, 38.8], s20: [4.65, 42.8] },
};

const DEFAULTS = {
  activePower: 500,
  cosPhi: 0.9,
  demandFactor: 1.0,
  inverterOverload: 1.1,
  margin: 1.0,
  enableCompensation: false,
  targetCosPhi: 0.95,
  voltageClass: '400',
  lossSeries: 'scb14' as LossSeries,
  customP0Kw: 0.88,
  customPkKw: 4.4,
  energizedHours: 8760,
  loadLossHours: 1200,
  electricityPrice: 0.65,
};

const COPY = {
  zh: {
    electricityPrice: '电价',
    electricityPriceHelp: '用于把年损耗电量折算成电费，一般取当地综合电价',
    annualLossCost: '年损耗电费',
    title: '变压器负荷与容量选型',
    description:
      '按逆变器/负荷侧有功功率、功率因数、逆变器连续过载倍数与预留裕量估算变压器容量，支持无功补偿容量 Qc 测算与补偿前后容量对比，并结合 SCB13/SCB14/SCB18/S20 能效等级估算运行效率及年损耗电量。',
    note: '内置 SCB13/SCB14/SCB18/S20 空载损耗 P0 与负载损耗 Pk 为参照 GB 20052 能效标准的典型估算值（正式设计请切换至“自定义”填入厂家试验报告参数）。光伏并网箱变选型须同步校核逆变器 1.1 倍连续过载能力及双分裂绕组配置。',
    activePower: '负荷侧有功功率（如逆变器额定功率合计）',
    pullPlantCapacity: '从场地估算带入装机容量',
    cosPhi: '补偿前功率因数 cosφ₁',
    cosPhiWarn: '光伏并网逆变器功率因数常见范围为 0.85～0.98，超出该范围请核实取值',
    demandFactor: '同时系数/需要系数',
    demandWarn: '光伏并网按满发校核时常取 1.0，常规配电负荷多在 0.7～1.0',
    inverterOverload: '逆变器连续过载系数',
    overloadWarn: '常见光伏逆变器高温/高海拔满发连续过载能力为 1.00～1.15（通常取 1.10）',
    margin: '扩容预留裕量系数',
    marginHelp: '覆盖远期扩容或额外裕度（无过载时可取 1.00～1.20）',
    marginWarn: '常规扩容裕量系数建议在 1.00～1.25 之间',
    compModeLabel: '无功功率补偿测算',
    compOff: '不启用无功补偿',
    compOn: '启用补偿至目标 cosφ',
    targetCosPhi: '补偿目标功率因数 cosφ_target',
    targetCosPhiWarn: '电网考核要求目标功率因数通常为 0.92～0.98',
    voltageClass: '校核侧电压等级（用于电流估算）',
    v400: '0.4 kV（400 V 低压侧）',
    v540: '0.54 kV（540 V 集中式逆变器交流侧）',
    v800: '0.8 kV（800 V 1500V组串逆变器交流侧）',
    v10k: '10 kV（中压并网侧）',
    v35k: '35 kV（高压并网侧）',
    lossSeries: '变压器能效系列（损耗估算）',
    seriesScb13: 'SCB13 干式（二级/三级旧标参考）',
    seriesScb14: 'SCB14 干式（二级能效主流）',
    seriesScb18: 'SCB18 干式（一级能效低损耗）',
    seriesS20: 'S20 油浸式（光伏箱变二级能效）',
    seriesCustom: '自定义厂家参数 (P0 / Pk)',
    customP0: '空载损耗 P0',
    customPk: '额定负载损耗 Pk',
    energizedHours: '年带电运行小时数（算空载损耗）',
    energizedWarn: '全年并网不断电通常为 8760 h/年（夜间分闸可按 ~4380 h/年）',
    loadLossHours: '年等效满载损耗小时数 τ',
    loadLossWarn: '光伏电站年等效损耗小时数多在 600～2500 h/年之间',
    hoursUnit: 'h/年',
    kwhUnit: 'kWh/年',
    designP: '设计有功功率',
    apparentPowerPre: '补偿前视在功率 S_pre',
    qcRequired: '需配置无功补偿容量 Qc',
    apparentPower: '校核视在功率（不含过载与裕量）',
    overloadS: '含逆变器过载视在需求',
    designS: '总设计容量需求（含过载与裕量）',
    recommended: '推荐标准变压器容量',
    actualLoadingRate: '额定运行负载率 β（不含过载与裕量）',
    overloadLoadingRate: '过载工况负载率（含逆变器过载）',
    designLoadingRate: '总设计负载率（含过载与裕量）',
    spareCapacity: '剩余可用视在裕量',
    lvRatedCurrent: '推荐容量对应额定电流 In',
    lvLoadCurrent: '实际负荷计算电流 I',
    lossParams: '选用损耗参数 (P0 / Pk)',
    instEfficiency: '实际负荷工况效率 η',
    annualNoLoadLoss: '年空载损耗电量',
    annualLoadLoss: '年负载损耗电量 (Pk·β²·τ)',
    annualTotalLoss: '变压器年总损耗电量',
    kpiRecommended: '推荐标准容量',
    kpiActualLoad: '实际负载率',
    kpiAnnualLoss: '年总损耗电量',
    chartTitle: '变压器容量负载率对比',
    chartActualLabel: '额定运行负载率',
    chartOverloadLabel: '过载工况负载率',
    chartDesignLabel: '总设计负载率（含过载与裕量）',
    invalidMsg: '请检查输入：有功功率、P0/Pk、小时数须 ≥ 0，功率因数须在 (0, 1] 之间，同时系数须在 (0, 1.2] 之间，年小时数不得超过 8760，过载与裕量系数须 ≥ 1。',
    compNoEffectMsg: '补偿目标功率因数不高于现有 cosφ₁，本次按不补偿处理，并无补偿收益——请把目标值设得高于现有值。',
    exceedsMsg: '设计容量已超过 10000 kVA 单台常见标准系列，建议拆分为多台光伏箱变并联运行。',
    warnMsg: '过载或含裕量设计负载率偏高（> 90%），建议核实逆变器过载工况或考虑上浮一级标准容量。',
    lightLoadMsg: '实际运行负载率低于 30%，变压器空载损耗占比偏高，经济运行区间通常建议在 40%～85%。',
  },
  en: {
    electricityPrice: 'Electricity price',
    electricityPriceHelp: 'Converts annual loss energy into cost, use the local blended tariff',
    annualLossCost: 'Annual loss cost',
    title: 'Transformer Load & Sizing',
    description:
      'Estimates required transformer capacity from active power, power factor, inverter continuous overload and expansion margin (30–10000 kVA), with optional reactive power compensation Qc sizing and SCB13/SCB14/SCB18/S20 annual energy loss estimation.',
    note: 'Built-in SCB13/SCB14/SCB18/S20 no-load (P0) and load (Pk) losses are representative GB 20052 values (choose Custom to enter exact test-report values). Verify inverter 1.1× continuous overload and split-winding layout.',
    activePower: 'Load-side active power (e.g. total inverter rated power)',
    pullPlantCapacity: 'Pull plant capacity from Layout',
    cosPhi: 'Pre-comp power factor cosφ₁',
    cosPhiWarn: 'Grid-tied PV inverter power factor is typically 0.85–0.98 — verify this value if outside that range',
    demandFactor: 'Coincidence/demand factor',
    demandWarn: 'Typically 1.0 for PV full-output check, or 0.7–1.0 for general loads',
    inverterOverload: 'Inverter continuous overload factor',
    overloadWarn: 'PV inverter continuous overload capability is typically 1.00–1.15 (commonly 1.10)',
    margin: 'Expansion margin factor',
    marginHelp: 'Additional expansion margin (typically 1.00–1.20)',
    marginWarn: 'Recommended expansion margin factor is typically 1.00–1.25',
    compModeLabel: 'Reactive power compensation',
    compOff: 'No compensation',
    compOn: 'Compensate to target cosφ',
    targetCosPhi: 'Target power factor cosφ_target',
    targetCosPhiWarn: 'Utility grid target power factor is typically 0.92–0.98',
    voltageClass: 'Reference voltage level (for current)',
    v400: '0.4 kV (400 V LV side)',
    v540: '0.54 kV (540 V central inverter AC)',
    v800: '0.8 kV (800 V 1500V-string inverter AC)',
    v10k: '10 kV (MV grid side)',
    v35k: '35 kV (HV grid side)',
    lossSeries: 'Transformer efficiency series (for loss)',
    seriesScb13: 'SCB13 Dry-Type (Standard)',
    seriesScb14: 'SCB14 Dry-Type (Tier 2 High-Eff)',
    seriesScb18: 'SCB18 Dry-Type (Tier 1 Ultra-Low Loss)',
    seriesS20: 'S20 Oil-Immersed (PV Step-Up Tier 2)',
    seriesCustom: 'Custom datasheet (P0 / Pk)',
    customP0: 'No-load loss P0',
    customPk: 'Rated load loss Pk',
    energizedHours: 'Annual energized hours (no-load)',
    energizedWarn: 'Continuously energized grid-tied transformers run ~8760 h/yr (~4380 h/yr if disconnected at night)',
    loadLossHours: 'Annual equivalent load-loss hours τ',
    loadLossWarn: 'Typical PV equivalent load-loss hours range from 600 to 2500 h/yr',
    hoursUnit: 'h/yr',
    kwhUnit: 'kWh/yr',
    designP: 'Design active power',
    apparentPowerPre: 'Pre-comp apparent power S_pre',
    qcRequired: 'Required reactive compensation Qc',
    apparentPower: 'Base apparent power (excl. overload & margin)',
    overloadS: 'With inverter overload apparent demand',
    designS: 'Total design demand (incl. overload & margin)',
    recommended: 'Recommended standard transformer capacity',
    actualLoadingRate: 'Nominal operating load rate β',
    overloadLoadingRate: 'Overload load rate (incl. inverter overload)',
    designLoadingRate: 'Design load rate (incl. overload & margin)',
    spareCapacity: 'Spare apparent capacity',
    lvRatedCurrent: 'Transformer rated current In',
    lvLoadCurrent: 'Actual load current I',
    lossParams: 'Applied loss params (P0 / Pk)',
    instEfficiency: 'Efficiency at actual load η',
    annualNoLoadLoss: 'Annual no-load energy loss',
    annualLoadLoss: 'Annual load energy loss (Pk·β²·τ)',
    annualTotalLoss: 'Total annual transformer loss',
    kpiRecommended: 'Std. Capacity',
    kpiActualLoad: 'Actual Load',
    kpiAnnualLoss: 'Annual Loss',
    chartTitle: 'Transformer Capacity Utilization',
    chartActualLabel: 'Nominal Load Rate',
    chartOverloadLabel: 'Inverter Overload Load Rate',
    chartDesignLabel: 'Total Design Load Rate',
    invalidMsg: 'Invalid inputs: active power, P0/Pk & hours ≥ 0, cosφ in (0, 1], demand factor in (0, 1.2], annual hours ≤ 8760, and overload/margin ≥ 1.',
    compNoEffectMsg: 'The target power factor is not above the current cosφ₁, so no compensation is applied this time — set the target higher than the current value.',
    exceedsMsg: 'Design demand exceeds the 10,000 kVA standard series — split into multiple parallel PV step-up transformers.',
    warnMsg: 'Overload or design load rate exceeds 90% — verify inverter peak overload or step up one standard kVA rating.',
    lightLoadMsg: 'Actual operating load rate is below 30% (higher no-load loss share); optimal efficiency is typically 40%–85%.',
  },
};

export default function TransformerSizing() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values } = useSharedValues();
  const { state, setField, reset } = useCalcState('transformer-sizing', DEFAULTS);
  const {
    activePower,
    cosPhi,
    demandFactor,
    inverterOverload,
    margin,
    enableCompensation,
    targetCosPhi,
    voltageClass,
    lossSeries,
    customP0Kw,
    customPkKw,
    energizedHours,
    loadLossHours,
    electricityPrice,
  } = state;

  const result = useMemo(() => {
    const vVolt = parseFloat(voltageClass);
    // lossSeries 枚举保护：导入文件可能写入任意字符串，非法值会让解构 undefined 抛错使模块崩溃
    const seriesOk = lossSeries === 'custom' || lossSeries === 'scb13' || lossSeries === 'scb14' || lossSeries === 'scb18' || lossSeries === 's20';
    const customValid =
      lossSeries !== 'custom' || (Number.isFinite(customP0Kw) && Number.isFinite(customPkKw) && customP0Kw >= 0 && customPkKw >= 0);

    const valid =
      seriesOk &&
      customValid &&
      Number.isFinite(activePower) &&
      Number.isFinite(cosPhi) &&
      Number.isFinite(demandFactor) &&
      Number.isFinite(inverterOverload) &&
      Number.isFinite(margin) &&
      Number.isFinite(vVolt) &&
      Number.isFinite(energizedHours) &&
      Number.isFinite(loadLossHours) &&
      Number.isFinite(electricityPrice) &&
      (!enableCompensation || (Number.isFinite(targetCosPhi) && targetCosPhi > 0 && targetCosPhi <= 1)) &&
      activePower >= 0 &&
      cosPhi > 0 &&
      cosPhi <= 1 &&
      demandFactor > 0 &&
      demandFactor <= 1.2 &&
      inverterOverload >= 1 &&
      margin >= 1 &&
      vVolt > 0 &&
      energizedHours >= 0 &&
      energizedHours <= 8760 &&
      loadLossHours >= 0 &&
      loadLossHours <= 8760 &&
      electricityPrice >= 0;

    if (!valid) {
      return { valid: false as const };
    }

    const designP = activePower * demandFactor;
    const apparentPowerPre = designP / cosPhi;
    const effectiveCosPhi = enableCompensation && targetCosPhi > cosPhi ? targetCosPhi : cosPhi;
    const qPre = designP * Math.tan(Math.acos(cosPhi));
    const qPost = designP * Math.tan(Math.acos(effectiveCosPhi));
    const qcRequired = enableCompensation && targetCosPhi > cosPhi ? Math.max(0, qPre - qPost) : 0;
    const apparentPower = designP / effectiveCosPhi;

    const overloadS = apparentPower * inverterOverload;
    const designS = overloadS * margin;
    const maxStd = STANDARD_KVA[STANDARD_KVA.length - 1];
    const exceedsMax = designS > maxStd;
    const recommended = STANDARD_KVA.find((v) => v >= designS) ?? maxStd;
    const actualLoadingRate = (apparentPower / recommended) * 100;
    const overloadLoadingRate = (overloadS / recommended) * 100;
    const designLoadingRate = (designS / recommended) * 100;
    // 剩余可用视在裕量：按变压器实际需承载的过载工况容量扣除（而非仅扣工作容量），
    // 否则会把「过载能力」误算成可用余量。
    const spareCapacity = recommended - overloadS;
    const ratedCurrent = (recommended * 1000) / (Math.sqrt(3) * vVolt);
    const loadCurrent = (apparentPower * 1000) / (Math.sqrt(3) * vVolt);

    const tableEntry = LOSS_TABLE[recommended] ?? LOSS_TABLE[2500];
    const [p0Kw, pkKw] =
      lossSeries === 'custom'
        ? [customP0Kw, customPkKw]
        : lossSeries === 'scb13' || lossSeries === 'scb14' || lossSeries === 'scb18' || lossSeries === 's20'
          ? tableEntry[lossSeries]
          : tableEntry.scb14;
    const beta = actualLoadingRate / 100;
    const instLossKw = p0Kw + pkKw * beta * beta;
    const efficiencyPct = designP > 0 ? (designP / (designP + instLossKw)) * 100 : 0;
    const annualNoLoadLossKwh = p0Kw * energizedHours;
    const annualLoadLossKwh = pkKw * beta * beta * loadLossHours;
    const annualTotalLossKwh = annualNoLoadLossKwh + annualLoadLossKwh;

    const annualLossCostCny = annualTotalLossKwh * electricityPrice;
    return {
      valid: true as const,
      designP,
      apparentPowerPre,
      qcRequired,
      apparentPower,
      overloadS,
      designS,
      recommended,
      exceedsMax,
      actualLoadingRate,
      overloadLoadingRate,
      designLoadingRate,
      spareCapacity,
      ratedCurrent,
      loadCurrent,
      p0Kw,
      pkKw,
      efficiencyPct,
      annualNoLoadLossKwh,
      annualLoadLossKwh,
      annualTotalLossKwh,
      annualLossCostCny,
    };
  }, [
    activePower,
    cosPhi,
    demandFactor,
    inverterOverload,
    margin,
    enableCompensation,
    targetCosPhi,
    voltageClass,
    lossSeries,
    customP0Kw,
    customPkKw,
    energizedHours,
    loadLossHours,
    electricityPrice,
  ]);

  const actualTone: 'good' | 'warn' | 'bad' = !result.valid
    ? 'good'
    : result.actualLoadingRate > 100
      ? 'bad'
      : result.actualLoadingRate >= 30 && result.actualLoadingRate <= 85
        ? 'good'
        : 'warn';

  const designTone: 'good' | 'warn' | 'bad' = !result.valid
    ? 'good'
    : result.designLoadingRate <= 90
      ? 'good'
      : result.designLoadingRate <= 100
        ? 'warn'
        : 'bad';

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        { label: copy.kpiRecommended, value: String(result.recommended), unit: 'kVA', tone: result.exceedsMax ? 'bad' : 'good' },
        { label: copy.kpiActualLoad, value: result.actualLoadingRate.toFixed(1), unit: '%', tone: actualTone },
        { label: copy.kpiAnnualLoss, value: Math.round(result.annualTotalLossKwh).toLocaleString(), unit: copy.kwhUnit },
      ]
    : undefined;

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <NumberField
              label={copy.activePower}
              unit="kW"
              value={activePower}
              onChange={(v) => setField('activePower', v)}
              step={10}
              min={0}
            />
            <PullValueButton
              label={copy.pullPlantCapacity}
              value={values.plantCapacityKw}
              onPull={(v) => setField('activePower', v)}
              formatValue={(v) => `${v.toFixed(1)} kWp`}
            />
            <NumberField
              label={copy.cosPhi}
              value={cosPhi}
              onChange={(v) => setField('cosPhi', v)}
              step={0.01}
              min={0.1}
              max={1}
              rangeHint={{ min: 0.85, max: 0.98, message: copy.cosPhiWarn }}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.demandFactor}
                value={demandFactor}
                onChange={(v) => setField('demandFactor', v)}
                step={0.05}
                min={0.1}
                max={1.2}
                rangeHint={{ min: 0.7, max: 1.0, message: copy.demandWarn }}
              />
              <NumberField
                label={copy.inverterOverload}
                value={inverterOverload}
                onChange={(v) => setField('inverterOverload', v)}
                step={0.05}
                min={1}
                max={1.3}
                rangeHint={{ min: 1.0, max: 1.15, message: copy.overloadWarn }}
              />
            </div>
            <NumberField
              label={copy.margin}
              value={margin}
              onChange={(v) => setField('margin', v)}
              step={0.05}
              min={1}
              help={copy.marginHelp}
              rangeHint={{ min: 1.0, max: 1.25, message: copy.marginWarn }}
            />
            <div className="calc-group-label">{copy.compModeLabel}</div>
            <div className="segmented-control mb-sm">
              <button
                type="button"
                className={`segmented-btn${!enableCompensation ? ' active' : ''}`}
                onClick={() => setField('enableCompensation', false)}
              >
                {copy.compOff}
              </button>
              <button
                type="button"
                className={`segmented-btn${enableCompensation ? ' active' : ''}`}
                onClick={() => setField('enableCompensation', true)}
              >
                {copy.compOn}
              </button>
            </div>
            {enableCompensation ? (
              <NumberField
                label={copy.targetCosPhi}
                value={targetCosPhi}
                onChange={(v) => setField('targetCosPhi', v)}
                step={0.01}
                min={0.5}
                max={1}
                rangeHint={{ min: 0.92, max: 0.98, message: copy.targetCosPhiWarn }}
              />
            ) : null}
            <SelectField
              label={copy.voltageClass}
              value={voltageClass}
              onChange={(v) => setField('voltageClass', v)}
              options={[
                { value: '400', label: copy.v400 },
                { value: '540', label: copy.v540 },
                { value: '800', label: copy.v800 },
                { value: '10000', label: copy.v10k },
                { value: '35000', label: copy.v35k },
              ]}
            />
            <SelectField
              label={copy.lossSeries}
              value={lossSeries}
              onChange={(v) => setField('lossSeries', v as LossSeries)}
              options={[
                { value: 'scb14', label: copy.seriesScb14 },
                { value: 'scb18', label: copy.seriesScb18 },
                { value: 's20', label: copy.seriesS20 },
                { value: 'scb13', label: copy.seriesScb13 },
                { value: 'custom', label: copy.seriesCustom },
              ]}
            />
            {lossSeries === 'custom' ? (
              <div className="calc-row-2col">
                <NumberField
                  label={copy.customP0}
                  unit="kW"
                  value={customP0Kw}
                  onChange={(v) => setField('customP0Kw', v)}
                  step={0.05}
                  min={0}
                />
                <NumberField
                  label={copy.customPk}
                  unit="kW"
                  value={customPkKw}
                  onChange={(v) => setField('customPkKw', v)}
                  step={0.1}
                  min={0}
                />
              </div>
            ) : null}
            <div className="calc-row-2col">
              <NumberField
                label={copy.energizedHours}
                unit={copy.hoursUnit}
                value={energizedHours}
                onChange={(v) => setField('energizedHours', v)}
                step={100}
                min={0}
                rangeHint={{ min: 4000, max: 8760, message: copy.energizedWarn }}
              />
              <NumberField
                label={copy.loadLossHours}
                unit={copy.hoursUnit}
                value={loadLossHours}
                onChange={(v) => setField('loadLossHours', v)}
                step={50}
                min={0}
                rangeHint={{ min: 600, max: 2500, message: copy.loadLossWarn }}
              />
            <NumberField
              label={copy.electricityPrice}
              unit={locale === 'zh' ? '元/kWh' : 'CNY/kWh'}
              help={copy.electricityPriceHelp}
              value={electricityPrice}
              onChange={(v) => setField('electricityPrice', v)}
              step={0.01}
              min={0}
            />
            </div>
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.designP} value="—" unit="kW" />
              <ResultRow label={copy.apparentPower} value="—" unit="kVA" />
              <ResultRow label={copy.recommended} value="—" unit="kVA" />
              <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
            </>
          ) : (
            <>
              <div className="calc-diagram-wrap">
                <UtilizationBarGroup
                  title={copy.chartTitle}
                  items={[
                    {
                      label: copy.chartActualLabel,
                      ratioPct: result.actualLoadingRate,
                      detail: `${result.apparentPower.toFixed(0)} / ${result.recommended} kVA (${result.actualLoadingRate.toFixed(1)}%)`,
                      limitPct: 100,
                    },
                    {
                      label: copy.chartOverloadLabel,
                      ratioPct: result.overloadLoadingRate,
                      detail: `${result.overloadS.toFixed(0)} / ${result.recommended} kVA (${result.overloadLoadingRate.toFixed(1)}%)`,
                      limitPct: 100,
                    },
                    {
                      label: copy.chartDesignLabel,
                      ratioPct: result.designLoadingRate,
                      detail: `${result.designS.toFixed(0)} / ${result.recommended} kVA (${result.designLoadingRate.toFixed(1)}%)`,
                      limitPct: 100,
                    },
                  ]}
                />
              </div>
              <ResultRow label={copy.designP} value={result.designP.toFixed(1)} unit="kW" />
              {enableCompensation ? (
                <>
                  <ResultRow label={copy.apparentPowerPre} value={result.apparentPowerPre.toFixed(1)} unit="kVA" />
                  <ResultRow label={copy.qcRequired} value={result.qcRequired.toFixed(1)} unit="kvar" tone="good" />
                </>
              ) : null}
              <ResultRow label={copy.apparentPower} value={result.apparentPower.toFixed(1)} unit="kVA" />
              <ResultRow label={copy.overloadS} value={result.overloadS.toFixed(1)} unit="kVA" />
              <ResultRow label={copy.designS} value={result.designS.toFixed(1)} unit="kVA" />
              <ResultRow
                label={copy.recommended}
                value={String(result.recommended)}
                unit="kVA"
                tone={result.exceedsMax ? 'bad' : 'good'}
              />
              <ResultRow label={copy.actualLoadingRate} value={result.actualLoadingRate.toFixed(1)} unit="%" tone={actualTone} />
              <ResultRow
                label={copy.overloadLoadingRate}
                value={result.overloadLoadingRate.toFixed(1)}
                unit="%"
                tone={result.overloadLoadingRate <= 95 ? 'good' : result.overloadLoadingRate <= 100 ? 'warn' : 'bad'}
              />
              <ResultRow label={copy.designLoadingRate} value={result.designLoadingRate.toFixed(1)} unit="%" tone={designTone} />
              <ResultRow label={copy.spareCapacity} value={result.spareCapacity.toFixed(1)} unit="kVA" />
              <ResultRow label={copy.lvRatedCurrent} value={result.ratedCurrent.toFixed(1)} unit="A" />
              <ResultRow label={copy.lvLoadCurrent} value={result.loadCurrent.toFixed(1)} unit="A" />
              <ResultRow label={copy.lossParams} value={`${result.p0Kw.toFixed(2)} / ${result.pkKw.toFixed(2)}`} unit="kW" />
              <ResultRow label={copy.instEfficiency} value={result.efficiencyPct.toFixed(2)} unit="%" tone="good" />
              <ResultRow label={copy.annualNoLoadLoss} value={Math.round(result.annualNoLoadLossKwh).toLocaleString()} unit={copy.kwhUnit} />
              <ResultRow label={copy.annualLoadLoss} value={Math.round(result.annualLoadLossKwh).toLocaleString()} unit={copy.kwhUnit} />
              <ResultRow label={copy.annualTotalLoss} value={Math.round(result.annualTotalLossKwh).toLocaleString()} unit={copy.kwhUnit} />
              <ResultRow label={copy.annualLossCost} value={Math.round(result.annualLossCostCny).toLocaleString()} unit={locale === 'zh' ? '元/年' : 'CNY/yr'} tone="warn" />
              {enableCompensation && targetCosPhi <= cosPhi ? (
                <ResultMessage tone="warn">{copy.compNoEffectMsg}</ResultMessage>
              ) : null}
              {result.exceedsMax ? <ResultMessage tone="bad">{copy.exceedsMsg}</ResultMessage> : null}
              {!result.exceedsMax && result.designLoadingRate > 90 ? <ResultMessage tone="warn">{copy.warnMsg}</ResultMessage> : null}
              {activePower > 0 && result.actualLoadingRate < 30 ? <ResultMessage tone="warn">{copy.lightLoadMsg}</ResultMessage> : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}

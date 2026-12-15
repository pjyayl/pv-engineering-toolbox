import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField, PullValueButton } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';
import { useSharedValues } from '../../state/sharedValues';
import {
  synthesizeSolarHours,
  transposeHourly,
  iamAshrae,
  cellTemperatureFaiman,
  cellTemperatureNOCT,
} from '../array/solarEngine';

const LOAD_SHAPES = [
  { id: 'flat', zh: '恒定负荷（24h 平）', en: 'Flat load (24h)' },
  { id: 'daytime', zh: '白天负荷（6–21 时）', en: 'Daytime load (06–21h)' },
  { id: 'evening', zh: '晚峰负荷（17–23 时高）', en: 'Evening peak (17–23h)' },
] as const;

const DEFAULTS = {
  lat: 34,
  tilt: 30,
  azimuthDev: 0,
  annualGhi: 1400,
  annualDni: 1100,
  albedo: 0.2,
  dcKwp: 1000,
  acKw: 800,
  gammaPct: -0.34,
  tambAnnual: 14,
  tambAmp: 13,
  windSpeed: 2,
  noct: 45,
  cellModel: 'faiman' as string,
  bifacial: 'off' as string,
  bifacialShare: 0.1,
  inverterPeakEff: 98.5,
  inverterMinEff: 94,
  exportLimitKw: 0,
  soilingLoss: 2,
  availabilityLoss: 1,
  loadShape: 'daytime' as string,
  loadAnnualKwh: 1200000,
  loadPeakKw: 500,
};

const COPY = {
  zh: {
    title: '逐时发电量模拟（8760 年合成）',
    description:
      '用 12 个代表日的逐时太阳位置、年 DNI 直散分配与 HDKR 转置合成整年 8760 步进：POA → 组件温度与 γ 损耗 → 逆变器负载率效率曲线 → 交流削峰/出口限发 → 交流侧汇总，给出年发电量、PR、逐月分布与自发自用率。替代"PR 经验值 × 峰值小时"的粗估口径。',
    note: '年 GHI/DNI 为输入总量，逐时辐射与 POA 转置共用直射占比分配（使年 DNI 真实调控直散比），代表日权重 365.25/12 天。全年 8760h 用电负荷按 24 小时形状积分归一并受负荷峰值上限约束。气温按年均值 + 正弦季节幅值合成，支持 Faiman / NOCT 温度模型切换。',
    geoGroup: '地理与安装',
    radGroup: '辐射输入（年总量）',
    sysGroup: '系统与逆变器',
    loadGroup: '负荷耦合（工商业自发自用）',
    lat: '纬度（带符号，北正南负）',
    tilt: '倾角 β',
    azimuthDev: '方位偏差 γ',
    annualGhi: '年 GHI（水平面）',
    annualDni: '年 DNI（法向年积分，标定直射水平）',
    albedo: '反射率',
    pullTilt: '从「最佳安装倾角」获取',
    dcKwp: '直流装机',
    acKw: '逆变器交流额定',
    gammaPct: '功率温度系数 γ',
    cellModel: '电池温度模型',
    cellFaiman: 'Faiman 稳态热平衡（风速响应）',
    cellNoct: 'NOCT 标称线性（使用下方 NOCT）',
    noct: 'NOCT 标称温度',
    tambAnnual: '年均气温',
    tambAmp: '气温季节幅值',
    windSpeed: '平均风速',
    bifacial: '双面组件（背面增益）',
    bifacialOn: '是（背面按各向同性视因子计入）',
    bifacialOff: '否（单面）',
    bifacialShare: '背面有效收集比例',
    inverterPeakEff: '逆变器峰值效率',
    inverterMinEff: '逆变器低载效率（5% 负载点参考）',
    exportLimit: '电网出口限额（0=不限）',
    soilingLoss: '年均污损损耗',
    availabilityLoss: '可用率损耗',
    loadShape: '负荷形状',
    loadAnnual: '年用电量',
    loadPeak: '负荷峰值功率',
    energyYear: '年发电量（交流侧）',
    prSim: '模拟 PR（交流/POA 口径)',
    poaYear: '年 POA 总量（模拟）',
    clipLoss: '削峰损失',
    exportLoss: '限发损失',
    selfUseEnergy: '自发自用消纳电量',
    selfUseRate: '自发自用率（消纳/发电量）',
    exportEnergy: '余电上网电量',
    specificYield: '单位装机发电量',
    monthHeader: '月',
    monthEnergy: '月发电量 (MWh)',
    monthPoa: '月 POA (kWh/m²)',
    p50Note: 'P50/P90 不确定性：本模拟为确定性合成年（P50 口径）。P90 需在年 GHI 上按当地年际变异（典型 ±4%～±8%）另行折减，本工具不内建随机年。',
    okMsg: (e: string, pr: string) => `年发电量约 ${e} kWh，模拟 PR ${pr}%——倾角/容配比/限发的权衡已逐时计入。`,
    invalidMsg: '请输入有效值：纬度 −90°～90°、倾角 0°～90°、年 GHI/DNI ≥ 0、装机/额定 > 0、γ 为负、气温 −30～40°C、损耗 0～50%。',
    kpiEnergy: '年发电量',
    kpiPr: '模拟 PR',
    kpiSelf: '自发自用率',
  },
  en: {
    title: 'Hourly Yield Simulation (8760 Synthesis)',
    description:
      'Synthesizes a full year at hourly steps from 12 representative days — solar position, DNI-calibrated beam/diffuse split, HDKR transposition, cell temperature with γ loss, a load-dependent inverter efficiency curve, AC clipping/export limits — to annual energy, PR, monthly profile and self-consumption rate. Replaces the "PR × peak hours" rule of thumb.',
    note: 'Annual GHI/DNI share the POA engine beam/diffuse calibration so DNI genuinely shifts beam fraction; representative-day weight is 365.25/12. Load profile is normalized over full 24h × 365.25 days and capped by peak demand. Supports both Faiman and NOCT cell temperature models.',
    geoGroup: 'Location & mounting',
    radGroup: 'Irradiation inputs (annual totals)',
    sysGroup: 'System & inverter',
    loadGroup: 'Load coupling (C&I self-consumption)',
    lat: 'Latitude (signed, N positive)',
    tilt: 'Tilt β',
    azimuthDev: 'Azimuth deviation γ',
    annualGhi: 'Annual GHI (horizontal)',
    annualDni: 'Annual DNI (normal integral)',
    albedo: 'Albedo',
    pullTilt: 'Pull from "Optimal Tilt Angle"',
    dcKwp: 'DC capacity',
    acKw: 'Inverter AC rating',
    gammaPct: 'Power temp. coefficient γ',
    cellModel: 'Cell temperature model',
    cellFaiman: 'Faiman (wind-sensitive steady balance)',
    cellNoct: 'NOCT linear (uses NOCT below)',
    noct: 'NOCT rating',
    tambAnnual: 'Annual mean ambient temp.',
    tambAmp: 'Seasonal temp. amplitude',
    windSpeed: 'Mean wind speed',
    bifacial: 'Bifacial modules (rear gain)',
    bifacialOn: 'Yes (rear via isotropic view factor)',
    bifacialOff: 'No (monofacial)',
    bifacialShare: 'Rear effective collection share',
    inverterPeakEff: 'Inverter peak efficiency',
    inverterMinEff: 'Inverter low-load efficiency (at 5% load)',
    exportLimit: 'Grid export limit (0 = unlimited)',
    soilingLoss: 'Annual soiling loss',
    availabilityLoss: 'Availability loss',
    loadShape: 'Load profile shape',
    loadAnnual: 'Annual consumption',
    loadPeak: 'Load peak power',
    energyYear: 'Annual AC energy',
    prSim: 'Simulated PR (AC / POA basis)',
    poaYear: 'Annual POA (simulated)',
    clipLoss: 'Clipping loss',
    exportLoss: 'Export-limit loss',
    selfUseEnergy: 'Self-consumed energy',
    selfUseRate: 'Self-consumption rate',
    exportEnergy: 'Exported energy',
    specificYield: 'Yield per kWp',
    monthHeader: 'Month',
    monthEnergy: 'Monthly energy (MWh)',
    monthPoa: 'Monthly POA (kWh/m²)',
    p50Note: 'P50/P90: this is a deterministic P50 synthesis year. For P90, derate annual GHI by the local interannual variability (typically ±4–8%) — no stochastic years are built in.',
    okMsg: (e: string, pr: string) => `Annual energy ≈ ${e} kWh at a simulated PR of ${pr}% — tilt, ratio and curtailment trade-offs are integrated hourly.`,
    invalidMsg: 'Enter valid values: latitude −90°–90°, tilt 0°–90°, annual GHI/DNI ≥ 0, capacity/rating > 0, γ negative, ambient −30–40°C, losses 0–50%.',
    kpiEnergy: 'Annual Energy',
    kpiPr: 'Simulated PR',
    kpiSelf: 'Self-Consumption',
  },
};

export interface HourlySimParams {
  lat: number;
  tilt: number;
  azimuthDev: number;
  annualGhi: number;
  annualDni: number;
  albedo: number;
  dcKwp: number;
  acKw: number;
  gammaPct: number;
  tambAnnual: number;
  tambAmp: number;
  windSpeed: number;
  noct: number;
  cellModel?: string;
  bifacial: boolean;
  bifacialShare: number;
  inverterPeakEff: number;
  inverterMinEff: number;
  exportLimitKw: number;
  soilingLoss: number;
  availabilityLoss: number;
  loadShape: string;
  loadAnnualKwh: number;
  loadPeakKw: number;
}

function loadShapeFactor(shape: string, hourFloat: number): number {
  if (shape === 'flat') return 1;
  if (shape === 'evening') {
    if (hourFloat >= 17 && hourFloat < 23) return 1.6;
    if (hourFloat >= 8 && hourFloat < 17) return 0.9;
    return 0.45;
  }
  // daytime 默认
  if (hourFloat >= 6 && hourFloat < 21) return 1.25;
  return 0.4;
}

/**
 * 8760 年合成模拟（纯函数）：代表日逐时 → 加权年积分。
 * 步骤：晴空形状归一（同 POA 合成）→ Erbs 分解 → HDKR 转置（+背面）→
 * Faiman 温度（季节气温正弦）→ γ 与 IAM → 直流功率 → 逆变器负载率效率曲线 → 削峰/限发 → 交流电量；
 * 负荷耦合：逐时 min(Ppv_ac, Pload) 积分得自发自用率。
 */
export function computeHourlySimulation(p: HourlySimParams) {
  const {
    lat, tilt, azimuthDev, annualGhi, annualDni, albedo, dcKwp, acKw, gammaPct,
    tambAnnual, tambAmp, windSpeed, noct, bifacial, bifacialShare,
    inverterPeakEff, inverterMinEff, exportLimitKw, soilingLoss, availabilityLoss,
    loadShape, loadAnnualKwh, loadPeakKw,
  } = p;
  const cellModel = p.cellModel ?? 'faiman';

  const valid =
    Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
    Number.isFinite(tilt) && tilt >= 0 && tilt <= 90 &&
    Number.isFinite(azimuthDev) && azimuthDev >= -180 && azimuthDev <= 180 &&
    Number.isFinite(annualGhi) && annualGhi >= 0 &&
    Number.isFinite(annualDni) && annualDni >= 0 &&
    Number.isFinite(albedo) && albedo >= 0 && albedo <= 1 &&
    Number.isFinite(dcKwp) && dcKwp > 0 &&
    Number.isFinite(acKw) && acKw > 0 &&
    Number.isFinite(gammaPct) && gammaPct < 0 && gammaPct >= -1 &&
    Number.isFinite(tambAnnual) && tambAnnual >= -30 && tambAnnual <= 40 &&
    Number.isFinite(tambAmp) && tambAmp >= 0 && tambAmp <= 30 &&
    Number.isFinite(windSpeed) && windSpeed >= 0 &&
    Number.isFinite(noct) && noct >= 20 && noct <= 70 &&
    Number.isFinite(bifacialShare) && bifacialShare >= 0 && bifacialShare <= 1 &&
    Number.isFinite(inverterPeakEff) && inverterPeakEff > 50 && inverterPeakEff <= 100 &&
    Number.isFinite(inverterMinEff) && inverterMinEff > 0 && inverterMinEff <= 100 &&
    Number.isFinite(exportLimitKw) && exportLimitKw >= 0 &&
    Number.isFinite(soilingLoss) && soilingLoss >= 0 && soilingLoss < 50 &&
    Number.isFinite(availabilityLoss) && availabilityLoss >= 0 && availabilityLoss < 50 &&
    Number.isFinite(loadAnnualKwh) && loadAnnualKwh >= 0 &&
    Number.isFinite(loadPeakKw) && loadPeakKw >= 0;
  if (!valid) return null;

  const synthesized = synthesizeSolarHours(lat, annualGhi, annualDni);
  if (!synthesized) return null;
  const { hours: samples, dayWeight } = synthesized;

  // 全天 24 小时形状积分归一（而非仅白昼小时）：年用电量按 12 个代表日 × 24h × 权重摊分
  let shapeSum24hPerDay = 0;
  for (let h = 0; h < 24; h += 1) {
    shapeSum24hPerDay += loadShapeFactor(loadShape, h + 0.5);
  }
  const shapeSum8760 = shapeSum24hPerDay * 12 * dayWeight;
  const loadBaseKw = loadAnnualKwh > 0 && shapeSum8760 > 0 ? loadAnnualKwh / shapeSum8760 : 0;

  let poaYear = 0;
  let dcEnergy = 0;
  let acEnergy = 0;
  let clipLossKwh = 0;
  let exportLossKwh = 0;
  let selfUseKwh = 0;
  let exportKwh = 0;
  let ghiYear = 0;
  const monthlyAc = new Array<number>(12).fill(0);
  const monthlyPoa = new Array<number>(12).fill(0);

  // 逆变器效率曲线：η(x) = ηmin + (ηpeak−ηmin)·(1−((x−xopt)/(1−xopt))²) 的简化二次形，xopt≈0.5
  const etaAt = (x: number) => {
    if (x <= 0) return 0;
    const xc = Math.min(1, x);
    const xopt = 0.5;
    const base = inverterMinEff / 100 + ((inverterPeakEff - inverterMinEff) / 100) * (1 - Math.pow((xc - xopt) / Math.max(1e-9, 1 - xopt), 2));
    return Math.min(inverterPeakEff / 100, Math.max(inverterMinEff / 100, base));
  };

  for (const s of samples) {
    const tr = transposeHourly({
      ghi: s.ghi, dni: s.dni, dhi: s.dhi, latDeg: lat, declinationDeg: s.decl, hourFloat: s.hour,
      tiltDeg: tilt, azimuthDevDeg: azimuthDev, albedo,
    });
    const iam = iamAshrae(tr.cosTheta, 0.05);
    const poaEff = tr.poaFront * iam + (bifacial ? tr.poaRearIsotropic * bifacialShare * iam : 0);

    // 季节气温：年均 + 幅值正弦（北半球 7 月最热；南半球相位自动反转）
    const seasonal = tambAnnual + tambAmp * Math.sin((2 * Math.PI * (s.day - 105)) / 365) * (lat >= 0 ? 1 : -1);
    const tcell = cellModel === 'noct'
      ? cellTemperatureNOCT(poaEff, seasonal, noct)
      : cellTemperatureFaiman(poaEff, seasonal, windSpeed, 25, 6.84);

    const tempFactor = 1 + (gammaPct / 100) * (tcell - 25);
    const pDcKw = dcKwp * (poaEff / 1000) * tempFactor * (1 - soilingLoss / 100) * (1 - availabilityLoss / 100);
    const loadRatio = acKw > 0 ? Math.min(1, pDcKw / acKw) : 0;
    const eta = etaAt(loadRatio);
    const pAcRawKw = pDcKw * eta;
    let pAcKw = Math.min(pAcRawKw, acKw);
    const clipKw = Math.max(0, pAcRawKw - acKw);
    clipLossKwh += clipKw * dayWeight;

    let expLossKw = 0;
    if (exportLimitKw > 0 && pAcKw > exportLimitKw) {
      expLossKw = pAcKw - exportLimitKw;
      pAcKw = exportLimitKw;
    }
    exportLossKwh += expLossKw * dayWeight;

    const w = dayWeight;
    poaYear += poaEff * w / 1000;
    ghiYear += s.ghi * w / 1000;
    dcEnergy += pDcKw * w;
    acEnergy += pAcKw * w;
    monthlyAc[s.month] += (pAcKw * w) / 1000;
    monthlyPoa[s.month] += (poaEff * w) / 1000;

    const rawLoadKw = loadAnnualKwh > 0 ? loadShapeFactor(loadShape, s.hour) * loadBaseKw : 0;
    const pLoadKw = loadPeakKw > 0 ? Math.min(loadPeakKw, rawLoadKw) : rawLoadKw;
    const selfKw = Math.min(pAcKw, pLoadKw);
    selfUseKwh += selfKw * w;
    exportKwh += (pAcKw - selfKw) * w;
  }

  const prSim = poaYear > 0 ? acEnergy / (dcKwp * poaYear) * 100 : 0;
  const clipPct = dcEnergy > 0 ? (clipLossKwh / dcEnergy) * 100 : 0;
  const exportPct = dcEnergy > 0 ? (exportLossKwh / dcEnergy) * 100 : 0;

  return {
    poaYear,
    ghiYear,
    dcEnergy,
    acEnergy,
    clipLossKwh,
    exportLossKwh,
    clipPct,
    exportPct,
    prSim,
    selfUseKwh,
    selfUseRate: acEnergy > 0 ? (selfUseKwh / acEnergy) * 100 : 0,
    exportKwh,
    specificYield: dcKwp > 0 ? acEnergy / dcKwp : 0,
    monthlyAc,
    monthlyPoa,
    hoursUsed: samples.length,
  };
}

export default function HourlySimulation() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values } = useSharedValues();
  const { state, setField, reset } = useCalcState('hourly-simulation', DEFAULTS);
  const {
    lat, tilt, azimuthDev, annualGhi, annualDni, albedo, dcKwp, acKw, gammaPct,
    tambAnnual, tambAmp, windSpeed, noct, cellModel, bifacial, bifacialShare,
    inverterPeakEff, inverterMinEff, exportLimitKw, soilingLoss, availabilityLoss,
    loadShape, loadAnnualKwh, loadPeakKw,
  } = state;

  const bifacialBool = bifacial === 'on';

  const result = useMemo(
    () =>
      computeHourlySimulation({
        lat, tilt, azimuthDev, annualGhi, annualDni, albedo, dcKwp, acKw, gammaPct,
        tambAnnual, tambAmp, windSpeed, noct, cellModel, bifacial: bifacialBool, bifacialShare,
        inverterPeakEff, inverterMinEff, exportLimitKw, soilingLoss, availabilityLoss,
        loadShape, loadAnnualKwh, loadPeakKw,
      }),
    [lat, tilt, azimuthDev, annualGhi, annualDni, albedo, dcKwp, acKw, gammaPct, tambAnnual, tambAmp, windSpeed, noct, cellModel, bifacialBool, bifacialShare, inverterPeakEff, inverterMinEff, exportLimitKw, soilingLoss, availabilityLoss, loadShape, loadAnnualKwh, loadPeakKw],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiEnergy, value: Math.round(result.acEnergy).toLocaleString(), unit: 'kWh', tone: 'good' },
        { label: copy.kpiPr, value: result.prSim.toFixed(1), unit: '%', tone: result.prSim >= 75 && result.prSim <= 90 ? 'good' : 'warn' },
        { label: copy.kpiSelf, value: result.selfUseRate.toFixed(1), unit: '%', tone: result.selfUseRate >= 50 ? 'good' : 'warn' },
      ]
    : [{ label: copy.kpiEnergy, value: '—', unit: 'kWh', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.geoGroup}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.lat} unit="°" value={lat} onChange={(v) => setField('lat', v)} step={0.1} min={-90} max={90} />
              <NumberField label={copy.tilt} unit="°" value={tilt} onChange={(v) => setField('tilt', v)} step={1} min={0} max={90} />
            </div>
            <NumberField label={copy.azimuthDev} unit="°" value={azimuthDev} onChange={(v) => setField('azimuthDev', v)} step={5} min={-180} max={180} />
            <PullValueButton
              label={copy.pullTilt}
              value={values.tiltAngleDeg}
              onPull={(v) => setField('tilt', v)}
              formatValue={(v) => `${v.toFixed(1)}°`}
            />
            <div className="calc-group-label">{copy.radGroup}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.annualGhi} unit="kWh/m²" value={annualGhi} onChange={(v) => setField('annualGhi', v)} step={50} min={0} />
              <NumberField label={copy.annualDni} unit="kWh/m²" value={annualDni} onChange={(v) => setField('annualDni', v)} step={50} min={0} />
            </div>
            <NumberField label={copy.albedo} value={albedo} onChange={(v) => setField('albedo', v)} step={0.01} min={0} max={1} />
            <div className="calc-group-label">{copy.sysGroup}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.dcKwp} unit="kWp" value={dcKwp} onChange={(v) => setField('dcKwp', v)} step={10} min={1} />
              <NumberField label={copy.acKw} unit="kW" value={acKw} onChange={(v) => setField('acKw', v)} step={10} min={1} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.gammaPct} unit="%/°C" value={gammaPct} onChange={(v) => setField('gammaPct', v)} step={0.01} min={-1} max={0} />
              <NumberField label={copy.windSpeed} unit="m/s" value={windSpeed} onChange={(v) => setField('windSpeed', v)} step={0.5} min={0} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.tambAnnual} unit="°C" value={tambAnnual} onChange={(v) => setField('tambAnnual', v)} step={1} min={-30} max={40} />
              <NumberField label={copy.tambAmp} unit="°C" value={tambAmp} onChange={(v) => setField('tambAmp', v)} step={1} min={0} max={30} />
            </div>
            <SelectField
              label={copy.bifacial}
              value={bifacialBool ? 'on' : 'off'}
              onChange={(v) => setField('bifacial', v)}
              options={[
                { value: 'off', label: copy.bifacialOff },
                { value: 'on', label: copy.bifacialOn },
              ]}
            />
            {bifacialBool ? (
              <NumberField label={copy.bifacialShare} value={bifacialShare} onChange={(v) => setField('bifacialShare', v)} step={0.05} min={0} max={1} />
            ) : null}
            <div className="calc-row-2col">
              <NumberField label={copy.inverterPeakEff} unit="%" value={inverterPeakEff} onChange={(v) => setField('inverterPeakEff', v)} step={0.1} min={90} max={100} />
              <NumberField label={copy.inverterMinEff} unit="%" value={inverterMinEff} onChange={(v) => setField('inverterMinEff', v)} step={0.5} min={50} max={100} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.exportLimit} unit="kW" value={exportLimitKw} onChange={(v) => setField('exportLimitKw', v)} step={10} min={0} />
              <SelectField
                label={copy.cellModel}
                value={cellModel}
                onChange={(v) => setField('cellModel', v)}
                options={[
                  { value: 'faiman', label: copy.cellFaiman },
                  { value: 'noct', label: copy.cellNoct },
                ]}
              />
            </div>
            {cellModel === 'noct' ? (
              <NumberField label={copy.noct} unit="°C" value={noct} onChange={(v) => setField('noct', v)} step={1} min={20} max={70} />
            ) : null}
            <div className="calc-row-2col">
              <NumberField label={copy.soilingLoss} unit="%" value={soilingLoss} onChange={(v) => setField('soilingLoss', v)} step={0.5} min={0} max={30} />
              <NumberField label={copy.availabilityLoss} unit="%" value={availabilityLoss} onChange={(v) => setField('availabilityLoss', v)} step={0.5} min={0} max={30} />
            </div>
            <div className="calc-group-label">{copy.loadGroup}</div>
            <SelectField
              label={copy.loadShape}
              value={loadShape}
              onChange={(v) => setField('loadShape', v)}
              options={LOAD_SHAPES.map((s) => ({ value: s.id, label: locale === 'en' ? s.en : s.zh }))}
            />
            <div className="calc-row-2col">
              <NumberField label={copy.loadAnnual} unit="kWh" value={loadAnnualKwh} onChange={(v) => setField('loadAnnualKwh', v)} step={10000} min={0} />
              <NumberField label={copy.loadPeak} unit="kW" value={loadPeakKw} onChange={(v) => setField('loadPeakKw', v)} step={10} min={0} />
            </div>
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.poaYear} value={result.poaYear.toFixed(0)} unit="kWh/m²" />
              <ResultRow label={copy.energyYear} value={Math.round(result.acEnergy).toLocaleString()} unit="kWh" tone="good" />
              <ResultRow label={copy.specificYield} value={result.specificYield.toFixed(0)} unit="kWh/kWp" />
              <ResultRow label={copy.prSim} value={result.prSim.toFixed(1)} unit="%" tone={result.prSim >= 75 && result.prSim <= 90 ? 'good' : 'warn'} />
              <ResultRow label={copy.clipLoss} value={`${result.clipPct.toFixed(2)}% (${Math.round(result.clipLossKwh).toLocaleString()} kWh)`} tone={result.clipPct <= 2 ? 'good' : result.clipPct <= 5 ? 'warn' : 'bad'} />
              <ResultRow label={copy.exportLoss} value={`${result.exportPct.toFixed(2)}% (${Math.round(result.exportLossKwh).toLocaleString()} kWh)`} tone={result.exportPct <= 0.1 ? 'good' : 'warn'} />
              <ResultRow label={copy.selfUseEnergy} value={Math.round(result.selfUseKwh).toLocaleString()} unit="kWh" />
              <ResultRow label={copy.selfUseRate} value={result.selfUseRate.toFixed(1)} unit="%" tone={result.selfUseRate >= 50 ? 'good' : 'warn'} />
              <ResultRow label={copy.exportEnergy} value={Math.round(result.exportKwh).toLocaleString()} unit="kWh" />
              <div className="calc-group-label">{copy.monthEnergy}</div>
              <table className="calc-subtable">
                <thead>
                  <tr>
                    <th>{copy.monthHeader}</th>
                    <th>{copy.monthEnergy}</th>
                    <th>{copy.monthPoa}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.monthlyAc.map((mwh, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td>{mwh.toFixed(1)}</td>
                      <td>{result.monthlyPoa[i].toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <ResultMessage tone="good">{copy.okMsg(Math.round(result.acEnergy).toLocaleString(), result.prSim.toFixed(1))}</ResultMessage>
              <ResultMessage tone="warn">{copy.p50Note}</ResultMessage>
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}

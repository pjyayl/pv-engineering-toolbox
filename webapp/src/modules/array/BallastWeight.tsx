import { useMemo } from 'react';
import { CalcPage, CalcGrid, CalcKpiItem, ResultRow, ResultMessage } from '../../components/CalcPanel';
import { NumberField, SelectField, PullValueButton } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useSharedValues } from '../../state/sharedValues';
import { useCalcState } from '../../hooks/useCalcState';

const DENSITY_PRESETS = [
  { id: 'c25', value: 2400, zh: '素混凝土 2400', en: 'Plain Concrete 2400' },
  { id: 'rc', value: 2500, zh: '钢筋混凝土 2500', en: 'Reinforced Conc. 2500' },
  { id: 'gravel', value: 2000, zh: '碎石压载 2000', en: 'Gravel 2000' },
  { id: 'light', value: 1800, zh: '轻质混凝土 1800', en: 'Lightweight Conc. 1800' },
  { id: 'steel', value: 7850, zh: '钢配重块 7850', en: 'Steel 7850' },
] as const;

const FRICTION_PRESETS = [
  { id: 'concrete', value: 0.5, zh: '混凝土/沥青 0.50', en: 'Concrete/Bitumen 0.50' },
  { id: 'membrane', value: 0.35, zh: 'EPDM/TPO卷材 0.35', en: 'EPDM/TPO 0.35' },
  { id: 'steel', value: 0.25, zh: '彩钢/金属面 0.25', en: 'Metal Sheet 0.25' },
  { id: 'gravel', value: 0.6, zh: '砾石屋面 0.60', en: 'Gravel Roof 0.60' },
] as const;

const ROOF_LIMIT_PRESETS = [0.5, 1.0, 1.5, 2.0] as const;

const DEFAULTS = {
  windSpeed: 30,
  muS: 1.3,
  muZ: 1.0,
  betaZ: 1.0,
  structType: 'envelope' as 'envelope' | 'main',
  betaGz: 1.7,
  tiltDeg: 10,
  area: 2.6,
  selfWeight: 0.18,
  safetyFactor: 1.5,
  frictionMu: 0.5,
  roofAllowableLoad: 0.5,
  density: 2400,
  blockWeight: 25,
};

const COPY = {
  zh: {
    title: '配重压块重量估算（非穿透式支架）',
    description:
      '适用于平屋面或地面非穿透式（压重式）光伏支架，综合校核“抗风掀”与“水平抗滑移”双控所需的配重块重量、折算块数，并验算总荷载是否超过屋面允许承载力。',
    note: '抗滑移校核按组件倾角投影水平风推力 Fh = wk·A·sinβ，取“抗风掀所需配重”与“抗滑移所需配重”两者较大值作为控制配重；体型系数与摩擦系数应以风洞/拉拔实测或结构计算书为准。',
    windGroup: '风荷载、倾角与控制面积',
    stabilityGroup: '抗滑移与屋面承载力限值',
    ballastGroup: '配重材料与块重设置',
    densityPresets: '常见配重材料密度（kg/m³）',
    frictionPresets: '垫层/屋面静摩擦系数 μ 预设',
    roofLimitPresets: '屋面允许附加均布荷载预设（kN/m²）',
    windSpeed: '基本风速 v0（10m高, 50年一遇）',
    pullWind: '从「风荷载计算」反算等效风速 v0',
    muS: '风荷载体型系数 μs',
    muSHelp: '典型取值 1.2～2.0，随倾角、是否边列而变化',
    muZ: '风压高度变化系数 μz',
    betaZ: '风振系数 βz',
    tiltDeg: '阵列安装倾角 β（用于水平滑移分力）',
    pullTilt: '从「组件最佳安装倾角估算」获取',
    area: '控制面积（单压块覆盖面积）',
    selfWeight: '控制面积内组件+支架自重',
    safetyFactor: '抗风掀/抗滑移安全系数 k',
    frictionMu: '配重底座与屋面摩擦系数 μ',
    roofAllowableLoad: '屋面允许附加荷载限值 q_allow',
    density: '压块材料密度',
    blockWeight: '单块预制配重块标准重',
    blockWeightHelp: '用于向上取整计算实际需摆放的压块数量（如常见 25kg/块 水泥墩）',
    w0: '基本风压 w0',
    wk: '设计风压 wk',
    upliftForce: '控制面积风吸力 Fu',
    horizThrust: '控制面积水平风推力 Fh',
    selfForce: '控制面积自重 Gself',
    neededUplift: '按抗风掀所需配重力',
    neededSlip: '按抗滑移所需配重力',
    neededForce: '控制所需配重力（取大值）',
    govMode: '控制工况',
    modeUplift: '抗风掀控制',
    modeSlip: '抗滑移控制',
    modeNone: '自重满足',
    neededMassKg: '理论配重质量',
    neededVolumeM3: '理论配重体积',
    blockCount: '建议配重块数量（向上取整）',
    blockUnit: '块',
    actualMass: '取整后实际配重质量',
    actualUpliftSF: '取整后实际抗风掀安全系数',
    actualSlipSF: '取整后实际抗滑移安全系数',
    ballastPerM2: '折算单位面积配重荷载',
    totalRoofLoad: '支架+配重总屋面均布荷载',
    roofCheck: '屋面承载力校核 (q_total ≤ q_allow)',
    pass: '满足',
    fail: '超限',
    kpiMass: '所需配重质量',
    kpiBlocks: '建议配重块数',
    kpiRoofLoad: '总屋面均布荷载',
    message: '自重已满足抗风掀与抗滑移要求，理论上无需额外配重（仍建议设置最小限位压块）。',
    roofWarn: (q: number, lim: number) =>
      `支架与配重总荷载 ${q.toFixed(3)} kN/m² 超过屋面允许限值 ${lim.toFixed(2)} kN/m²，请核实屋面结构复核或改用固定连接/加大压块间距方案。`,
    invalidMsg: '请检查输入：风速、自重、倾角（0°–90°）不能为负，面积、系数、安全系数、摩擦系数、屋面限值、密度与单块重量须大于 0。',
  },
  en: {
    title: 'Ballast Weight Estimate (Non-penetrating Mount)',
    description:
      'For flat-roof or ground ballasted PV racking: evaluates both wind uplift and horizontal sliding stability to determine governing ballast weight, integer block count, and roof bearing capacity utilization.',
    note: 'Horizontal wind thrust uses Fh = wk·A·sinβ, taking max(uplift-required, sliding-required) as the governing ballast. Verify shape and friction coefficients against wind-tunnel tests or formal structural engineering.',
    windGroup: 'Wind, Tilt & Control Area',
    stabilityGroup: 'Sliding Stability & Roof Load Limit',
    ballastGroup: 'Ballast Material & Block Sizing',
    densityPresets: 'Material density presets (kg/m³)',
    frictionPresets: 'Roof interface friction coeff. μ presets',
    roofLimitPresets: 'Allowable roof load limit presets (kN/m²)',
    windSpeed: 'Basic wind speed v0 (10m height, 50-yr return)',
    pullWind: 'Back-solve v0 from "Wind Load" wk',
    muS: 'Wind load shape coefficient μs',
    muSHelp: 'Typically 1.2–2.0, depends on tilt and row position',
    muZ: 'Height variation coefficient μz',
    betaZ: 'Wind vibration coefficient βz',
    tiltDeg: 'Array tilt angle β (for horizontal drag)',
    pullTilt: 'Pull from "Optimal Tilt Angle Estimate"',
    area: 'Control area (area covered per ballast point)',
    selfWeight: 'Self-weight of module + structure within control area',
    safetyFactor: 'Wind-uplift / sliding safety factor k',
    frictionMu: 'Ballast-to-roof friction coefficient μ',
    roofAllowableLoad: 'Roof allowable added load q_allow',
    density: 'Ballast material density',
    blockWeight: 'Standard single precast block weight',
    blockWeightHelp: 'Used to round up to integer blocks per ballast point (e.g., 25 kg concrete paver)',
    w0: 'Basic wind pressure w0',
    wk: 'Design wind pressure wk',
    upliftForce: 'Wind uplift force Fu on control area',
    horizThrust: 'Horizontal wind thrust Fh',
    selfForce: 'Self-weight force Gself',
    neededUplift: 'Ballast force required (uplift)',
    neededSlip: 'Ballast force required (anti-slip)',
    neededForce: 'Governing ballast force per point',
    govMode: 'Governing limit state',
    modeUplift: 'Wind uplift',
    modeSlip: 'Horizontal sliding',
    modeNone: 'Self-weight sufficient',
    neededMassKg: 'Theoretical ballast mass',
    neededVolumeM3: 'Theoretical ballast volume',
    blockCount: 'Recommended integer blocks',
    blockUnit: 'blocks',
    actualMass: 'Actual installed ballast mass',
    actualUpliftSF: 'Actual uplift safety factor',
    actualSlipSF: 'Actual sliding safety factor',
    ballastPerM2: 'Equivalent ballast load per m²',
    totalRoofLoad: 'Total roof load (self-weight + ballast)',
    roofCheck: 'Roof bearing check (q_total ≤ q_allow)',
    pass: 'Pass',
    fail: 'Exceeded',
    kpiMass: 'Required Mass',
    kpiBlocks: 'Recommended Blocks',
    kpiRoofLoad: 'Total Roof Load',
    message:
      'Self-weight already satisfies both wind-uplift and sliding stability — theoretically no extra ballast is needed (minimum locating blocks are still recommended).',
    roofWarn: (q: number, lim: number) =>
      `Total racking + ballast load (${q.toFixed(3)} kN/m²) exceeds roof allowable limit (${lim.toFixed(2)} kN/m²) — verify structural capacity or use mechanical anchors.`,
    invalidMsg: 'Check inputs: wind speed, self-weight ≥ 0, tilt 0°–90°, and area, coefficients, k, μ, roof limit, density, and block weight > 0.',
  },
};

export interface BallastParams {
  windSpeed: number;
  muS: number;
  muZ: number;
  betaZ: number;
  structType: 'envelope' | 'main';
  betaGz: number;
  tiltDeg: number;
  area: number;
  selfWeight: number;
  safetyFactor: number;
  frictionMu: number;
  roofAllowableLoad: number;
  density: number;
  blockWeight: number;
}

/**
 * 配重压块重量估算（纯函数）。
 * 围护结构（默认）用阵风系数 βgz，主体结构用风振系数 βz —— structType 参与计算，
 * 因此 βgz 变化必须触发重算（依赖数组已包含 structType / betaGz）。
 */
export function computeBallast(p: BallastParams) {
  const {
    windSpeed,
    muS,
    muZ,
    betaZ,
    structType,
    betaGz,
    tiltDeg,
    area,
    selfWeight,
    safetyFactor,
    frictionMu,
    roofAllowableLoad,
    density,
    blockWeight,
  } = p;

  const betaEff = structType === 'envelope' ? betaGz : betaZ;

  const isValid =
    Number.isFinite(windSpeed) &&
    windSpeed >= 0 &&
    Number.isFinite(muS) &&
    muS >= 0 &&
    Number.isFinite(muZ) &&
    muZ > 0 &&
    Number.isFinite(betaZ) &&
    betaZ > 0 &&
    (structType === 'main' || (Number.isFinite(betaGz) && betaGz > 0)) &&
    Number.isFinite(tiltDeg) &&
    tiltDeg >= 0 &&
    tiltDeg <= 90 &&
    Number.isFinite(area) &&
    area > 0 &&
    Number.isFinite(selfWeight) &&
    selfWeight >= 0 &&
    Number.isFinite(safetyFactor) &&
    safetyFactor > 0 &&
    Number.isFinite(frictionMu) &&
    frictionMu > 0 &&
    Number.isFinite(roofAllowableLoad) &&
    roofAllowableLoad > 0 &&
    Number.isFinite(density) &&
    density > 0 &&
    Number.isFinite(blockWeight) &&
    blockWeight > 0;

  if (!isValid) return null;

  const w0 = (windSpeed * windSpeed) / 1600;
  const wk = betaEff * muZ * muS * w0;
  const upliftForce = wk * area;
  const horizThrust = wk * area * Math.sin((tiltDeg * Math.PI) / 180);
  const selfForce = selfWeight * area;

  // 抗风掀：G_ballast + G_self >= k * Fu
  const neededUplift = Math.max(0, upliftForce * safetyFactor - selfForce);
  // 抗滑移：μ * (G_ballast + G_self - Fu) >= k * Fh
  const neededSlip = horizThrust > 0 ? Math.max(0, upliftForce + (safetyFactor * horizThrust) / frictionMu - selfForce) : 0;
  const neededForce = Math.max(neededUplift, neededSlip);
  const govMode = neededForce === 0 ? 'none' : neededSlip > neededUplift ? 'slip' : 'uplift';

  const neededMassKg = (neededForce * 1000) / 9.8;
  const neededVolumeM3 = neededMassKg / density;
  const blockCount = neededMassKg > 0 ? Math.ceil(neededMassKg / blockWeight) : 0;
  const actualMassKg = blockCount * blockWeight;
  const actualBallastForce = (actualMassKg * 9.8) / 1000;
  const actualUpliftSF = upliftForce > 1e-9 ? (selfForce + actualBallastForce) / upliftForce : null;
  const netNormalForce = Math.max(0, selfForce + actualBallastForce - upliftForce);
  const actualSlipSF = horizThrust > 1e-9 ? (frictionMu * netNormalForce) / horizThrust : null;

  const ballastPerM2Kn = neededForce / area;
  const ballastPerM2Kg = neededMassKg / area;
  const totalRoofLoadKn = (selfForce + actualBallastForce) / area;
  const roofOk = totalRoofLoadKn <= roofAllowableLoad;
  const roofUtilPct = (totalRoofLoadKn / roofAllowableLoad) * 100;

  return {
    betaEff,
    w0,
    wk,
    upliftForce,
    horizThrust,
    selfForce,
    neededUplift,
    neededSlip,
    neededForce,
    govMode,
    neededMassKg,
    neededVolumeM3,
    blockCount,
    actualMassKg,
    actualUpliftSF,
    actualSlipSF,
    ballastPerM2Kn,
    ballastPerM2Kg,
    totalRoofLoadKn,
    roofOk,
    roofUtilPct,
  };
}

export default function BallastWeight() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values } = useSharedValues();
  const { state, setField, reset } = useCalcState('ballast-weight', DEFAULTS);
  const { windSpeed, muS, muZ, betaZ, structType, betaGz, tiltDeg, area, selfWeight, safetyFactor, frictionMu, roofAllowableLoad, density, blockWeight } = state;

  const result = useMemo(
    () =>
      computeBallast({
        windSpeed,
        muS,
        muZ,
        betaZ,
        structType,
        betaGz,
        tiltDeg,
        area,
        selfWeight,
        safetyFactor,
        frictionMu,
        roofAllowableLoad,
        density,
        blockWeight,
      }),
    [windSpeed, muS, muZ, betaZ, structType, betaGz, tiltDeg, area, selfWeight, safetyFactor, frictionMu, roofAllowableLoad, density, blockWeight],
  );

  const handlePullWindWk = (wkVal: number) => {
    // 反算风速必须用与 wk 同源的系数（围护结构 βgz / 主体结构 βz），否则 v0 偏大
    const denom = (structType === 'envelope' ? betaGz : betaZ) * muZ * muS;
    if (!Number.isFinite(denom) || denom <= 0 || wkVal < 0) return;
    const equivV0 = Math.sqrt((wkVal * 1600) / denom);
    if (Number.isFinite(equivV0)) {
      setField('windSpeed', Math.round(equivV0 * 10) / 10);
    }
  };

  const govLabel = result
    ? result.govMode === 'slip'
      ? copy.modeSlip
      : result.govMode === 'uplift'
        ? copy.modeUplift
        : copy.modeNone
    : '';

  const kpis: CalcKpiItem[] = [
    { label: copy.kpiMass, value: result ? result.neededMassKg.toFixed(1) : '—', unit: result ? 'kg' : undefined, tone: result ? 'good' : 'bad' },
    { label: copy.kpiBlocks, value: result ? String(result.blockCount) : '—', unit: result ? copy.blockUnit : undefined, tone: result ? 'good' : 'bad' },
    {
      label: copy.kpiRoofLoad,
      value: result ? result.totalRoofLoadKn.toFixed(3) : '—',
      unit: result ? 'kN/m²' : undefined,
      tone: result ? (result.roofOk ? 'good' : 'bad') : 'bad',
    },
  ];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.windGroup}</div>
            <NumberField
              label={copy.windSpeed}
              unit="m/s"
              value={windSpeed}
              onChange={(v) => setField('windSpeed', v)}
              step={0.5}
              min={0}
              rangeHint={{ min: 15, max: 55, message: locale === 'en' ? 'Basic wind speed is typically 15–55 m/s' : '基本风速通常在 15～55 m/s 之间' }}
            />
            {muS > 0 && muZ > 0 && betaZ > 0 ? (
              <PullValueButton
                label={copy.pullWind}
                value={values.designWindKpa}
                onPull={handlePullWindWk}
                formatValue={(v) => `${v.toFixed(2)} kPa`}
              />
            ) : null}
            <NumberField
              label={copy.muS}
              value={muS}
              onChange={(v) => setField('muS', v)}
              step={0.05}
              min={0}
              help={copy.muSHelp}
              rangeHint={{ min: 1.0, max: 2.2, message: locale === 'en' ? 'Shape coefficient is typically 1.0–2.2' : '体型系数通常在 1.0～2.2 之间' }}
            />
            <NumberField
              label={copy.muZ}
              value={muZ}
              onChange={(v) => setField('muZ', v)}
              step={0.05}
              min={0.1}
              rangeHint={{ min: 0.5, max: 2.5, message: locale === 'en' ? 'Height variation coefficient μz is typically 0.5–2.5' : '高度变化系数 μz 通常在 0.5～2.5 之间' }}
            />
            <SelectField
              label={locale === 'en' ? 'Structure type (GB 50009 8.1.1)' : '结构类型（GB 50009 8.1.1）'}
              value={structType}
              onChange={(v) => setField('structType', v as 'envelope' | 'main')}
              options={[
                { value: 'envelope', label: locale === 'en' ? 'Envelope — module / clamp / ballast (βgz)' : '围护结构——组件/压块/配重（βgz）' },
                { value: 'main', label: locale === 'en' ? 'Main structure — support frame (βz)' : '主体结构——支架（βz）' },
              ]}
            />
            {structType === 'envelope' ? (
              <NumberField
                label={locale === 'en' ? 'Gust factor βgz' : '阵风系数 βgz'}
                value={betaGz}
                onChange={(v) => setField('betaGz', v)}
                step={0.02}
                min={1}
                max={4}
                help={
                  locale === 'en'
                    ? 'GB 50009 Table 8.6.1: ≈1.6 (A, 15 m), 1.7 (B, 10 m), 2.1 (C, 10 m), 2.8 (D, 10 m)'
                    : 'GB 50009 表 8.6.1：A 类 15 m 约 1.6、B 类 10 m 约 1.7、C 类 10 m 约 2.1、D 类 10 m 约 2.8'
                }
                rangeHint={{ min: 1.4, max: 3.2, message: locale === 'en' ? 'βgz is typically 1.6–2.8' : '阵风系数通常 1.6～2.8' }}
              />
            ) : (
              <NumberField
                label={copy.betaZ}
                value={betaZ}
                onChange={(v) => setField('betaZ', v)}
                step={0.05}
                min={0.5}
                rangeHint={{ min: 1.0, max: 2.0, message: locale === 'en' ? 'Wind vibration coefficient βz is typically 1.0–2.0' : '风振系数 βz 通常在 1.0～2.0 之间' }}
              />
            )}
            <NumberField
              label={copy.tiltDeg}
              unit="°"
              value={tiltDeg}
              onChange={(v) => setField('tiltDeg', v)}
              step={0.5}
              min={0}
              max={90}
              rangeHint={{ min: 3, max: 35, message: locale === 'en' ? 'Ballasted flat-roof tilt is typically 3°–35°' : '平屋面压重支架倾角通常在 3°～35° 之间' }}
            />
            <PullValueButton
              label={copy.pullTilt}
              value={values.tiltAngleDeg}
              onPull={(v) => setField('tiltDeg', v)}
              formatValue={(v) => `${v.toFixed(1)}°`}
            />
            <NumberField
              label={copy.area}
              unit="m²"
              value={area}
              onChange={(v) => setField('area', v)}
              step={0.1}
              min={0.1}
              rangeHint={{ min: 0.5, max: 20, message: locale === 'en' ? 'Control area per ballast point is typically 0.5–20 m²' : '单压块控制面积通常在 0.5～20 m² 之间' }}
            />
            <NumberField
              label={copy.selfWeight}
              unit="kN/m²"
              value={selfWeight}
              onChange={(v) => setField('selfWeight', v)}
              step={0.01}
              min={0}
              rangeHint={{ min: 0.1, max: 0.5, message: locale === 'en' ? 'PV + racking self-weight is typically 0.10–0.50 kN/m²' : '组件与支架自重通常在 0.10～0.50 kN/m² 之间' }}
            />

            <div className="calc-group-label">{copy.stabilityGroup}</div>
            <NumberField
              label={copy.safetyFactor}
              value={safetyFactor}
              onChange={(v) => setField('safetyFactor', v)}
              step={0.05}
              min={1}
              rangeHint={{ min: 1.2, max: 2.0, message: locale === 'en' ? 'Safety factor k is typically 1.2–2.0' : '抗风安全系数通常取 1.2～2.0' }}
            />
            <div className="calc-sublabel">{copy.frictionPresets}</div>
            <div className="preset-bar">
              {FRICTION_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-btn ${Math.abs(frictionMu - p.value) < 0.01 ? 'active' : ''}`}
                  onClick={() => setField('frictionMu', p.value)}
                >
                  {locale === 'en' ? p.en : p.zh}
                </button>
              ))}
            </div>
            <NumberField
              label={copy.frictionMu}
              value={frictionMu}
              onChange={(v) => setField('frictionMu', v)}
              step={0.02}
              min={0.05}
              rangeHint={{ min: 0.2, max: 0.8, message: locale === 'en' ? 'Interface friction μ is typically 0.20–0.80' : '接触面摩擦系数 μ 通常在 0.20～0.80 之间' }}
            />
            <div className="calc-sublabel">{copy.roofLimitPresets}</div>
            <div className="preset-bar">
              {ROOF_LIMIT_PRESETS.map((lim) => (
                <button
                  key={lim}
                  type="button"
                  className={`preset-btn ${Math.abs(roofAllowableLoad - lim) < 0.01 ? 'active' : ''}`}
                  onClick={() => setField('roofAllowableLoad', lim)}
                >
                  {lim.toFixed(1)} kN/m²
                </button>
              ))}
            </div>
            <NumberField
              label={copy.roofAllowableLoad}
              unit="kN/m²"
              value={roofAllowableLoad}
              onChange={(v) => setField('roofAllowableLoad', v)}
              step={0.05}
              min={0.1}
            />

            <div className="calc-group-label">{copy.ballastGroup}</div>
            <div className="calc-sublabel">{copy.densityPresets}</div>
            <div className="preset-bar">
              {DENSITY_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-btn ${Math.abs(density - p.value) < 1 ? 'active' : ''}`}
                  onClick={() => setField('density', p.value)}
                >
                  {locale === 'en' ? p.en : p.zh}
                </button>
              ))}
            </div>
            <NumberField
              label={copy.density}
              unit="kg/m³"
              value={density}
              onChange={(v) => setField('density', v)}
              step={10}
              min={100}
              rangeHint={{ min: 1600, max: 7900, message: locale === 'en' ? 'Ballast density is typically 1600–7900 kg/m³' : '常见压块材料密度通常在 1600～7900 kg/m³ 之间' }}
            />
            <NumberField
              label={copy.blockWeight}
              unit="kg"
              value={blockWeight}
              onChange={(v) => setField('blockWeight', v)}
              step={1}
              min={1}
              help={copy.blockWeightHelp}
              rangeHint={{ min: 5, max: 100, message: locale === 'en' ? 'Single precast block weight is typically 5–100 kg' : '单块预制压块重量通常在 5～100 kg 之间' }}
            />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.w0} value={result.w0.toFixed(4)} unit="kN/m²" />
              <ResultRow label={copy.wk} value={result.wk.toFixed(4)} unit="kN/m²" />
              <ResultRow label={copy.upliftForce} value={result.upliftForce.toFixed(3)} unit="kN" />
              <ResultRow label={copy.horizThrust} value={result.horizThrust.toFixed(3)} unit="kN" />
              <ResultRow label={copy.selfForce} value={result.selfForce.toFixed(3)} unit="kN" />
              <ResultRow label={copy.neededUplift} value={result.neededUplift.toFixed(3)} unit="kN" />
              <ResultRow label={copy.neededSlip} value={result.neededSlip.toFixed(3)} unit="kN" />
              <ResultRow label={copy.neededForce} value={result.neededForce.toFixed(3)} unit="kN" tone="good" />
              <ResultRow label={copy.govMode} value={govLabel} />
              <ResultRow label={copy.neededMassKg} value={result.neededMassKg.toFixed(1)} unit="kg" tone="good" />
              <ResultRow label={copy.neededVolumeM3} value={result.neededVolumeM3.toFixed(3)} unit="m³" />
              <ResultRow label={copy.blockCount} value={String(result.blockCount)} unit={copy.blockUnit} tone="good" />
              <ResultRow label={copy.actualMass} value={result.actualMassKg.toFixed(1)} unit="kg" />
              {result.actualUpliftSF !== null ? (
                <ResultRow label={copy.actualUpliftSF} value={result.actualUpliftSF.toFixed(2)} tone={result.actualUpliftSF >= safetyFactor ? 'good' : 'warn'} />
              ) : null}
              {result.actualSlipSF !== null ? (
                <ResultRow label={copy.actualSlipSF} value={result.actualSlipSF.toFixed(2)} tone={result.actualSlipSF >= safetyFactor ? 'good' : 'warn'} />
              ) : null}
              <ResultRow
                label={copy.ballastPerM2}
                value={`${result.ballastPerM2Kn.toFixed(3)} (${result.ballastPerM2Kg.toFixed(1)} kg/m²)`}
                unit="kN/m²"
              />
              <ResultRow
                label={copy.totalRoofLoad}
                value={result.totalRoofLoadKn.toFixed(3)}
                unit="kN/m²"
                tone={result.roofOk ? 'default' : 'bad'}
              />
              <ResultRow
                label={copy.roofCheck}
                value={`${result.roofOk ? copy.pass : copy.fail} (${result.roofUtilPct.toFixed(1)}%)`}
                tone={result.roofOk ? 'good' : 'bad'}
              />
              {result.neededForce === 0 ? <ResultMessage tone="good">{copy.message}</ResultMessage> : null}
              {!result.roofOk ? <ResultMessage tone="warn">{copy.roofWarn(result.totalRoofLoadKn, roofAllowableLoad)}</ResultMessage> : null}
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}

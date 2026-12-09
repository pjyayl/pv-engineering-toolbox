import { useMemo } from 'react';
import { CalcPage, CalcGrid, CalcKpiItem, ResultRow, ResultMessage } from '../../components/CalcPanel';
import { NumberField, SelectField, PullValueButton } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useSharedValues } from '../../state/sharedValues';
import { useCalcState } from '../../hooks/useCalcState';

const AREA_PRESETS = [
  { id: '182-54', area: 1.95, zh: '182-54片 (1.95 m²)', en: '182-54c (1.95 m²)' },
  { id: '182-72', area: 2.58, zh: '182-72片 (2.58 m²)', en: '182-72c (2.58 m²)' },
  { id: '210r-66', area: 2.7, zh: '210R-66片 (2.70 m²)', en: '210R-66c (2.70 m²)' },
  { id: '210-66', area: 3.1, zh: '210-66片 (3.10 m²)', en: '210-66c (3.10 m²)' },
] as const;

type SnowMode = 'sliding' | 'blocked' | 'drift' | 'custom';

const DEFAULTS = {
  stepHeight: 0,
  s0: 0.4,
  beta: 30,
  snowMode: 'sliding' as SnowMode,
  customMuR: 1.0,
  driftMuR: 1.4,
  gammaQStr: '1.5',
  panelArea: 2.58,
  ratedSnowPa: 5400,
};

const COPY = {
  zh: {
    stepHeight: '相邻屋面高差 h',
    stepHeightHelp: '高低跨屋面取高差（m），无高差填 0；按 GB 50009 表 7.2.1 项 6 取 μr=2.0',
    driftLength: '积雪堆积影响长度 2h',
    driftLengthHelp: '堆积长度取 2h 且不大于 8 m，超出部分按均匀积雪考虑',
    title: '雪荷载计算',
    description:
      '按《建筑结构荷载规范》GB 50009 屋面积雪分布系数法估算光伏阵列表面的雪荷载标准值与设计值（sk = μr · s0），支持自由滑落折减、受阻不滑落、高低跨堆积及自定义 μr，并与组件正面机械荷载等级校核。',
    note: '基本雪压 s0 应按当地气象部门或现行规范提供的 50 年一遇数值取用；GB 55001-2021 起雪荷载分项系数一般取 1.5（旧规范 1.4）；若组件下沿有女儿墙、护栏或低离地高度导致积雪无法滑落，应选“受阻不滑落（μr=1.0）”。',
    s0: '基本雪压 s0',
    beta: '安装倾角 β',
    pullTilt: '从「组件最佳安装倾角估算」获取',
    snowMode: '积雪滑移/堆积工况（μr 模型）',
    modeSliding: '无障碍自由滑落（GB 50009：≤25°取1.0，≥60°取0）',
    modeBlocked: '下沿受阻/无法滑落（女儿墙/低离地阵列：μr = 1.0）',
    modeDrift: '高低跨/风吹雪堆积区（μr 按表取 1.4～2.0，可调）',
    modeCustom: '自定义积雪分布系数 μr',
    customMuR: '自定义积雪分布系数 μr',
    gammaQ: '雪荷载分项系数 γQ',
    gamma15: '1.5（GB 55001-2021 通用规范）',
    gamma14: '1.4（GB 50009-2012 参考）',
    areaPresets: '常见组件受雪面积预设',
    panelArea: '单组件面积',
    pullArea: '从「组件面积与功率密度」获取组件面积',
    ratedSnowPa: '组件正面额定雪载（测试等级）',
    ratedSnowHelp: '常规晶硅组件正面静态机械荷载测试等级多为 5400 Pa（或 2400 Pa）',
    muR: '积雪分布系数 μr',
    sk: '雪荷载标准值 sk',
    skPa: '标准值等效压强（Pa）',
    sDesign: '雪荷载设计值 sd = γQ·sk',
    snowDepthCm: '等效积雪厚度估算（按 150 kg/m³）',
    force: '单组件雪荷载合力标准值 Fk',
    forceDesign: '单组件雪荷载合力设计值 Fd',
    moduleCheck: '组件正面雪载校核（sn = sd·cos²β vs 额定值）',
    margin: '安全余量',
    kpiSk: '雪载标准值 sk',
    kpiSd: '雪载设计值 sd',
    kpiCheck: '组件雪载校核',
    pass: '满足',
    fail: '超限',
    slipMsg: '安装倾角大于 60° 且无阻挡时积雪分布系数 μr = 0（仍需注意屋檐积雪滑落冲击）。',
    failMsg: '雪荷载设计值超过组件正面额定机械荷载等级，建议增大安装倾角、加密檩条/支撑跨距或选用加强型双玻组件。',
    invalidMsg: '请检查输入：基本雪压 s0 ≥ 0、μr ≥ 0、倾角 β 在 0°～90° 之间，组件面积与额定荷载须大于 0。',
  },
  en: {
    stepHeight: 'Adjacent roof step h',
    stepHeightHelp: 'Step height (m) for multi-level roofs; 0 if none — GB 50009 Table 7.2.1 item 6 gives μr = 2.0',
    driftLength: 'Drift length 2h',
    driftLengthHelp: 'Drift length = 2h but not more than 8 m; beyond that use uniform snow load',
    title: 'Snow Load Calculation',
    description:
      'Estimates characteristic and design snow loads on a PV array (sk = μr · s0) per GB 50009, supporting free-sliding slope reduction, snow-blocked edges, roof-valley drift, or custom μr, plus module mechanical rating check.',
    note: 'Basic snow pressure s0 should follow the 50-year-return local code value. Partial load factor γQ is 1.5 under GB 55001-2021 (1.4 under GB 50009-2012). Choose "Blocked / No Sliding" if parapets or low ground clearance prevent snow shedding.',
    s0: 'Basic snow pressure s0',
    beta: 'Tilt angle β',
    pullTilt: 'Pull from "Optimal Tilt Angle Estimate"',
    snowMode: 'Snow sliding / accumulation condition',
    modeSliding: 'Free sliding (GB 50009: 1.0 ≤25°, linear to 0 ≥60°)',
    modeBlocked: 'Blocked / no sliding (parapet or low clearance: μr = 1.0)',
    modeDrift: 'Roof step / wind-drift zone (μr 1.4–2.0 per table, editable)',
    modeCustom: 'Custom distribution coeff. μr',
    customMuR: 'Custom snow distribution coeff. μr',
    gammaQ: 'Snow load partial factor γQ',
    gamma15: '1.5 (GB 55001-2021)',
    gamma14: '1.4 (GB 50009-2012)',
    areaPresets: 'Common module area presets',
    panelArea: 'Module area',
    pullArea: 'Pull module area from "Module Area & Power Density"',
    ratedSnowPa: 'Module rated front snow test load',
    ratedSnowHelp: 'Standard IEC 61215 front mechanical load rating is typically 5400 Pa (or 2400 Pa)',
    muR: 'Snow distribution coefficient μr',
    sk: 'Characteristic snow load sk',
    skPa: 'Characteristic pressure (Pa)',
    sDesign: 'Ultimate design snow load sd = γQ·sk',
    snowDepthCm: 'Est. equivalent snow depth (at 150 kg/m³)',
    force: 'Characteristic snow force per module Fk',
    forceDesign: 'Ultimate design snow force per module Fd',
    moduleCheck: 'Module front snow-rating check (sn = sd·cos²β vs rated)',
    margin: 'Safety margin',
    kpiSk: 'Char. Snow sk',
    kpiSd: 'Design Snow sd',
    kpiCheck: 'Module Rating',
    pass: 'Pass',
    fail: 'Exceeded',
    slipMsg: 'At tilt > 60° with free sliding, μr = 0 (still consider snow-sliding impact at lower edges).',
    failMsg: 'Ultimate design snow pressure exceeds the module front mechanical rating — consider steeper tilt, tighter rail/clamp spacing, or reinforced modules.',
    invalidMsg: 'Check inputs: s0 ≥ 0, μr ≥ 0, tilt β within 0°–90°, and area and rated snow load > 0.',
  },
};

export interface SnowLoadParams {
  s0: number;
  beta: number;
  snowMode: SnowMode;
  customMuR: number;
  driftMuR: number;
  gammaQStr: string;
  panelArea: number;
  ratedSnowPa: number;
  stepHeight: number;
}

/**
 * 雪荷载（纯函数）。
 * sk/sd 按水平投影面给出；组件平面上的雪重 = sk·A·cosβ，
 * 法向等效压强再乘一次 cosβ 得 sd·cos²β（与组件机械荷载等级的校核口径一致）。
 */
export function computeSnowLoad(p: SnowLoadParams) {
  const { s0, beta, snowMode, customMuR, driftMuR, gammaQStr, panelArea, ratedSnowPa, stepHeight } = p;
  const gammaQ = parseFloat(gammaQStr);
  const isValid =
    Number.isFinite(s0) &&
    s0 >= 0 &&
    Number.isFinite(beta) &&
    beta >= 0 &&
    beta <= 90 &&
    (snowMode !== 'custom' || (Number.isFinite(customMuR) && customMuR >= 0)) &&
    (snowMode !== 'drift' || (Number.isFinite(driftMuR) && driftMuR > 0)) &&
    Number.isFinite(gammaQ) &&
    gammaQ > 0 &&
    Number.isFinite(panelArea) &&
    panelArea > 0 &&
    Number.isFinite(ratedSnowPa) &&
    ratedSnowPa > 0;

  if (!isValid) return null;

  let muR: number;
  if (snowMode === 'blocked') muR = 1.0;
  else if (snowMode === 'drift') muR = driftMuR;
  else if (snowMode === 'custom') muR = customMuR;
  else if (beta <= 25) muR = 1.0;
  else if (beta <= 60) muR = 1.0 - (beta - 25) / 35;
  else muR = 0;

  const sk = muR * s0;
  const skPa = sk * 1000;
  const sDesign = gammaQ * sk;
  const sDesignPa = sDesign * 1000;
  const cosBeta = Math.cos((beta * Math.PI) / 180);
  const cosBeta2 = cosBeta * cosBeta;
  const sNormal = sDesign * cosBeta2;
  const sNormalPa = sNormal * 1000;
  // 参考积雪密度 150 kg/m³ (≈ 1.47 kN/m³): 厚度(cm) = sk(kN/m²) / 1.47 * 100
  const snowDepthCm = (sk / 1.47) * 100;
  // 组件平面上的雪荷载合力：水平投影雪压 × 组件面积 × cosβ
  const force = sk * panelArea * cosBeta;
  const forceDesign = sDesign * panelArea * cosBeta;
  const forceKgf = (force * 1000) / 9.8;
  const pass = sNormalPa <= ratedSnowPa;
  const marginPct = ((ratedSnowPa - sNormalPa) / ratedSnowPa) * 100;
  const driftLengthM = stepHeight > 0 ? Math.min(2 * stepHeight, 8) : 0;
  return { muR, sk, skPa, sDesign, sDesignPa, sNormal, sNormalPa, snowDepthCm, force, forceDesign, forceKgf, pass, marginPct, driftLengthM };
}

export default function SnowLoad() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values } = useSharedValues();
  const { state, setField, reset } = useCalcState('snow-load', DEFAULTS);
  const { s0, beta, snowMode, customMuR, driftMuR, gammaQStr, panelArea, ratedSnowPa, stepHeight } = state;

  const result = useMemo(
    () => computeSnowLoad({ s0, beta, snowMode, customMuR, driftMuR, gammaQStr, panelArea, ratedSnowPa, stepHeight }),
    [s0, beta, snowMode, customMuR, driftMuR, gammaQStr, panelArea, ratedSnowPa, stepHeight],
  );

  const kpis: CalcKpiItem[] = [
    { label: copy.kpiSk, value: result ? result.sk.toFixed(3) : '—', unit: result ? 'kN/m²' : undefined, tone: result ? 'good' : 'bad' },
    { label: copy.kpiSd, value: result ? result.sDesign.toFixed(3) : '—', unit: result ? 'kN/m²' : undefined },
    {
      label: copy.kpiCheck,
      value: result ? (result.pass ? `${copy.pass} (${result.marginPct.toFixed(0)}%)` : copy.fail) : '—',
      tone: result ? (result.pass ? 'good' : 'bad') : 'bad',
    },
  ];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <NumberField
              label={copy.s0}
              unit="kN/m²"
              value={s0}
              onChange={(v) => setField('s0', v)}
              step={0.01}
              min={0}
              rangeHint={{ min: 0, max: 2.5, message: locale === 'en' ? 'Basic snow pressure s0 is typically 0–2.5 kN/m²' : '基本雪压 s0 通常在 0～2.5 kN/m² 之间' }}
            />
            <NumberField
              label={copy.beta}
              unit="°"
              value={beta}
              onChange={(v) => setField('beta', v)}
              step={0.5}
              min={0}
              max={90}
              rangeHint={{ min: 0, max: 65, message: locale === 'en' ? 'PV tilt angle is typically 0°–65°' : '光伏倾角通常在 0°～65° 之间' }}
            />
            <PullValueButton
              label={copy.pullTilt}
              value={values.tiltAngleDeg}
              onPull={(v) => setField('beta', v)}
              formatValue={(v) => `${v.toFixed(1)}°`}
            />
            <SelectField
              label={copy.snowMode}
              value={snowMode}
              onChange={(v) => setField('snowMode', v as SnowMode)}
              options={[
                { value: 'sliding', label: copy.modeSliding },
                { value: 'blocked', label: copy.modeBlocked },
                { value: 'drift', label: copy.modeDrift },
                { value: 'custom', label: copy.modeCustom },
              ]}
            />
            {snowMode === 'custom' ? (
              <NumberField
                label={copy.customMuR}
                value={customMuR}
                onChange={(v) => setField('customMuR', v)}
                step={0.05}
                min={0}
                rangeHint={{ min: 0, max: 2.0, message: locale === 'en' ? 'Snow distribution coeff. μr is typically 0–2.0' : '积雪分布系数 μr 通常在 0～2.0 之间' }}
              />
            ) : null}
            {snowMode === 'drift' ? (
              <NumberField
                label={locale === 'en' ? 'Drift zone μr' : '堆积区积雪分布系数 μr'}
                value={driftMuR}
                onChange={(v) => setField('driftMuR', v)}
                step={0.1}
                min={0.5}
                max={4}
                help={
                  locale === 'en'
                    ? 'GB 50009 Table 7.2.1 items 5–6: lower roof beside a step/parapet, μr ≈ 1.4–2.0 growing with h/s0; the sliding case (0.4–1.4) is a different item'
                    : 'GB 50009 表 7.2.1 项次 5、6：高低跨/女儿墙旁的低层面 μr 取 1.4～2.0，随高差与基本雪压之比增大；与「滑移堆积」工况（0.4～1.4）不是同一条'
                }
                rangeHint={{ min: 1.0, max: 2.0, message: locale === 'en' ? 'Drift μr is typically 1.4–2.0' : '堆积区 μr 常规取 1.4～2.0' }}
              />
            ) : null}
            <NumberField
              label={copy.stepHeight}
              unit="m"
              help={copy.stepHeightHelp}
              value={stepHeight}
              onChange={(v) => setField('stepHeight', v)}
              step={0.1}
              min={0}
              max={20}
            />
            <SelectField
              label={copy.gammaQ}
              value={gammaQStr}
              onChange={(v) => setField('gammaQStr', v)}
              options={[
                { value: '1.5', label: copy.gamma15 },
                { value: '1.4', label: copy.gamma14 },
              ]}
            />
            <div className="calc-group-label">{copy.areaPresets}</div>
            <div className="preset-bar">
              {AREA_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-btn ${Math.abs(panelArea - p.area) < 0.01 ? 'active' : ''}`}
                  onClick={() => setField('panelArea', p.area)}
                >
                  {locale === 'en' ? p.en : p.zh}
                </button>
              ))}
            </div>
            <NumberField
              label={copy.panelArea}
              unit="m²"
              value={panelArea}
              onChange={(v) => setField('panelArea', v)}
              step={0.01}
              min={0.1}
              rangeHint={{ min: 0.5, max: 10, message: locale === 'en' ? 'Module area is typically 0.5–10 m²' : '单组件面积通常在 0.5～10 m² 之间' }}
            />
            <PullValueButton
              label={copy.pullArea}
              value={values.moduleAreaM2}
              onPull={(v) => setField('panelArea', Math.round(v * 1000) / 1000)}
              formatValue={(v) => `${v.toFixed(2)} m²`}
            />
            <NumberField
              label={copy.ratedSnowPa}
              unit="Pa"
              value={ratedSnowPa}
              onChange={(v) => setField('ratedSnowPa', v)}
              step={100}
              min={200}
              help={copy.ratedSnowHelp}
              rangeHint={{ min: 1200, max: 8000, message: locale === 'en' ? 'Front snow test rating is typically 1200–8000 Pa' : '组件正面雪载测试等级通常在 1200～8000 Pa 之间' }}
            />
          </>
        }
        results={
          result ? (
            <>
              {result.driftLengthM > 0 ? (
                <ResultRow label={copy.driftLength} value={result.driftLengthM.toFixed(1)} unit="m" tone="warn" />
              ) : null}
              <ResultRow label={copy.muR} value={result.muR.toFixed(3)} />
              <ResultRow label={copy.sk} value={result.sk.toFixed(4)} unit="kN/m²" tone="good" />
              <ResultRow label={copy.skPa} value={result.skPa.toFixed(0)} unit="Pa" />
              <ResultRow label={copy.sDesign} value={`${result.sDesign.toFixed(4)} (${result.sDesignPa.toFixed(0)} Pa)`} unit="kN/m²" />
              <ResultRow
                label={locale === 'en' ? 'Normal snow pressure sn = sd·cos²β' : '组件法向等效雪压 sn = sd·cos²β'}
                value={`${result.sNormal.toFixed(4)} (${result.sNormalPa.toFixed(0)} Pa)`}
                unit="kN/m²"
                tone="good"
              />
              <ResultRow label={copy.snowDepthCm} value={result.snowDepthCm.toFixed(1)} unit="cm" />
              <ResultRow label={copy.force} value={`${result.force.toFixed(3)} (${result.forceKgf.toFixed(1)} kgf)`} unit="kN" />
              <ResultRow label={copy.forceDesign} value={result.forceDesign.toFixed(3)} unit="kN" />
              <ResultRow
                label={copy.moduleCheck}
                value={`${result.pass ? copy.pass : copy.fail} (${copy.margin} ${result.marginPct.toFixed(1)}%)`}
                tone={result.pass ? 'good' : 'bad'}
              />
              {snowMode === 'sliding' && beta > 60 ? <ResultMessage tone="warn">{copy.slipMsg}</ResultMessage> : null}
              {!result.pass ? <ResultMessage tone="bad">{copy.failMsg}</ResultMessage> : null}
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}

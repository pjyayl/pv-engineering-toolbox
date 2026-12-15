import { useMemo } from 'react';
import { CalcPage, CalcGrid, CalcKpiItem, ResultRow, ResultMessage } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import UtilizationBarGroup from '../../components/visuals/UtilizationBarGroup';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const SECTIONS: Record<string, { I: number; W: number }> = {
  '40×40': { I: 9.488, W: 4.576 },
  '60×30': { I: 19.9, W: 6.7 },
  '80×40': { I: 66.217, W: 16.554 },
  'C80×40×20×2.0': { I: 34.8, W: 8.7 },
  'C100×50×20×2.5': { I: 79.4, W: 15.9 },
};

const MATERIAL_PRESETS = [
  { id: '6063t5', E: 70000, fa: 85.5, zh: '铝合金 6063-T5', en: 'Al 6063-T5' },
  { id: '6063t6', E: 70000, fa: 110, zh: '铝合金 6063-T6', en: 'Al 6063-T6' },
  { id: 'q235b', E: 206000, fa: 215, zh: '碳钢 Q235B', en: 'Steel Q235B' },
  { id: 'q355b', E: 206000, fa: 305, zh: '低合金钢 Q355B', en: 'Steel Q355B' },
] as const;

const DEFAULTS = {
  w0: 0.4,
  muZ: 1.14,
  betaZ: 1.0,
  muS1: -0.6,
  s0: 0.4,
  muR: 1.25,
  gk: 0.15,
  angle: 5,
  spanType: 'simple' as 'simple' | 'continuous',
  sectionKey: '40×40',
  customMode: 'iw' as 'iw' | 'box',
  customI: 9.488,
  customW: 4.576,
  boxB: 40,
  boxH: 40,
  boxT: 2.5,
  E: 70000,
  fa: 85.5,
  d1: 982,
  d2: 1634,
  span: 1250,
  boltTension: 6.22,
  frictionMu: 0.2,
  gammaGStr: '1.3',
  gammaQStr: '1.5',
  structType: 'envelope' as 'envelope' | 'main',
  betaGz: 1.7,
};

const toRad = (d: number) => (d * Math.PI) / 180;

const COPY = {
  zh: {
    title: '彩钢板屋面光伏檩条计算',
    description:
      '按《建筑结构荷载规范》GB 50009 的风/雪/恒荷载组合，对彩钢板屋面光伏支架檩条进行抗弯强度、挠度、支座反力及组件抗滑移验算，支持单跨/多跨连续梁修正、方管截面反算及最大允许跨距 Lmax 输出。',
    note: '连续跨檩条按工程常用系数折减（跨中弯矩 ×0.80、挠度 ×0.65）；自定义截面支持直接输入 I/W 或输入方矩管外形尺寸（b × h × t）自动计算截面特征。正式工程请以型材断面图及结构计算书为准。',
    loadGroup: '屋面与气象荷载参数',
    sectionGroup: '截面、材料与跨距参数',
    matPresets: '常见支架材料等级预设',
    connGroup: '连接螺栓与抗滑移参数',
    w0: '基本风压 w0',
    muZ: '风压高度变化系数 μz',
    betaZ: '风振系数 βz',
    muS1: '体型系数 μs1（吸力为负）',
    s0: '基本雪压 S0',
    muR: '积雪分布系数 μr',
    gk: '恒荷载标准值 Gk',
    angle: '屋面倾角 a',
    spanType: '檩条支承跨数工况',
    spanSimple: '单跨简支梁（M×1.00, f×1.00）',
    spanContinuous: '多跨连续梁（M×0.80, f×0.65）',
    sectionKey: '檩条截面选型',
    sectionCustom: '自定义截面 / 方矩管尺寸',
    customModeLabel: '自定义截面输入方式',
    modeIW: '直接输入 I / W',
    modeBox: '方矩管尺寸 (b × h × t)',
    customI: '截面惯性矩 I',
    customW: '截面抵抗矩 W',
    boxB: '截面宽 b',
    boxH: '截面高 h',
    boxT: '壁厚 t',
    computedSection: '计算截面属性 (I / W)',
    E: '材料弹性模量 E',
    fa: '材料强度设计值 fa',
    d1: '光伏组件长度 D1',
    d2: '光伏组件宽度 D2',
    span: '檩条跨度 L',
    boltTension: '连接螺栓抗拉设计值 FK',
    frictionMu: '连接件摩擦系数 μ',
    wk: '风荷载标准值 wk',
    sk: '雪荷载标准值 Sk',
    sBasic: '荷载最不利基本组合值',
    sStd: '荷载最不利标准组合值',
    mMax: '跨中最大弯矩 Mmax',
    sigmaMax: '檩条最大弯曲应力 σmax',
    bendCheck: '抗弯强度校核',
    fMax: '檩条最大挠度变形 fmax',
    deflLimit: '变形限值 L/400',
    deflCheck: '挠度校核',
    maxSpan: '当前荷载下最大允许跨距 Lmax',
    rv: '垂直组件方向支座反力 RV',
    rh: '平行组件方向支座反力 RH',
    fkh: '抗滑移摩擦力 FKH',
    slipCheck: '抗滑移校核',
    chartTitle: '檩条三项验算利用率对比（虚线 = 100% 限值）',
    barBend: '抗弯应力 |σmax| / fa',
    barDefl: '挠度变形 |fmax| / (L/400)',
    barSlip: '连接滑移 RH / FKH',
    kpiBend: '抗弯利用率',
    kpiDefl: '挠度比值',
    kpiStatus: '三项验算结论',
    util: '利用率',
    pass: '满足',
    fail: '不满足',
    unlimited: '无限制',
    failMsg: '存在未通过的验算项，建议加大截面、缩短跨度（参考 Lmax）、改用连续跨构造或提高材料等级/抗滑移连接。',
    goodMsg: '抗弯强度、挠度及组件抗滑移三项验算均满足要求。',
    invalidMsg: '输入参数无效：请确保截面 I/W（方管需 b > 2t 且 h > 2t）、E、fa、组件尺寸、跨度 L 及螺栓设计值均为正数，屋面倾角在 0°～90° 之间。',
  },
  en: {
    title: 'Color Steel Roof PV Purlin',
    description:
      'Checks bending strength, deflection, support reaction, and anti-slip capacity under GB 50009 wind/snow/dead load combinations, with single/multi-span adjustment, hollow-box section calculator, and max allowable span Lmax.',
    note: 'Multi-span continuous purlins apply typical moment (×0.80) and deflection (×0.65) factors. Custom mode supports direct I/W or rectangular box tube dimensions (b × h × t). Use certified profile properties for final design.',
    loadGroup: 'Roof & Environmental Loads',
    sectionGroup: 'Section, Material & Span',
    matPresets: 'Material grade presets',
    connGroup: 'Bolted Connection & Anti-Slip',
    w0: 'Basic wind pressure w0',
    muZ: 'Height variation coefficient μz',
    betaZ: 'Wind vibration coefficient βz',
    muS1: 'Shape coefficient μs1 (suction negative)',
    s0: 'Basic snow pressure S0',
    muR: 'Snow distribution coefficient μr',
    gk: 'Characteristic dead load Gk',
    angle: 'Roof tilt a',
    spanType: 'Purlin span support condition',
    spanSimple: 'Single-span simply supported (M×1.00, f×1.00)',
    spanContinuous: 'Multi-span continuous (M×0.80, f×0.65)',
    sectionKey: 'Purlin section',
    sectionCustom: 'Custom section / Box tube',
    customModeLabel: 'Custom section input mode',
    modeIW: 'Direct I / W',
    modeBox: 'Box Tube (b × h × t)',
    customI: 'Section moment of inertia I',
    customW: 'Section modulus W',
    boxB: 'Width b',
    boxH: 'Height h',
    boxT: 'Wall thickness t',
    computedSection: 'Computed section (I / W)',
    E: 'Material elastic modulus E',
    fa: 'Material design strength fa',
    d1: 'PV module length D1',
    d2: 'PV module width D2',
    span: 'Purlin span L',
    boltTension: 'Connecting bolt tensile design value FK',
    frictionMu: 'Connector friction coefficient μ',
    wk: 'Characteristic wind load wk',
    sk: 'Characteristic snow load Sk',
    sBasic: 'Most unfavorable basic load combination',
    sStd: 'Most unfavorable standard load combination',
    mMax: 'Max mid-span moment Mmax',
    sigmaMax: 'Purlin max bending stress σmax',
    bendCheck: 'Bending strength check',
    fMax: 'Purlin max deflection fmax',
    deflLimit: 'Deflection limit L/400',
    deflCheck: 'Deflection check',
    maxSpan: 'Max allowable span Lmax under current loads',
    rv: 'Support reaction perpendicular to module RV',
    rh: 'Support reaction parallel to module RH',
    fkh: 'Anti-slip friction force FKH',
    slipCheck: 'Anti-slip check',
    chartTitle: 'Purlin 3-Check Utilization (Dashed = 100% Limit)',
    barBend: 'Bending |σmax| / fa',
    barDefl: 'Deflection |fmax| / (L/400)',
    barSlip: 'Anti-slip RH / FKH',
    kpiBend: 'Bending Util',
    kpiDefl: 'Deflection',
    kpiStatus: 'Overall Status',
    util: 'util.',
    pass: 'Pass',
    fail: 'Fail',
    unlimited: 'No limit',
    failMsg: 'One or more checks failed — consider a larger section, shorter span (see Lmax), continuous multi-span, higher grade, or anti-slip hardware.',
    goodMsg: 'Bending strength, deflection, and anti-slip checks all pass.',
    invalidMsg: 'Invalid inputs: ensure I/W (box requires b > 2t & h > 2t), E, fa, module sizes, span L, and bolt tension FK > 0, and tilt angle within 0°–90°.',
  },
};

const pickGoverning = (vals: number[]) =>
  vals.reduce((best, val) => (Math.abs(val) > Math.abs(best) ? val : best), vals[0]);

export interface ColorSteelPurlinParams {
  w0: number;
  muZ: number;
  betaZ: number;
  muS1: number;
  s0: number;
  muR: number;
  gk: number;
  angle: number;
  spanType: 'simple' | 'continuous';
  sectionKey: string;
  customMode: 'iw' | 'box';
  customI: number;
  customW: number;
  boxB: number;
  boxH: number;
  boxT: number;
  E: number;
  fa: number;
  d1: number;
  d2: number;
  span: number;
  boltTension: number;
  frictionMu: number;
  gammaGStr: string;
  gammaQStr: string;
  structType: 'envelope' | 'main';
  betaGz: number;
}

/** 彩钢板屋面光伏檩条验算（纯函数） */
export function computeColorSteelPurlin(p: ColorSteelPurlinParams) {
  const {
    w0, muZ, betaZ, muS1, s0, muR, gk, angle, spanType,
    sectionKey, customMode, customI, customW, boxB, boxH, boxT,
    E, fa, d1, d2, span, boltTension, frictionMu, gammaGStr, gammaQStr, structType, betaGz,
  } = p;

  let section: { I: number; W: number };
  if (sectionKey !== 'custom') {
    section = SECTIONS[sectionKey] ?? SECTIONS['40×40'];
  } else if (customMode === 'iw') {
    section = { I: customI, W: customW };
  } else if (
    Number.isFinite(boxB) && Number.isFinite(boxH) && Number.isFinite(boxT) &&
    boxT > 0 && boxB > 2 * boxT && boxH > 2 * boxT
  ) {
    const iMm4 = (boxB * Math.pow(boxH, 3) - (boxB - 2 * boxT) * Math.pow(boxH - 2 * boxT, 3)) / 12;
    section = { I: iMm4 / 1e4, W: iMm4 / (boxH / 2) / 1e3 };
  } else {
    section = { I: NaN, W: NaN };
  }

  const isValid =
    Number.isFinite(w0) && w0 >= 0 &&
    Number.isFinite(muZ) && muZ > 0 &&
    Number.isFinite(betaZ) && betaZ > 0 &&
    (structType === 'main' || (Number.isFinite(betaGz) && betaGz > 0)) &&
    Number.isFinite(parseFloat(gammaGStr)) && parseFloat(gammaGStr) > 0 &&
    Number.isFinite(parseFloat(gammaQStr)) && parseFloat(gammaQStr) > 0 &&
    Number.isFinite(muS1) &&
    Number.isFinite(s0) && s0 >= 0 &&
    Number.isFinite(muR) && muR >= 0 &&
    Number.isFinite(gk) && gk >= 0 &&
    Number.isFinite(angle) && angle >= 0 && angle <= 90 &&
    Number.isFinite(section.I) && section.I > 0 &&
    Number.isFinite(section.W) && section.W > 0 &&
    Number.isFinite(E) && E > 0 &&
    Number.isFinite(fa) && fa > 0 &&
    Number.isFinite(d1) && d1 > 0 &&
    Number.isFinite(d2) && d2 > 0 &&
    Number.isFinite(span) && span > 0 &&
    Number.isFinite(boltTension) && boltTension > 0 &&
    Number.isFinite(frictionMu) && frictionMu >= 0;

  if (!isValid) return null;

  // 檩条属围护构件：阵风系数 βgz（GB 50009 8.1.1-2）；主体结构工况用 βz
  const betaEff = structType === 'envelope' ? betaGz : betaZ;
  const wk = betaEff * muZ * muS1 * w0;
  const sk = muR * s0;
  const aR = toRad(angle);
  const cosA = Math.cos(aR);
  const sinA = Math.sin(aR);

  const gammaG = parseFloat(gammaGStr);
  const gammaQ = parseFloat(gammaQStr);

  const c1 = gammaG * cosA * gk + gammaQ * wk + gammaQ * 0.7 * cosA * sk;
  const c2 = gammaG * cosA * gk + gammaQ * cosA * sk + gammaQ * 0.6 * wk;
  const c3 = gammaG * cosA * gk + gammaQ * wk;
  const c3b = 1.35 * cosA * gk;
  const sBasic = pickGoverning([c1, c2, c3, c3b]);

  const c4 = gk * cosA + wk + 0.7 * sk * cosA;
  const c5 = gk * cosA + sk * cosA + 0.6 * wk;
  const c6 = gk + wk;
  const sStd = pickGoverning([c4, c5, c6]);

  const kMoment = spanType === 'continuous' ? 0.8 : 1.0;
  const kDefl = spanType === 'continuous' ? 0.65 : 1.0;

  const L = span / 1000;
  const D1m = d1 / 1000;
  const D2m = d2 / 1000;

  const qBasic = sBasic * D2m; // 均布荷载基本组合线荷载 kN/m (= N/mm)
  const mMax = kMoment * ((qBasic * L * L) / 8); // kN·m
  const sigmaMax = (mMax * 1e6) / (section.W * 1000);
  const bendUtil = (Math.abs(sigmaMax) / fa) * 100;
  const bendOk = Math.abs(sigmaMax) <= fa;

  const qStd = sStd * D2m; // 均布荷载标准组合线荷载 kN/m (= N/mm)
  const fMax = kDefl * ((5 * Math.abs(qStd) * Math.pow(span, 4)) / (384 * E * (section.I * 1e4))); // mm
  const deflLimit = span / 400;
  const deflUtil = (Math.abs(fMax) / deflLimit) * 100;
  const deflSpanDenom = Math.abs(fMax) > 1e-6 ? Math.round(span / Math.abs(fMax)) : null;
  const deflOk = Math.abs(fMax) <= deflLimit;

  const maxSpanBendMm =
    Math.abs(qBasic) > 1e-9
      ? Math.sqrt((8 * section.W * fa) / (kMoment * Math.abs(qBasic) * 1000)) * 1000
      : Infinity;
  const maxSpanDeflMm =
    Math.abs(qStd) > 1e-9
      ? Math.cbrt((384 * E * (section.I * 1e4)) / (5 * 400 * kDefl * Math.abs(qStd)))
      : Infinity;
  const maxAllowSpanMm = Math.min(maxSpanBendMm, maxSpanDeflMm);

  const rv = (qBasic * L) / 2;
  // 风荷载垂直屋面作用，沿坡面顺坡滑移分力仅来自恒载与雪载（重力竖直向下投影）
  const rh = Math.max(0, ((gammaG * sinA * gk + gammaQ * sinA * sk) * D1m * D2m) / 2);
  const fkh = frictionMu * boltTension;
  const slipUtil = fkh > 1e-9 ? (rh / fkh) * 100 : rh === 0 ? 0 : Infinity;
  const slipOk = rh <= fkh;

  const allOk = bendOk && deflOk && slipOk;

  return {
    wk,
    sk,
    sBasic,
    sStd,
    mMax,
    sigmaMax,
    bendUtil,
    bendOk,
    fMax,
    deflLimit,
    deflUtil,
    deflSpanDenom,
    deflOk,
    maxAllowSpanMm,
    rv,
    rh,
    fkh,
    slipUtil,
    slipOk,
    allOk,
  };
}

export default function ColorSteelPurlin() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, setState, reset } = useCalcState('color-steel-purlin', DEFAULTS);
  const {
    w0,
    muZ,
    betaZ,
    muS1,
    s0,
    muR,
    gk,
    angle,
    spanType,
    sectionKey,
    customMode,
    customI,
    customW,
    boxB,
    boxH,
    boxT,
    E,
    fa,
    d1,
    d2,
    span,
    boltTension,
    frictionMu,
    gammaGStr,
    gammaQStr,
    structType,
    betaGz,
  } = state;

  const section = useMemo(() => {
    if (sectionKey !== 'custom') return SECTIONS[sectionKey] ?? SECTIONS['40×40'];
    if (customMode === 'iw') return { I: customI, W: customW };
    if (
      !Number.isFinite(boxB) ||
      !Number.isFinite(boxH) ||
      !Number.isFinite(boxT) ||
      boxT <= 0 ||
      boxB <= 2 * boxT ||
      boxH <= 2 * boxT
    ) {
      return { I: NaN, W: NaN };
    }
    const iMm4 = (boxB * Math.pow(boxH, 3) - (boxB - 2 * boxT) * Math.pow(boxH - 2 * boxT, 3)) / 12;
    const I = iMm4 / 1e4;
    const W = iMm4 / (boxH / 2) / 1e3;
    return { I, W };
  }, [sectionKey, customMode, customI, customW, boxB, boxH, boxT]);

  const result = useMemo(
    () =>
      computeColorSteelPurlin({
        w0, muZ, betaZ, muS1, s0, muR, gk, angle, spanType,
        sectionKey, customMode, customI, customW, boxB, boxH, boxT,
        E, fa, d1, d2, span, boltTension, frictionMu, gammaGStr, gammaQStr, structType, betaGz,
      }),
    [w0, muZ, betaZ, muS1, s0, muR, gk, angle, spanType, sectionKey, customMode, customI, customW, boxB, boxH, boxT, E, fa, d1, d2, span, boltTension, frictionMu, gammaGStr, gammaQStr, structType, betaGz],
  );

  const kpis: CalcKpiItem[] = [
    {
      label: copy.kpiBend,
      value: result ? result.bendUtil.toFixed(1) : '—',
      unit: result ? '%' : undefined,
      tone: result ? (result.bendOk ? 'good' : 'bad') : 'bad',
    },
    {
      label: copy.kpiDefl,
      value: result ? (result.deflSpanDenom ? `L/${result.deflSpanDenom}` : '0 mm') : '—',
      tone: result ? (result.deflOk ? 'good' : 'bad') : 'bad',
    },
    {
      label: copy.kpiStatus,
      value: result ? (result.allOk ? copy.pass : copy.fail) : '—',
      tone: result ? (result.allOk ? 'good' : 'bad') : 'bad',
    },
  ];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      {result ? (
        <div className="calc-diagram-wrap">
          <UtilizationBarGroup
            title={copy.chartTitle}
            items={[
              {
                label: copy.barBend,
                ratioPct: result.bendUtil,
                detail: `${Math.abs(result.sigmaMax).toFixed(1)} / ${fa.toFixed(1)} MPa (${result.bendUtil.toFixed(1)}%)`,
              },
              {
                label: copy.barDefl,
                ratioPct: result.deflUtil,
                detail: `${Math.abs(result.fMax).toFixed(2)} / ${result.deflLimit.toFixed(2)} mm (${result.deflUtil.toFixed(1)}%)`,
              },
              {
                label: copy.barSlip,
                ratioPct: Number.isFinite(result.slipUtil) ? result.slipUtil : 125,
                detail: `${result.rh.toFixed(2)} / ${result.fkh.toFixed(2)} kN (${Number.isFinite(result.slipUtil) ? result.slipUtil.toFixed(1) : '∞'}%)`,
              },
            ]}
          />
        </div>
      ) : null}
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.loadGroup}</div>
            <div className="calc-row-2col">
              <SelectField
                label={locale === 'en' ? 'Dead load factor γG' : '永久荷载分项系数 γG'}
                value={gammaGStr}
                onChange={(v) => setField('gammaGStr', v)}
                options={[
                  { value: '1.3', label: locale === 'en' ? '1.3 (GB 55001-2021, unfavourable)' : '1.3（GB 55001-2021 / GB 50009-2012 不利）' },
                  { value: '1.2', label: locale === 'en' ? '1.2 (GB 50009-2001 legacy)' : '1.2（GB 50009-2001 旧版）' },
                ]}
              />
              <SelectField
                label={locale === 'en' ? 'Variable load factor γQ' : '可变荷载分项系数 γQ'}
                value={gammaQStr}
                onChange={(v) => setField('gammaQStr', v)}
                options={[
                  { value: '1.5', label: locale === 'en' ? '1.5 (GB 55001-2021)' : '1.5（GB 55001-2021）' },
                  { value: '1.4', label: locale === 'en' ? '1.4 (GB 50009-2012)' : '1.4（GB 50009-2012 参考）' },
                ]}
              />
            </div>
            <SelectField
              label={locale === 'en' ? 'Structure type (GB 50009 8.1.1)' : '结构类型（GB 50009 8.1.1）'}
              value={structType}
              onChange={(v) => setField('structType', v as 'envelope' | 'main')}
              options={[
                { value: 'envelope', label: locale === 'en' ? 'Envelope — purlin (βgz, default)' : '围护结构——檩条（βgz，默认）' },
                { value: 'main', label: locale === 'en' ? 'Main structure (βz)' : '主体结构（βz）' },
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
            ) : null}
            <NumberField
              label={copy.w0}
              unit="kN/m²"
              value={w0}
              onChange={(v) => setField('w0', v)}
              step={0.01}
              min={0}
              rangeHint={{ min: 0.2, max: 1.2, message: locale === 'en' ? 'Basic wind pressure w0 is typically 0.20–1.20 kN/m²' : '基本风压 w0 通常在 0.20～1.20 kN/m² 之间' }}
            />
            <NumberField
              label={copy.muZ}
              value={muZ}
              onChange={(v) => setField('muZ', v)}
              step={0.01}
              min={0.1}
              rangeHint={{ min: 0.5, max: 2.5, message: locale === 'en' ? 'Height variation coefficient μz is typically 0.5–2.5' : '高度变化系数 μz 通常在 0.5～2.5 之间' }}
            />
            <NumberField
              label={copy.betaZ}
              value={betaZ}
              onChange={(v) => setField('betaZ', v)}
              step={0.05}
              min={0.5}
              rangeHint={{ min: 1.0, max: 2.0, message: locale === 'en' ? 'Wind vibration coefficient βz is typically 1.0–2.0' : '风振系数 βz 通常在 1.0～2.0 之间' }}
            />
            <NumberField label={copy.muS1} value={muS1} onChange={(v) => setField('muS1', v)} step={0.05} />
            <NumberField
              label={copy.s0}
              unit="kN/m²"
              value={s0}
              onChange={(v) => setField('s0', v)}
              step={0.01}
              min={0}
              rangeHint={{ min: 0, max: 2.5, message: locale === 'en' ? 'Basic snow pressure S0 is typically 0–2.5 kN/m²' : '基本雪压 S0 通常在 0～2.5 kN/m² 之间' }}
            />
            <NumberField label={copy.muR} value={muR} onChange={(v) => setField('muR', v)} step={0.05} min={0} />
            <NumberField
              label={copy.gk}
              unit="kN/m²"
              value={gk}
              onChange={(v) => setField('gk', v)}
              step={0.01}
              min={0}
              rangeHint={{ min: 0.05, max: 0.5, message: locale === 'en' ? 'Dead load Gk is typically 0.05–0.50 kN/m²' : '组件及支架恒荷载 Gk 通常在 0.05～0.50 kN/m² 之间' }}
            />
            <NumberField
              label={copy.angle}
              unit="°"
              value={angle}
              onChange={(v) => setField('angle', v)}
              step={0.5}
              min={0}
              max={90}
              rangeHint={{ min: 0, max: 45, message: locale === 'en' ? 'Color-steel roof slope is typically 0°–45°' : '彩钢板屋面坡度通常在 0°～45° 之间' }}
            />

            <div className="calc-group-label">{copy.sectionGroup}</div>
            <SelectField
              label={copy.spanType}
              value={spanType}
              onChange={(v) => setField('spanType', v as 'simple' | 'continuous')}
              options={[
                { value: 'simple', label: copy.spanSimple },
                { value: 'continuous', label: copy.spanContinuous },
              ]}
            />
            <SelectField
              label={copy.sectionKey}
              value={sectionKey}
              onChange={(v) => setField('sectionKey', v)}
              options={[
                ...Object.keys(SECTIONS).map((k) => ({
                  value: k,
                  label: `${k} (I=${SECTIONS[k].I} cm⁴, W=${SECTIONS[k].W} cm³)`,
                })),
                { value: 'custom', label: copy.sectionCustom },
              ]}
            />
            {sectionKey === 'custom' ? (
              <>
                <div className="field">
                  <label className="field-label">
                    <span>{copy.customModeLabel}</span>
                  </label>
                  <div className="segmented-control">
                    <button
                      type="button"
                      className={`segmented-btn ${customMode === 'iw' ? 'active' : ''}`}
                      onClick={() => setField('customMode', 'iw')}
                    >
                      {copy.modeIW}
                    </button>
                    <button
                      type="button"
                      className={`segmented-btn ${customMode === 'box' ? 'active' : ''}`}
                      onClick={() => setField('customMode', 'box')}
                    >
                      {copy.modeBox}
                    </button>
                  </div>
                </div>
                {customMode === 'iw' ? (
                  <div className="calc-row-2col">
                    <NumberField label={copy.customI} unit="cm⁴" value={customI} onChange={(v) => setField('customI', v)} step={0.1} min={0.1} />
                    <NumberField label={copy.customW} unit="cm³" value={customW} onChange={(v) => setField('customW', v)} step={0.1} min={0.1} />
                  </div>
                ) : (
                  <div className="calc-row-3col">
                    <NumberField label={copy.boxB} unit="mm" value={boxB} onChange={(v) => setField('boxB', v)} step={2} min={10} />
                    <NumberField label={copy.boxH} unit="mm" value={boxH} onChange={(v) => setField('boxH', v)} step={2} min={10} />
                    <NumberField label={copy.boxT} unit="mm" value={boxT} onChange={(v) => setField('boxT', v)} step={0.2} min={0.5} />
                  </div>
                )}
              </>
            ) : null}
            <div className="calc-sublabel">{copy.matPresets}</div>
            <div className="preset-bar">
              {MATERIAL_PRESETS.map((mat) => (
                <button
                  key={mat.id}
                  type="button"
                  className={`preset-btn ${E === mat.E && Math.abs(fa - mat.fa) < 0.1 ? 'active' : ''}`}
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      E: mat.E,
                      fa: mat.fa,
                    }))
                  }
                >
                  {locale === 'en' ? mat.en : mat.zh}
                </button>
              ))}
            </div>
            <NumberField label={copy.E} unit="N/mm²" value={E} onChange={(v) => setField('E', v)} step={1000} min={1000} />
            <NumberField label={copy.fa} unit="N/mm²" value={fa} onChange={(v) => setField('fa', v)} step={0.5} min={1} />
            <NumberField
              label={copy.d1}
              unit="mm"
              value={d1}
              onChange={(v) => setField('d1', v)}
              step={1}
              min={100}
              rangeHint={{ min: 500, max: 2500, message: locale === 'en' ? 'Module dimension D1 is typically 500–2500 mm' : '组件尺寸 D1 通常在 500～2500 mm 之间' }}
            />
            <NumberField
              label={copy.d2}
              unit="mm"
              value={d2}
              onChange={(v) => setField('d2', v)}
              step={1}
              min={100}
              rangeHint={{ min: 500, max: 2500, message: locale === 'en' ? 'Module dimension D2 is typically 500–2500 mm' : '组件尺寸 D2 通常在 500～2500 mm 之间' }}
            />
            <NumberField
              label={copy.span}
              unit="mm"
              value={span}
              onChange={(v) => setField('span', v)}
              step={10}
              min={100}
              rangeHint={{ min: 400, max: 4000, message: locale === 'en' ? 'Typical purlin span is 400–4000 mm' : '檩条/导轨跨距通常在 400～4000 mm 之间' }}
            />

            <div className="calc-group-label">{copy.connGroup}</div>
            <NumberField
              label={copy.boltTension}
              unit="kN"
              value={boltTension}
              onChange={(v) => setField('boltTension', v)}
              step={0.1}
              min={0.1}
              rangeHint={{ min: 1, max: 30, message: locale === 'en' ? 'Bolt tensile capacity FK is typically 1–30 kN' : '连接螺栓抗拉设计值 FK 通常在 1～30 kN 之间' }}
            />
            <NumberField
              label={copy.frictionMu}
              value={frictionMu}
              onChange={(v) => setField('frictionMu', v)}
              step={0.01}
              min={0}
              rangeHint={{ min: 0.1, max: 0.45, message: locale === 'en' ? 'Friction coefficient μ is typically 0.10–0.45' : '连接摩擦系数 μ 通常在 0.10～0.45 之间' }}
            />
          </>
        }
        results={
          result ? (
            <>
              {sectionKey === 'custom' && customMode === 'box' ? (
                <ResultRow label={copy.computedSection} value={`${section.I.toFixed(2)} cm⁴ / ${section.W.toFixed(2)} cm³`} />
              ) : null}
              <ResultRow label={copy.wk} value={result.wk.toFixed(4)} unit="kN/m²" />
              <ResultRow label={copy.sk} value={result.sk.toFixed(4)} unit="kN/m²" />
              <ResultRow label={copy.sBasic} value={result.sBasic.toFixed(4)} unit="kN/m²" />
              <ResultRow label={copy.sStd} value={result.sStd.toFixed(4)} unit="kN/m²" />
              <ResultRow label={copy.mMax} value={result.mMax.toFixed(4)} unit="kN·m" />
              <ResultRow label={copy.sigmaMax} value={result.sigmaMax.toFixed(2)} unit="N/mm²" tone={result.bendOk ? 'good' : 'bad'} />
              <ResultRow
                label={copy.bendCheck}
                value={`${result.bendOk ? copy.pass : copy.fail} (${copy.util} ${result.bendUtil.toFixed(1)}%)`}
                tone={result.bendOk ? 'good' : 'bad'}
              />
              <ResultRow
                label={copy.fMax}
                value={`${result.fMax.toFixed(3)}${result.deflSpanDenom ? ` (L/${result.deflSpanDenom})` : ''}`}
                unit="mm"
                tone={result.deflOk ? 'good' : 'bad'}
              />
              <ResultRow label={copy.deflLimit} value={result.deflLimit.toFixed(2)} unit="mm" />
              <ResultRow
                label={copy.deflCheck}
                value={`${result.deflOk ? copy.pass : copy.fail} (${copy.util} ${result.deflUtil.toFixed(1)}%)`}
                tone={result.deflOk ? 'good' : 'bad'}
              />
              <ResultRow
                label={copy.maxSpan}
                value={Number.isFinite(result.maxAllowSpanMm) ? String(Math.floor(result.maxAllowSpanMm)) : copy.unlimited}
                unit={Number.isFinite(result.maxAllowSpanMm) ? 'mm' : undefined}
                tone={result.maxAllowSpanMm >= span ? 'good' : 'warn'}
              />
              <ResultRow label={copy.rv} value={result.rv.toFixed(4)} unit="kN" />
              <ResultRow label={copy.rh} value={result.rh.toFixed(4)} unit="kN" />
              <ResultRow label={copy.fkh} value={result.fkh.toFixed(4)} unit="kN" />
              <ResultRow
                label={copy.slipCheck}
                value={`${result.slipOk ? copy.pass : copy.fail} (${copy.util} ${Number.isFinite(result.slipUtil) ? result.slipUtil.toFixed(1) : '∞'}%)`}
                tone={result.slipOk ? 'good' : 'bad'}
              />
              {!result.allOk ? <ResultMessage tone="bad">{copy.failMsg}</ResultMessage> : <ResultMessage tone="good">{copy.goodMsg}</ResultMessage>}
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}

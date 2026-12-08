import React, { useMemo } from 'react';
import { CalcPage, CalcGrid, CalcKpiItem, ResultRow, ResultMessage } from '../../components/CalcPanel';
import { NumberField } from '../../components/fields';
import UtilizationBarGroup from '../../components/visuals/UtilizationBarGroup';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const CONCRETE_PRESETS = [
  { id: 'c25', ec: 28000, ft: 1.27, zh: 'C25 混凝土', en: 'C25 Concrete' },
  { id: 'c30', ec: 30000, ft: 1.43, zh: 'C30 混凝土', en: 'C30 Concrete' },
  { id: 'c35', ec: 31500, ft: 1.57, zh: 'C35 混凝土', en: 'C35 Concrete' },
  { id: 'c40', ec: 32500, ft: 1.71, zh: 'C40 混凝土', en: 'C40 Concrete' },
] as const;

const REBAR_DIA_PRESETS = [10, 12, 14, 16, 18, 20] as const;

const DEFAULTS = {
  d: 0.25,
  cover: 35,
  rebarMode: 'manual' as 'manual' | 'spec',
  rhoG: 0.0065,
  rebarCount: 4,
  rebarDiaMm: 12,
  horizontalLoad: 5,
  verticalPressure: 17,
  verticalPullout: 10,
  safetyK: 2.0,
  lambda: 0.7,
  qsik: 25,
  qpk: 150,
  pileLength: 1.7,
  ecConcrete: 30000,
  esSteel: 200000,
  ft: 1.43,
  x0a: 0.01,
  m: 14,
  embedDepth: 1.8,
  vx: 3.9,
  vm: 0.56,
  gammaM: 2,
};

const COPY = {
  zh: {
    title: '光伏支架微孔灌注桩承载力计算',
    description:
      '按《建筑桩基技术规范》JGJ 94 简化方法，估算单桩竖向抗压/抗拔极限与特征承载力、最小所需桩长 Lreq，以及位移和强度控制的水平承载力特征值，并对竖向与水平工况进行三项校核。',
    note: '水平变形系数（Vx、VM）与换算埋深 αh 相关，可先读取下方计算出的 αh 后查规范表格修正输入；竖向安全系数 K 默认取 2.0（Ra=Quk/K, Ta=Tuk/K）。正式设计请结合地勘报告与规范核实全部参数。',
    geoGroup: '桩身几何与配筋',
    rebarModeLabel: '配筋率取值方式',
    rebarManual: '直接输入配筋率 ρg',
    rebarSpec: '按钢筋根数 × 直径计算',
    rebarCount: '纵筋根数 n',
    rebarDia: '纵筋直径 d_bar',
    computedRhoG: '换算桩身配筋率 ρg',
    loadGroup: '桩顶荷载与安全系数',
    soilGroup: '土层与埋深参数',
    matGroup: '材料等级与水平系数查表值',
    concretePresets: '混凝土强度等级预设',
    d: '桩外径 d',
    cover: '保护层厚度',
    rhoG: '桩身配筋率 ρg',
    horizontalLoad: '桩顶水平力标准值 Hk',
    verticalPressure: '桩顶竖向压力标准值 Nk',
    verticalPullout: '桩顶竖向拉力标准值 Ntk',
    safetyK: '竖向承载力安全系数 K',
    safetyKHelp: 'JGJ 94 常规取 2.0；软土/抗拔重要桩可取 2.2～2.5',
    lambda: '抗拔系数 λi',
    qsik: '侧阻力标准值 qsik',
    qpk: '端阻力标准值 qpk',
    pileLength: '设计桩长 L',
    ecConcrete: '混凝土弹性模量 Ec',
    esSteel: '钢筋弹性模量 Es',
    ft: '混凝土抗拉强度 ft',
    x0a: '桩顶水平位移允许值 X0a',
    m: '水平抗力比例系数 m',
    embedDepth: '计算深度（嵌固长度 h）',
    vx: '桩顶水平位移系数 Vx（查表）',
    vm: '桩顶最大弯矩系数 VM（查表）',
    gammaM: '截面模量塑性系数 γm',
    alphaVal: '桩水平变形系数 α',
    alphaHVal: '换算埋深 αh（用于查 Vx / VM 表）',
    Quk: '竖向抗压极限承载力 Quk',
    Ra: (k: number) => `竖向抗压特征值 Ra (Quk/${k})`,
    Tuk: '竖向抗拔极限承载力 Tuk',
    Ta: (k: number) => `竖向抗拔特征值 Ta (Tuk/${k})`,
    reqLength: '满足竖向抗压/抗拔的最小桩长 Lreq',
    RhaDisp: '水平承载力（位移控制）',
    RhaPressure: '水平承载力（压力工况·强度控制）',
    RhaTension: '水平承载力（拉力工况·强度控制）',
    RhaFinal: '水平承载力特征值 Rha（取三者小值）',
    govMode: '水平控制工况',
    modeDisp: '桩顶位移控制',
    modePress: '受压段强度控制',
    modeTens: '受拉段强度控制',
    checkGroup: '三向承载力校核结果',
    compCheck: '竖向抗压校核 (Nk ≤ Ra)',
    pullCheck: '竖向抗拔校核 (Ntk ≤ Ta)',
    horizCheck: '水平承载力校核 (Hk ≤ Rha)',
    chartTitle: '单桩三向承载力利用率对比（虚线 = 100% 限值）',
    barComp: '竖向抗压 Nk / Ra',
    barPull: '竖向抗拔 Ntk / Ta',
    barHoriz: '水平荷载 Hk / Rha',
    kpiRa: '抗压特征值 Ra',
    kpiRha: '水平特征值 Rha',
    kpiCheck: '三向校核结论',
    util: '利用率',
    pass: '满足',
    fail: '不满足',
    alphaHWarn: (ah: number) =>
      `换算埋深 αh = ${ah.toFixed(2)} < 2.5：桩长偏短，可能处于刚性/半刚性桩过渡区，请核实 JGJ 94 查表参数 Vx、VM 适用性并考虑加深嵌固。`,
    allPassMsg: '单桩竖向抗压、竖向抗拔及水平承载力三项校核均满足要求。',
    failMsg: '存在未通过的承载力校核项，建议适当加大桩径、加深桩长（参考最小所需桩长 Lreq）或提高配筋率/混凝土等级后重新验算。',
    invalidMsg: '输入参数无效：请确保桩径与净直径 d0 = d - 2·cover/1000 > 0，安全系数 K ≥ 1，荷载 ≥ 0，且桩长、模量、ft、X0a、m、Vx、VM、γm 均大于 0。',
  },
  en: {
    title: 'PV Mount Micro Pile Capacity',
    description:
      'Using the simplified JGJ 94 method, estimates ultimate/characteristic compressive & pullout capacities, minimum required pile length Lreq, and horizontal capacity, verifying all three load axes.',
    note: 'Horizontal deformation coefficients (Vx, VM) depend on converted embedment αh — check computed αh below against code tables. Vertical safety factor K defaults to 2.0 (Ra=Quk/K, Ta=Tuk/K). Verify all inputs against the geotechnical report.',
    geoGroup: 'Pile Geometry & Reinforcement',
    rebarModeLabel: 'Reinforcement input mode',
    rebarManual: 'Manual ρg',
    rebarSpec: 'By Rebar Count × Dia',
    rebarCount: 'Longitudinal bar count n',
    rebarDia: 'Bar diameter d_bar',
    computedRhoG: 'Computed shaft ratio ρg',
    loadGroup: 'Characteristic Loads & Safety Factor',
    soilGroup: 'Soil & Embedment Parameters',
    matGroup: 'Material Grades & Lookup Coefficients',
    concretePresets: 'Concrete grade presets',
    d: 'Pile outer diameter d',
    cover: 'Cover thickness',
    rhoG: 'Pile shaft reinforcement ratio ρg',
    horizontalLoad: 'Pile-top horizontal force Hk',
    verticalPressure: 'Pile-top vertical compression Nk',
    verticalPullout: 'Pile-top vertical pullout Ntk',
    safetyK: 'Vertical capacity safety factor K',
    safetyKHelp: 'Typically 2.0 per JGJ 94; 2.2–2.5 for soft soil or critical uplift',
    lambda: 'Pullout coefficient λi',
    qsik: 'Characteristic side resistance qsik',
    qpk: 'Characteristic end resistance qpk',
    pileLength: 'Design pile length L',
    ecConcrete: 'Concrete elastic modulus Ec',
    esSteel: 'Rebar elastic modulus Es',
    ft: 'Concrete tensile strength ft',
    x0a: 'Allowable pile-top displacement X0a',
    m: 'Horizontal resistance proportionality m',
    embedDepth: 'Embedment depth h',
    vx: 'Displacement coefficient Vx (lookup)',
    vm: 'Max moment coefficient VM (lookup)',
    gammaM: 'Section modulus plasticity factor γm',
    alphaVal: 'Horizontal deformation coeff. α',
    alphaHVal: 'Converted embedment αh (for Vx / VM lookup)',
    Quk: 'Ultimate compressive capacity Quk',
    Ra: (k: number) => `Char. compressive capacity Ra (Quk/${k})`,
    Tuk: 'Ultimate pullout capacity Tuk',
    Ta: (k: number) => `Char. pullout capacity Ta (Tuk/${k})`,
    reqLength: 'Min required pile length Lreq (vertical)',
    RhaDisp: 'Horizontal capacity (displacement-controlled)',
    RhaPressure: 'Horizontal capacity (compression strength)',
    RhaTension: 'Horizontal capacity (tension strength)',
    RhaFinal: 'Governing horizontal capacity Rha (min)',
    govMode: 'Governing horizontal mode',
    modeDisp: 'Pile-top displacement',
    modePress: 'Shaft strength (compression)',
    modeTens: 'Shaft strength (tension)',
    checkGroup: '3-Axis Capacity Verification',
    compCheck: 'Vertical compression (Nk ≤ Ra)',
    pullCheck: 'Vertical pullout (Ntk ≤ Ta)',
    horizCheck: 'Horizontal load (Hk ≤ Rha)',
    chartTitle: '3-Axis Pile Capacity Utilization (Dashed = 100% Limit)',
    barComp: 'Compression Nk / Ra',
    barPull: 'Pullout Ntk / Ta',
    barHoriz: 'Horizontal Hk / Rha',
    kpiRa: 'Comp. Ra',
    kpiRha: 'Horiz. Rha',
    kpiCheck: '3-Axis Status',
    util: 'util.',
    pass: 'Pass',
    fail: 'Fail',
    alphaHWarn: (ah: number) =>
      `Converted embedment αh = ${ah.toFixed(2)} < 2.5: pile may behave in the rigid/intermediate regime — verify JGJ 94 Vx/VM applicability or increase embedment.`,
    allPassMsg: 'Vertical compression, vertical pullout, and horizontal capacity checks all pass.',
    failMsg: 'One or more capacity checks failed — consider increasing pile diameter, pile length (see Lreq), reinforcement ratio, or concrete grade.',
    invalidMsg: 'Invalid inputs: require d > 0, net core d0 = d - 2·cover/1000 > 0, K ≥ 1, loads ≥ 0, and L, Ec, Es, ft, X0a, m, Vx, VM, γm > 0.',
  },
};

export default function MicroPileCapacity() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, setState, reset } = useCalcState('micro-pile', DEFAULTS);
  const {
    d,
    cover,
    rebarMode,
    rhoG,
    rebarCount,
    rebarDiaMm,
    horizontalLoad,
    verticalPressure,
    verticalPullout,
    safetyK,
    lambda,
    qsik,
    qpk,
    pileLength,
    ecConcrete,
    esSteel,
    ft,
    x0a,
    m,
    embedDepth,
    vx,
    vm,
    gammaM,
  } = state;

  const d0Check = d - (2 * cover) / 1000;
  const effectiveRhoG =
    rebarMode === 'spec'
      ? Number.isFinite(rebarCount) && rebarCount >= 0 && Number.isFinite(rebarDiaMm) && rebarDiaMm > 0 && Number.isFinite(d) && d > 0
        ? (Math.round(rebarCount) * rebarDiaMm * rebarDiaMm) / (d * 1000 * (d * 1000))
        : NaN
      : rhoG;

  const isValid =
    Number.isFinite(d) &&
    d > 0 &&
    Number.isFinite(cover) &&
    cover >= 0 &&
    d0Check > 0 &&
    Number.isFinite(effectiveRhoG) &&
    effectiveRhoG >= 0 &&
    Number.isFinite(horizontalLoad) &&
    horizontalLoad >= 0 &&
    Number.isFinite(verticalPressure) &&
    verticalPressure >= 0 &&
    Number.isFinite(verticalPullout) &&
    verticalPullout >= 0 &&
    Number.isFinite(safetyK) &&
    safetyK >= 1 &&
    Number.isFinite(lambda) &&
    lambda >= 0 &&
    Number.isFinite(qsik) &&
    qsik >= 0 &&
    Number.isFinite(qpk) &&
    qpk >= 0 &&
    Number.isFinite(pileLength) &&
    pileLength > 0 &&
    Number.isFinite(ecConcrete) &&
    ecConcrete > 0 &&
    Number.isFinite(esSteel) &&
    esSteel > 0 &&
    Number.isFinite(ft) &&
    ft > 0 &&
    Number.isFinite(x0a) &&
    x0a > 0 &&
    Number.isFinite(m) &&
    m > 0 &&
    Number.isFinite(embedDepth) &&
    embedDepth > 0 &&
    Number.isFinite(vx) &&
    vx > 0 &&
    Number.isFinite(vm) &&
    vm > 0 &&
    Number.isFinite(gammaM) &&
    gammaM > 0;

  const result = useMemo(() => {
    if (!isValid) return null;
    const u = Math.PI * d;
    const Aj = (Math.PI / 4) * d * d;
    const d0 = d - (2 * cover) / 1000;
    const alphaE = esSteel / ecConcrete;

    const W0 = (Math.PI * d * (d * d + 2 * (alphaE - 1) * effectiveRhoG * d0 * d0)) / 32;
    const I0 = (W0 * d0) / 2;
    const An = (Math.PI * d * d * (1 + (alphaE - 1) * effectiveRhoG)) / 4;

    const Quk = u * qsik * pileLength + qpk * Aj;
    const Ra = Quk / safetyK;
    const Tuk = lambda * qsik * u * pileLength;
    const Ta = Tuk / safetyK;

    const compReqL =
      u * qsik > 0
        ? Math.max(0, (verticalPressure * safetyK - qpk * Aj) / (u * qsik))
        : qpk * Aj >= verticalPressure * safetyK
          ? 0
          : Infinity;
    const pullReqL =
      lambda * qsik * u > 0
        ? Math.max(0, (verticalPullout * safetyK) / (lambda * qsik * u))
        : verticalPullout === 0
          ? 0
          : Infinity;
    const reqLength = Math.max(compReqL, pullReqL);

    const EI = 0.85 * ecConcrete * I0 * 1000;
    // m 法计算宽度 b0：d ≤ 1 m 取 b0 = 0.9(1.5d + 0.5)；d > 1 m 取 b0 = 0.9(d + 1)
    const b0 = d <= 1 ? 0.9 * (1.5 * d + 0.5) : 0.9 * (d + 1);
    const alpha = Math.pow((m * 1000 * b0) / EI, 1 / 5);
    const alphaH = alpha * embedDepth;
    const RhaDisp = (0.75 * Math.pow(alpha, 3) * EI * x0a) / vx;

    const zetaNPressure = 0.5;
    const zetaNTension = 1;
    const RhaPressure =
      (0.75 * alpha * gammaM * ft * 1000 * W0 * (1.25 + 22 * effectiveRhoG) * (1 + (zetaNPressure * verticalPressure) / (gammaM * ft * 1000 * An))) /
      vm;
    const RhaTensionRaw =
      (0.75 * alpha * gammaM * ft * 1000 * W0 * (1.25 + 22 * effectiveRhoG) * (1 - (zetaNTension * verticalPullout) / (gammaM * ft * 1000 * An))) /
      vm;
    const RhaTension = Math.max(0, RhaTensionRaw);

    const RhaFinal = Math.min(RhaDisp, RhaPressure, RhaTension);
    let govMode: 'disp' | 'press' | 'tens' = 'disp';
    if (RhaPressure <= RhaDisp && RhaPressure <= RhaTension) govMode = 'press';
    else if (RhaTension <= RhaDisp && RhaTension <= RhaPressure) govMode = 'tens';

    const compOk = Ra >= verticalPressure;
    const pullOk = Ta >= verticalPullout;
    const horizOk = RhaFinal >= horizontalLoad;
    const compUtil = Ra > 0 ? (verticalPressure / Ra) * 100 : verticalPressure === 0 ? 0 : Infinity;
    const pullUtil = Ta > 0 ? (verticalPullout / Ta) * 100 : verticalPullout === 0 ? 0 : Infinity;
    const horizUtil = RhaFinal > 0 ? (horizontalLoad / RhaFinal) * 100 : horizontalLoad === 0 ? 0 : Infinity;

    return {
      effectiveRhoG,
      alpha,
      alphaH,
      Quk,
      Ra,
      Tuk,
      Ta,
      reqLength,
      RhaDisp,
      RhaPressure,
      RhaTension,
      RhaFinal,
      govMode,
      compOk,
      pullOk,
      horizOk,
      compUtil,
      pullUtil,
      horizUtil,
      allOk: compOk && pullOk && horizOk,
    };
  }, [
    isValid,
    d,
    cover,
    effectiveRhoG,
    horizontalLoad,
    verticalPressure,
    verticalPullout,
    safetyK,
    lambda,
    qsik,
    qpk,
    pileLength,
    ecConcrete,
    esSteel,
    x0a,
    m,
    embedDepth,
    vx,
    vm,
    gammaM,
    ft,
  ]);

  const govLabel = result
    ? result.govMode === 'disp'
      ? copy.modeDisp
      : result.govMode === 'press'
        ? copy.modePress
        : copy.modeTens
    : '';

  const kpis: CalcKpiItem[] = [
    {
      label: copy.kpiRa,
      value: result ? result.Ra.toFixed(1) : '—',
      unit: result ? 'kN' : undefined,
      tone: result ? (result.compOk ? 'good' : 'bad') : 'bad',
    },
    {
      label: copy.kpiRha,
      value: result ? result.RhaFinal.toFixed(2) : '—',
      unit: result ? 'kN' : undefined,
      tone: result ? (result.horizOk ? 'good' : 'bad') : 'bad',
    },
    {
      label: copy.kpiCheck,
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
                label: copy.barComp,
                ratioPct: Number.isFinite(result.compUtil) ? result.compUtil : 125,
                detail: `${verticalPressure.toFixed(1)} / ${result.Ra.toFixed(1)} kN (${Number.isFinite(result.compUtil) ? result.compUtil.toFixed(1) : '∞'}%)`,
              },
              {
                label: copy.barPull,
                ratioPct: Number.isFinite(result.pullUtil) ? result.pullUtil : 125,
                detail: `${verticalPullout.toFixed(1)} / ${result.Ta.toFixed(1)} kN (${Number.isFinite(result.pullUtil) ? result.pullUtil.toFixed(1) : '∞'}%)`,
              },
              {
                label: copy.barHoriz,
                ratioPct: Number.isFinite(result.horizUtil) ? result.horizUtil : 125,
                detail: `${horizontalLoad.toFixed(1)} / ${result.RhaFinal.toFixed(2)} kN (${Number.isFinite(result.horizUtil) ? result.horizUtil.toFixed(1) : '∞'}%)`,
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
            <div className="calc-group-label">{copy.geoGroup}</div>
            <NumberField
              label={copy.d}
              unit="m"
              value={d}
              onChange={(v) => setField('d', v)}
              step={0.01}
              min={0.1}
              rangeHint={{ min: 0.15, max: 0.8, message: locale === 'en' ? 'Micro-pile diameter is typically 0.15–0.80 m' : '微孔灌注桩桩径通常为 0.15～0.80 m' }}
            />
            <NumberField
              label={copy.cover}
              unit="mm"
              value={cover}
              onChange={(v) => setField('cover', v)}
              step={1}
              min={15}
              rangeHint={{ min: 25, max: 70, message: locale === 'en' ? 'Concrete cover is typically 25–70 mm' : '混凝土保护层厚度通常为 25～70 mm' }}
            />
            <div className="field">
              <label className="field-label">
                <span>{copy.rebarModeLabel}</span>
              </label>
              <div className="segmented-control">
                <button
                  type="button"
                  className={`segmented-btn ${rebarMode === 'manual' ? 'active' : ''}`}
                  onClick={() => setField('rebarMode', 'manual')}
                >
                  {copy.rebarManual}
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${rebarMode === 'spec' ? 'active' : ''}`}
                  onClick={() => setField('rebarMode', 'spec')}
                >
                  {copy.rebarSpec}
                </button>
              </div>
            </div>
            {rebarMode === 'manual' ? (
              <NumberField
                label={copy.rhoG}
                value={rhoG}
                onChange={(v) => setField('rhoG', v)}
                step={0.0005}
                min={0}
                rangeHint={{ min: 0.002, max: 0.04, message: locale === 'en' ? 'Reinforcement ratio ρg is typically 0.002–0.04' : '桩身配筋率 ρg 通常在 0.002～0.04 之间' }}
              />
            ) : (
              <>
                <div className="preset-bar">
                  {REBAR_DIA_PRESETS.map((dia) => (
                    <button
                      key={dia}
                      type="button"
                      className={`preset-btn ${rebarDiaMm === dia ? 'active' : ''}`}
                      onClick={() => setField('rebarDiaMm', dia)}
                    >
                      Φ{dia}
                    </button>
                  ))}
                </div>
                <NumberField label={copy.rebarCount} value={rebarCount} onChange={(v) => setField('rebarCount', v)} step={1} min={1} />
                <NumberField label={copy.rebarDia} unit="mm" value={rebarDiaMm} onChange={(v) => setField('rebarDiaMm', v)} step={2} min={6} />
              </>
            )}

            <div className="calc-group-label">{copy.loadGroup}</div>
            <NumberField label={copy.horizontalLoad} unit="kN" value={horizontalLoad} onChange={(v) => setField('horizontalLoad', v)} step={0.5} min={0} />
            <NumberField label={copy.verticalPressure} unit="kN" value={verticalPressure} onChange={(v) => setField('verticalPressure', v)} step={0.5} min={0} />
            <NumberField label={copy.verticalPullout} unit="kN" value={verticalPullout} onChange={(v) => setField('verticalPullout', v)} step={0.5} min={0} />
            <NumberField
              label={copy.safetyK}
              value={safetyK}
              onChange={(v) => setField('safetyK', v)}
              step={0.1}
              min={1}
              help={copy.safetyKHelp}
              rangeHint={{ min: 1.8, max: 3.0, message: locale === 'en' ? 'Safety factor K is typically 1.8–3.0' : '竖向安全系数 K 通常取 1.8～3.0' }}
            />

            <div className="calc-group-label">{copy.soilGroup}</div>
            <NumberField label={copy.pileLength} unit="m" value={pileLength} onChange={(v) => setField('pileLength', v)} step={0.1} min={0.5} />
            <NumberField label={copy.qsik} unit="kPa" value={qsik} onChange={(v) => setField('qsik', v)} step={1} min={0} />
            <NumberField label={copy.qpk} unit="kPa" value={qpk} onChange={(v) => setField('qpk', v)} step={1} min={0} />
            <NumberField label={copy.lambda} value={lambda} onChange={(v) => setField('lambda', v)} step={0.05} min={0} max={1} />
            <NumberField label={copy.m} unit="MN/m⁴" value={m} onChange={(v) => setField('m', v)} step={0.5} min={0.5} />
            <NumberField label={copy.embedDepth} unit="m" value={embedDepth} onChange={(v) => setField('embedDepth', v)} step={0.1} min={0.3} />

            <div className="calc-group-label">{copy.matGroup}</div>
            <div className="calc-sublabel">{copy.concretePresets}</div>
            <div className="preset-bar">
              {CONCRETE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-btn ${ecConcrete === p.ec && Math.abs(ft - p.ft) < 0.01 ? 'active' : ''}`}
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      ecConcrete: p.ec,
                      ft: p.ft,
                    }))
                  }
                >
                  {locale === 'en' ? p.en : p.zh}
                </button>
              ))}
            </div>
            <NumberField label={copy.ecConcrete} unit="N/mm²" value={ecConcrete} onChange={(v) => setField('ecConcrete', v)} step={500} min={1000} />
            <NumberField label={copy.esSteel} unit="N/mm²" value={esSteel} onChange={(v) => setField('esSteel', v)} step={1000} min={10000} />
            <NumberField label={copy.ft} unit="N/mm²" value={ft} onChange={(v) => setField('ft', v)} step={0.01} min={0.1} />
            <NumberField
              label={copy.x0a}
              unit="m"
              value={x0a}
              onChange={(v) => setField('x0a', v)}
              step={0.001}
              min={0.001}
              rangeHint={{ min: 0.005, max: 0.02, message: locale === 'en' ? 'Allowable pile-top displacement X0a is typically 0.005–0.020 m' : '桩顶水平允许位移 X0a 通常在 0.005～0.020 m 之间' }}
            />
            <NumberField
              label={copy.vx}
              value={vx}
              onChange={(v) => setField('vx', v)}
              step={0.1}
              min={0.1}
              rangeHint={{ min: 1.0, max: 10.0, message: locale === 'en' ? 'Lookup coefficient Vx is typically 1.0–10.0' : '桩顶水平位移系数 Vx 通常在 1.0～10.0 之间' }}
            />
            <NumberField
              label={copy.vm}
              value={vm}
              onChange={(v) => setField('vm', v)}
              step={0.01}
              min={0.05}
              rangeHint={{ min: 0.2, max: 1.2, message: locale === 'en' ? 'Max moment coefficient VM is typically 0.2–1.2' : '最大弯矩系数 VM 通常在 0.2～1.2 之间' }}
            />
            <NumberField label={copy.gammaM} value={gammaM} onChange={(v) => setField('gammaM', v)} step={0.1} min={0.5} />
          </>
        }
        results={
          result ? (
            <>
              {rebarMode === 'spec' ? (
                <ResultRow label={copy.computedRhoG} value={`${(result.effectiveRhoG * 100).toFixed(2)}%`} />
              ) : null}
              <ResultRow label={copy.alphaVal} value={result.alpha.toFixed(3)} unit="m⁻¹" />
              <ResultRow
                label={copy.alphaHVal}
                value={result.alphaH.toFixed(2)}
                tone={result.alphaH < 2.5 ? 'warn' : 'default'}
              />
              <ResultRow label={copy.Quk} value={result.Quk.toFixed(2)} unit="kN" />
              <ResultRow label={copy.Ra(safetyK)} value={result.Ra.toFixed(2)} unit="kN" tone={result.compOk ? 'good' : 'bad'} />
              <ResultRow label={copy.Tuk} value={result.Tuk.toFixed(2)} unit="kN" />
              <ResultRow label={copy.Ta(safetyK)} value={result.Ta.toFixed(2)} unit="kN" tone={result.pullOk ? 'good' : 'bad'} />
              <ResultRow
                label={copy.reqLength}
                value={Number.isFinite(result.reqLength) ? result.reqLength.toFixed(2) : '∞'}
                unit={Number.isFinite(result.reqLength) ? 'm' : undefined}
                tone={result.reqLength <= pileLength ? 'good' : 'warn'}
              />
              <ResultRow label={copy.RhaDisp} value={result.RhaDisp.toFixed(2)} unit="kN" />
              <ResultRow label={copy.RhaPressure} value={result.RhaPressure.toFixed(2)} unit="kN" />
              <ResultRow label={copy.RhaTension} value={result.RhaTension.toFixed(2)} unit="kN" />
              <ResultRow label={copy.RhaFinal} value={result.RhaFinal.toFixed(2)} unit="kN" tone={result.horizOk ? 'good' : 'bad'} />
              <ResultRow label={copy.govMode} value={govLabel} />

              <div className="calc-group-label">{copy.checkGroup}</div>
              <ResultRow
                label={copy.compCheck}
                value={`${result.compOk ? copy.pass : copy.fail} (${copy.util} ${Number.isFinite(result.compUtil) ? result.compUtil.toFixed(1) : '∞'}%)`}
                tone={result.compOk ? 'good' : 'bad'}
              />
              <ResultRow
                label={copy.pullCheck}
                value={`${result.pullOk ? copy.pass : copy.fail} (${copy.util} ${Number.isFinite(result.pullUtil) ? result.pullUtil.toFixed(1) : '∞'}%)`}
                tone={result.pullOk ? 'good' : 'bad'}
              />
              <ResultRow
                label={copy.horizCheck}
                value={`${result.horizOk ? copy.pass : copy.fail} (${copy.util} ${Number.isFinite(result.horizUtil) ? result.horizUtil.toFixed(1) : '∞'}%)`}
                tone={result.horizOk ? 'good' : 'bad'}
              />
              {result.alphaH < 2.5 ? <ResultMessage tone="warn">{copy.alphaHWarn(result.alphaH)}</ResultMessage> : null}
              <ResultMessage tone={result.allOk ? 'good' : 'bad'}>{result.allOk ? copy.allPassMsg : copy.failMsg}</ResultMessage>
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}

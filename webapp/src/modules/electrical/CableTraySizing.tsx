import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import UtilizationBarGroup from '../../components/visuals/UtilizationBarGroup';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const STANDARD_WIDTHS = [100, 150, 200, 300, 400, 500, 600, 800, 1000, 1200];

interface CableRow {
  diameter: number;
  count: number;
  weightKgM: number;
}

interface TrayCablePreset {
  id: string;
  labelZh: string;
  labelEn: string;
  diameter: number;
  count: number;
  weightKgM: number;
}

const CABLE_PRESETS: TrayCablePreset[] = [
  { id: 'pv4', labelZh: '+ PV1-F 4mm² (φ5.5)', labelEn: '+ PV1-F 4mm² (OD 5.5)', diameter: 5.5, count: 16, weightKgM: 0.065 },
  { id: 'pv6', labelZh: '+ PV1-F 6mm² (φ6.2)', labelEn: '+ PV1-F 6mm² (OD 6.2)', diameter: 6.2, count: 16, weightKgM: 0.095 },
  { id: 'yjv95', labelZh: '+ YJV 3×95+2×50 (φ40)', labelEn: '+ YJV 3×95+2×50 (OD 40)', diameter: 40, count: 2, weightKgM: 4.3 },
  { id: 'yjv185', labelZh: '+ YJV 4×185 (φ54)', labelEn: '+ YJV 4×185 (OD 54)', diameter: 54, count: 2, weightKgM: 7.4 },
  { id: 'kvv', labelZh: '+ KVV 7×1.5 (φ12)', labelEn: '+ KVV 7×1.5 (OD 12)', diameter: 12, count: 6, weightKgM: 0.26 },
];

const DEFAULTS = {
  supportSpanM: 1.5,
  iCm4: 100,
  eGpa: 206,
  cables: [{ diameter: 22, count: 12, weightKgM: 1.1 }] as CableRow[],
  trayHeight: 100,
  cableType: 'power' as 'power' | 'control',
  fillRatio: 40,
  extraLoadKgM: 30,
  liveLoadKgM: 50,
  maxTrayLoadKgM: 150,
};

const COPY = {
  zh: {
    spanGroup: '支架跨距与挠度',
    supportSpanM: '支架跨距 L',
    iCm4: '桥架截面惯性矩 Ix',
    iCm4Help: '按厂家桥架规格表取值（cm⁴），直段边高 100 mm 常用 60～150',
    eGpa: '弹性模量 E',
    deflection: '跨中挠度 δ',
    deflCheck: '挠度判定（L/200）',
    title: '电缆桥架选型计算',
    description:
      '支持多规格动力/光伏/控制电缆混装截面积累加，按桥架高度与允许填充率推荐 100～1200 mm 标准宽度，并同步校核估算堆叠高度与单位长度电缆荷载（kg/m）。',
    note: '依据 GB 50217 等规范，电力电缆在梯架/托盘中的填充率通常不宜超过 40%，控制电缆不宜超过 50%；电缆自重荷载请对比所用桥架跨距下的额定均布允许荷载（常用 100～250 kg/m）。',
    presetsLabel: '一键添加常用光伏/电力电缆',
    groupTitle: (n: number) => `电缆组 ${n}`,
    diameter: '外径 d',
    count: '根数',
    countUnit: '根',
    weightKgM: '单根线重',
    addRow: '+ 添加电缆规格',
    removeRow: '删除',
    cableType: '电缆类别（决定规范推荐填充率）',
    cablePower: '电力电缆（建议填充率 ≤ 40%）',
    cableControl: '控制/通讯电缆（建议填充率 ≤ 50%）',
    trayHeight: '桥架高度 H',
    trayHeightWarn: '常见标准桥架边高为 50、75、100、150、200 mm',
    fillRatio: '允许填充率',
    fillRatioWarn: '填充率上限常用 30%～50%，超出该范围请核实散热及规范要求',
    maxTrayLoad: '桥架额定允许均布荷载',
    maxTrayLoadWarn: '常规 2m 跨距电缆桥架额定允许荷载多在 80～250 kg/m',
    extraLoad: '施工检修/附件附加荷载',
    extraLoadWarn: '建议计入 15～50 kg/m 检修或桥架附件均布附加荷载',
    totalCount: '电缆总根数',
    bundleArea: '电缆束总截面积',
    requiredArea: '所需桥架截面积',
    requiredWidth: '所需桥架净宽',
    recommendedWidth: '推荐标准桥架宽度',
    actualFillRatio: '实际填充率',
    estLayers: '估算铺设层数（按紧密排列）',
    layerUnit: '层',
    stackHeight: '估算堆叠高度',
    spareArea: '剩余可用截面积',
    cableWeightOnly: '电缆自重均布荷载',
    totalWeight: '总设计均布荷载（含附加）',
    loadCheck: '桥架承重校核',
    pass: '满足',
    fail: '超载',
    kpiWidth: '推荐桥架宽度',
    kpiFill: '实际填充率',
    kpiWeight: '电缆线重',
    chartTitle: '桥架填充、高度与承重校核',
    chartFillLabel: '实际填充率 / 允许上限',
    chartHeightLabel: '堆叠高度 / 桥架边高',
    chartLoadLabel: '总设计荷载 / 允许荷载',
    invalidMsg: '请检查输入：电缆外径、桥架高度与额定荷载须 > 0，根数、线重与附加荷载须 ≥ 0，允许填充率须在 (0, 100] 之间。',
    emptyMsg: '请输入至少一组外径与根数均大于 0 的电缆（或点击上方常用电缆预设）。',
    exceedsWidthMsg: '所需桥架净宽已超过 1200 mm 最大常规宽度，建议采用双层/多层桥架或分设多条并行桥架。',
    heightWarnMsg: (stack: string, h: number) =>
      `估算堆叠高度（${stack} mm）已超过桥架高度 H（${h} mm），建议加大桥架高度或选用更宽规格。`,
    loadFailMsg: (w: string, maxW: number) =>
      `总设计均布荷载（${w} kg/m）已超过桥架允许荷载（${maxW} kg/m），请加密支吊架间距、选用加强型桥架或分槽敷设。`,
    powerLimitWarn: '电力电缆按规范一般建议填充率不超过 40%，以保障散热载流量。',
  },
  en: {
    spanGroup: 'Support span & deflection',
    supportSpanM: 'Support span L',
    iCm4: 'Tray section inertia Ix',
    iCm4Help: 'From the manufacturer tray table (cm⁴); 100 mm side height usually 60–150',
    eGpa: 'Elastic modulus E',
    deflection: 'Mid-span deflection δ',
    deflCheck: 'Deflection check (L/200)',
    title: 'Cable Tray Sizing',
    description:
      'Supports mixed multi-size power, PV and control cables in one tray: sums cable cross-sections and weights, recommends standard 100–1200 mm widths, and checks stack height plus uniform cable load (kg/m).',
    note: 'Per power cable standards (GB 50217 / NEC), power cable tray fill is typically capped at ≤40% and control cables at ≤50%. Verify linear cable weight against tray allowable uniform load at design support span (typically 100–250 kg/m).',
    presetsLabel: 'Quick-add common PV / power cables',
    groupTitle: (n: number) => `Cable group ${n}`,
    diameter: 'Outer dia d',
    count: 'Count',
    countUnit: 'pcs',
    weightKgM: 'Unit mass',
    addRow: '+ Add cable group',
    removeRow: 'Remove',
    cableType: 'Cable category (fill guidance)',
    cablePower: 'Power cable (recommended fill ≤ 40%)',
    cableControl: 'Control / signal cable (recommended fill ≤ 50%)',
    trayHeight: 'Tray height H',
    trayHeightWarn: 'Common standard tray side heights are 50, 75, 100, 150, 200 mm',
    fillRatio: 'Allowed fill ratio',
    fillRatioWarn: 'Allowed fill ratio is typically 30%–50% — verify thermal dissipation and code limits outside this range',
    maxTrayLoad: 'Allowable tray uniform load',
    maxTrayLoadWarn: 'Typical tray rated load at 2m span ranges from 80 to 250 kg/m',
    extraLoad: 'Maintenance / tray extra load',
    extraLoadWarn: 'Recommended allowance for maintenance / accessories is 15–50 kg/m',
    totalCount: 'Total cables',
    bundleArea: 'Total cable bundle area',
    requiredArea: 'Required tray cross-section area',
    requiredWidth: 'Required tray clear width',
    recommendedWidth: 'Recommended standard tray width',
    actualFillRatio: 'Actual fill ratio',
    estLayers: 'Estimated stacking layers (tight pack)',
    layerUnit: 'layers',
    stackHeight: 'Estimated stack height',
    spareArea: 'Remaining spare cross-section',
    cableWeightOnly: 'Cable self-weight linear load',
    totalWeight: 'Total design linear load (incl. allowance)',
    loadCheck: 'Structural load check',
    pass: 'Pass',
    fail: 'Overload',
    kpiWidth: 'Tray Width',
    kpiFill: 'Actual Fill',
    kpiWeight: 'Linear Load',
    chartTitle: 'Tray Fill, Height & Load Check',
    chartFillLabel: 'Actual Fill / Allowed Limit',
    chartHeightLabel: 'Stack Height / Tray Height H',
    chartLoadLabel: 'Total Design Load / Allowable Load',
    invalidMsg: 'Invalid inputs: diameter, tray height & max load > 0; counts, weights & extra load ≥ 0; fill ratio in (0, 100].',
    emptyMsg: 'Enter at least one cable group with OD > 0 and count > 0, or click a quick-add cable preset above.',
    exceedsWidthMsg: 'Required width exceeds the 1200 mm standard max — split into multi-tier trays or parallel tray runs.',
    heightWarnMsg: (stack: string, h: number) =>
      `Estimated stack height (${stack} mm) exceeds tray height H (${h} mm) — increase tray height or choose a wider tray.`,
    loadFailMsg: (w: string, maxW: number) =>
      `Total design load (${w} kg/m) exceeds allowable tray load (${maxW} kg/m) — reduce hanger span, upgrade tray gauge, or split trays.`,
    powerLimitWarn: 'Power cables are generally recommended at ≤ 40% fill ratio to preserve ampacity and heat dissipation.',
  },
};

export default function CableTraySizing() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, setState, reset } = useCalcState('cable-tray-sizing', DEFAULTS);
  const { cables, trayHeight, cableType, fillRatio, extraLoadKgM, liveLoadKgM, maxTrayLoadKgM, supportSpanM, iCm4, eGpa } = state;

  const updateRow = (idx: number, key: keyof CableRow, val: number) => {
    setState((prev) => ({
      ...prev,
      cables: prev.cables.map((c, i) => (i === idx ? { ...c, [key]: val } : c)),
    }));
  };

  const addRow = () => {
    setState((prev) => ({
      ...prev,
      cables: [...prev.cables, { diameter: 0, count: 0, weightKgM: 0 }],
    }));
  };

  const removeRow = (idx: number) => {
    setState((prev) => ({
      ...prev,
      cables: prev.cables.length <= 1 ? prev.cables : prev.cables.filter((_, i) => i !== idx),
    }));
  };

  const applyPreset = (p: TrayCablePreset) => {
    setState((prev) => {
      const emptyIdx = prev.cables.findIndex((c) => c.diameter <= 0 || c.count <= 0);
      const nextItem: CableRow = { diameter: p.diameter, count: p.count, weightKgM: p.weightKgM };
      const nextCables =
        emptyIdx >= 0 ? prev.cables.map((c, i) => (i === emptyIdx ? nextItem : c)) : [...prev.cables, nextItem];
      return { ...prev, cables: nextCables };
    });
  };

  const result = useMemo(() => {
    const rowsValid = cables.every(
      (c) =>
        Number.isFinite(c.diameter) &&
        Number.isFinite(c.count) &&
        Number.isFinite(c.weightKgM) &&
        c.diameter >= 0 &&
        c.count >= 0 &&
        c.weightKgM >= 0,
    );
    const valid =
      rowsValid &&
      cables.length > 0 &&
      Number.isFinite(trayHeight) &&
      Number.isFinite(fillRatio) &&
      Number.isFinite(extraLoadKgM) &&
      Number.isFinite(liveLoadKgM) &&
      Number.isFinite(maxTrayLoadKgM) &&
      Number.isFinite(supportSpanM) &&
      Number.isFinite(iCm4) &&
      Number.isFinite(eGpa) &&
      trayHeight > 0 &&
      fillRatio > 0 &&
      fillRatio <= 100 &&
      extraLoadKgM >= 0 &&
      liveLoadKgM >= 0 &&
      maxTrayLoadKgM > 0 &&
      supportSpanM > 0 &&
      iCm4 > 0 &&
      eGpa > 0;

    if (!valid) {
      return { valid: false as const };
    }

    const activeRows = cables.filter((c) => c.diameter > 0 && c.count > 0);
    const totalCount = activeRows.reduce((sum, c) => sum + c.count, 0);
    const bundleArea = activeRows.reduce((sum, c) => sum + c.count * Math.PI * Math.pow(c.diameter / 2, 2), 0);

    if (totalCount <= 0 || bundleArea <= 0) {
      return {
        valid: true as const,
        empty: true as const,
        totalCount: 0,
        bundleArea: 0,
        requiredArea: 0,
        requiredWidth: 0,
        recommendedWidth: 0,
        exceedsMaxWidth: false,
        actualFillRatio: 0,
        spareArea: 0,
        estLayers: 0,
        stackHeight: 0,
        cableWeightKgM: 0,
        totalWeightKgM: 0,
        totalWeightKnM: 0,
        serviceWeightKgM: 0,
        fillOk: true,
        heightOk: true,
        loadOk: true,
      };
    }

    const requiredArea = bundleArea / (fillRatio / 100);
    const requiredWidth = requiredArea / trayHeight;
    const maxW = STANDARD_WIDTHS[STANDARD_WIDTHS.length - 1];
    const exceedsMaxWidth = requiredWidth > maxW;
    const recommendedWidth = STANDARD_WIDTHS.find((w) => w >= requiredWidth) ?? maxW;
    const trayArea = recommendedWidth * trayHeight;
    const actualFillRatio = (bundleArea / trayArea) * 100;
    const spareArea = trayArea - bundleArea;

    const sumDiameters = activeRows.reduce((sum, c) => sum + c.count * c.diameter, 0);
    const estLayers = Math.max(1, Math.ceil(sumDiameters / recommendedWidth));
    const maxOd = Math.max(...activeRows.map((c) => c.diameter));
    const avgOd = sumDiameters / totalCount;
    const stackHeight = estLayers === 1 ? maxOd : Math.max(maxOd, estLayers * avgOd);

    const cableWeightKgM = activeRows.reduce((sum, c) => sum + c.count * c.weightKgM, 0);
    const serviceWeightKgM = cableWeightKgM + extraLoadKgM;
    // 设计荷载：自重+附件按 γG=1.3，施工/检修均布活荷载按 γQ=1.5（GB 55001-2021）
    const totalWeightKgM = 1.3 * serviceWeightKgM + 1.5 * liveLoadKgM;
    const totalWeightKnM = (totalWeightKgM * 9.81) / 1000;

    const fillOk = actualFillRatio <= fillRatio;
    const heightOk = stackHeight <= trayHeight;
    const loadOk = totalWeightKgM <= maxTrayLoadKgM;

    const spanMm = supportSpanM * 1000;
    // 挠度按正常使用极限状态的标准组合（特征值）计算：自重+附件+检修活载，不带分项系数；
    // 用放大后的设计荷载算挠度会偏保守 30%～50%，与同页承重校核口径混淆。
    const serviceWeightKnM = ((serviceWeightKgM + liveLoadKgM) * 9.81) / 1000;
    const deflectionMm = (5 * serviceWeightKnM * Math.pow(spanMm, 4)) / (384 * eGpa * 1000 * iCm4 * 1e4);
    const deflLimitMm = spanMm / 200;
    const deflOk = deflectionMm === null ? null : deflectionMm <= deflLimitMm;
    return {
      valid: true as const,
      empty: false as const,
      totalCount,
      bundleArea,
      requiredArea,
      requiredWidth,
      recommendedWidth,
      exceedsMaxWidth,
      actualFillRatio,
      spareArea,
      estLayers,
      stackHeight,
      cableWeightKgM,
      totalWeightKgM,
      totalWeightKnM,
      serviceWeightKgM,
      fillOk,
      heightOk,
      loadOk,
      deflectionMm,
      deflOk,
      deflLimitMm,
    };
  }, [cables, trayHeight, fillRatio, extraLoadKgM, liveLoadKgM, maxTrayLoadKgM, supportSpanM, iCm4, eGpa]);

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        {
          label: copy.kpiWidth,
          value: result.empty ? '—' : String(result.recommendedWidth),
          unit: result.empty ? undefined : 'mm',
          tone: result.empty ? 'default' : result.fillOk && result.heightOk ? 'good' : 'bad',
        },
        {
          label: copy.kpiFill,
          value: result.actualFillRatio.toFixed(1),
          unit: '%',
          tone: result.empty ? 'default' : result.fillOk ? 'good' : 'bad',
        },
        {
          label: copy.kpiWeight,
          value: result.totalWeightKgM.toFixed(1),
          unit: 'kg/m',
          tone: result.empty ? 'default' : result.loadOk ? 'good' : 'bad',
        },
      ]
    : undefined;

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.presetsLabel}</div>
            <div className="preset-bar">
              {CABLE_PRESETS.map((p) => (
                <button key={p.id} type="button" className="preset-btn" onClick={() => applyPreset(p)}>
                  {locale === 'zh' ? p.labelZh : p.labelEn}
                </button>
              ))}
            </div>
            {cables.map((c, idx) => (
              <div key={idx} className="bom-card">
                <div className="calc-sublabel">{copy.groupTitle(idx + 1)}</div>
                <div className="bom-row">
                  <NumberField
                    label={copy.diameter}
                    unit="mm"
                    value={c.diameter}
                    onChange={(v) => updateRow(idx, 'diameter', v)}
                    step={0.5}
                    min={0}
                  />
                  <NumberField
                    label={copy.count}
                    unit={copy.countUnit}
                    value={c.count}
                    onChange={(v) => updateRow(idx, 'count', v)}
                    step={1}
                    min={0}
                  />
                  <NumberField
                    label={copy.weightKgM}
                    unit="kg/m"
                    value={c.weightKgM}
                    onChange={(v) => updateRow(idx, 'weightKgM', v)}
                    step={0.05}
                    min={0}
                  />
                  {cables.length > 1 ? (
                    <button type="button" className="calc-remove-btn" onClick={() => removeRow(idx)}>
                      {copy.removeRow}
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
            <button type="button" className="calc-action-btn" onClick={addRow}>
              {copy.addRow}
            </button>
            <SelectField
              label={copy.cableType}
              value={cableType}
              onChange={(v) => {
                const next = v as 'power' | 'control';
                setState((prev) => ({
                  ...prev,
                  cableType: next,
                  fillRatio: next === 'power' ? 40 : 50,
                }));
              }}
              options={[
                { value: 'power', label: copy.cablePower },
                { value: 'control', label: copy.cableControl },
              ]}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.trayHeight}
                unit="mm"
                value={trayHeight}
                onChange={(v) => setField('trayHeight', v)}
                step={10}
                min={10}
                rangeHint={{ min: 50, max: 200, message: copy.trayHeightWarn }}
              />
              <NumberField
                label={copy.fillRatio}
                unit="%"
                value={fillRatio}
                onChange={(v) => setField('fillRatio', v)}
                step={1}
                min={5}
                max={80}
                rangeHint={{ min: 30, max: 50, message: copy.fillRatioWarn }}
              />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.extraLoad}
                unit="kg/m"
                value={extraLoadKgM}
                onChange={(v) => setField('extraLoadKgM', v)}
                step={5}
                min={0}
                rangeHint={{ min: 15, max: 50, message: copy.extraLoadWarn }}
              />
              <NumberField
                label={locale === 'en' ? 'Construction / maintenance live load' : '施工检修均布活荷载'}
                unit="kg/m"
                value={liveLoadKgM}
                onChange={(v) => setField('liveLoadKgM', v)}
                step={10}
                min={0}
                help={
                  locale === 'en'
                    ? 'Design load = 1.3 × (cable + accessory) + 1.5 × live load (GB 55001-2021); 50 kg/m ≈ 0.5 kN/m'
                    : '设计荷载 = 1.3×(电缆+附件) + 1.5×活荷载（GB 55001-2021）；50 kg/m ≈ 0.5 kN/m'
                }
                rangeHint={{ min: 0, max: 100, message: locale === 'en' ? 'Typically 0–1.0 kN/m (0–100 kg/m)' : '常规 0～1.0 kN/m（0～100 kg/m）' }}
              />
              <NumberField
                label={copy.maxTrayLoad}
                unit="kg/m"
                value={maxTrayLoadKgM}
                onChange={(v) => setField('maxTrayLoadKgM', v)}
                step={10}
                min={10}
                rangeHint={{ min: 80, max: 250, message: copy.maxTrayLoadWarn }}
              />
            </div>
            <div className="calc-group-label">{copy.spanGroup}</div>
            <div className="calc-row-3col">
              <NumberField
                label={copy.supportSpanM}
                unit="m"
                value={supportSpanM}
                onChange={(v) => setField('supportSpanM', v)}
                step={0.1}
                min={0.2}
              />
              <NumberField
                label={copy.iCm4}
                unit="cm⁴"
                help={copy.iCm4Help}
                value={iCm4}
                onChange={(v) => setField('iCm4', v)}
                step={5}
                min={1}
              />
              <NumberField label={copy.eGpa} unit="GPa" value={eGpa} onChange={(v) => setField('eGpa', v)} step={1} min={10} />
            </div>
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.bundleArea} value="—" unit="mm²" />
              <ResultRow label={copy.recommendedWidth} value="—" unit="mm" />
              <ResultRow label={copy.actualFillRatio} value="—" unit="%" />
              <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
            </>
          ) : result.empty ? (
            <>
              <ResultRow label={copy.totalCount} value="0" unit={copy.countUnit} />
              <ResultRow label={copy.bundleArea} value="0" unit="mm²" />
              <ResultRow label={copy.recommendedWidth} value="—" unit="mm" />
              <ResultMessage tone="warn">{copy.emptyMsg}</ResultMessage>
            </>
          ) : (
            <>
              {result.deflectionMm !== null ? (
                <ResultRow
                  label={copy.deflection}
                  value={result.deflectionMm.toFixed(2)}
                  unit="mm"
                  tone={result.deflOk ? 'good' : 'bad'}
                />
              ) : null}
              {result.deflOk !== null ? (
                <ResultRow
                  label={copy.deflCheck}
                  value={result.deflOk ? (locale === 'zh' ? '满足' : 'Pass') : locale === 'zh' ? '不满足' : 'Fail'}
                  tone={result.deflOk ? 'good' : 'bad'}
                />
              ) : null}
              <div className="calc-diagram-wrap">
                <UtilizationBarGroup
                  title={copy.chartTitle}
                  items={[
                    {
                      label: copy.chartFillLabel,
                      ratioPct: result.actualFillRatio,
                      detail: `${result.actualFillRatio.toFixed(1)}% / ${fillRatio}%`,
                      limitPct: fillRatio,
                    },
                    {
                      label: copy.chartHeightLabel,
                      ratioPct: (result.stackHeight / trayHeight) * 100,
                      detail: `${result.stackHeight.toFixed(1)} / ${trayHeight} mm`,
                      limitPct: 100,
                    },
                    {
                      label: copy.chartLoadLabel,
                      ratioPct: (result.totalWeightKgM / maxTrayLoadKgM) * 100,
                      detail: `${result.totalWeightKgM.toFixed(1)} / ${maxTrayLoadKgM} kg/m`,
                      limitPct: 100,
                    },
                  ]}
                />
              </div>
              <ResultRow label={copy.totalCount} value={String(result.totalCount)} unit={copy.countUnit} />
              <ResultRow label={copy.bundleArea} value={result.bundleArea.toFixed(0)} unit="mm²" />
              <ResultRow label={copy.requiredArea} value={result.requiredArea.toFixed(0)} unit="mm²" />
              <ResultRow label={copy.requiredWidth} value={result.requiredWidth.toFixed(0)} unit="mm" />
              <ResultRow
                label={copy.recommendedWidth}
                value={String(result.recommendedWidth)}
                unit="mm"
                tone={result.fillOk && result.heightOk ? 'good' : 'bad'}
              />
              <ResultRow
                label={copy.actualFillRatio}
                value={result.actualFillRatio.toFixed(1)}
                unit="%"
                tone={result.fillOk ? 'good' : 'bad'}
              />
              <ResultRow label={copy.estLayers} value={String(result.estLayers)} unit={copy.layerUnit} />
              <ResultRow
                label={copy.stackHeight}
                value={result.stackHeight.toFixed(1)}
                unit="mm"
                tone={result.heightOk ? 'default' : 'warn'}
              />
              <ResultRow label={copy.spareArea} value={result.spareArea.toFixed(0)} unit="mm²" />
              <ResultRow label={copy.cableWeightOnly} value={result.cableWeightKgM.toFixed(1)} unit="kg/m" />
              <ResultRow
                label={copy.totalWeight}
                value={`${result.totalWeightKgM.toFixed(1)} kg/m (${result.totalWeightKnM.toFixed(2)} kN/m)`}
              />
              <ResultRow
                label={copy.loadCheck}
                value={result.loadOk ? copy.pass : copy.fail}
                tone={result.loadOk ? 'good' : 'bad'}
              />
              {result.exceedsMaxWidth ? <ResultMessage tone="bad">{copy.exceedsWidthMsg}</ResultMessage> : null}
              {!result.heightOk ? <ResultMessage tone="warn">{copy.heightWarnMsg(result.stackHeight.toFixed(1), trayHeight)}</ResultMessage> : null}
              {!result.loadOk ? <ResultMessage tone="bad">{copy.loadFailMsg(result.totalWeightKgM.toFixed(1), maxTrayLoadKgM)}</ResultMessage> : null}
              {cableType === 'power' && fillRatio > 40 ? <ResultMessage tone="warn">{copy.powerLimitWarn}</ResultMessage> : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}

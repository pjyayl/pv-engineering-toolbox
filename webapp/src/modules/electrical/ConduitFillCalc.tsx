import React, { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import ConduitCrossSectionDiagram from '../../components/visuals/ConduitCrossSectionDiagram';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

interface ConduitSize {
  nom: number;
  id: number;
  labelPrefix: string;
}

const CONDUIT_SERIES: Record<'pvc-od' | 'steel-sc' | 'direct-id', ConduitSize[]> = {
  'pvc-od': [
    { nom: 16, id: 13.0, labelPrefix: 'PVC DN16' },
    { nom: 20, id: 16.4, labelPrefix: 'PVC DN20' },
    { nom: 25, id: 21.0, labelPrefix: 'PVC DN25' },
    { nom: 32, id: 27.6, labelPrefix: 'PVC DN32' },
    { nom: 40, id: 35.0, labelPrefix: 'PVC DN40' },
    { nom: 50, id: 44.0, labelPrefix: 'PVC DN50' },
    { nom: 63, id: 56.0, labelPrefix: 'PVC DN63' },
    { nom: 75, id: 67.8, labelPrefix: 'PVC DN75' },
    { nom: 90, id: 81.4, labelPrefix: 'PVC DN90' },
    { nom: 110, id: 100.0, labelPrefix: 'PVC DN110' },
  ],
  'steel-sc': [
    { nom: 15, id: 15.8, labelPrefix: 'SC15' },
    { nom: 20, id: 21.3, labelPrefix: 'SC20' },
    { nom: 25, id: 27.3, labelPrefix: 'SC25' },
    { nom: 32, id: 35.8, labelPrefix: 'SC32' },
    { nom: 40, id: 41.0, labelPrefix: 'SC40' },
    { nom: 50, id: 53.0, labelPrefix: 'SC50' },
    { nom: 65, id: 68.0, labelPrefix: 'SC65' },
    { nom: 80, id: 80.5, labelPrefix: 'SC80' },
    { nom: 100, id: 106.0, labelPrefix: 'SC100' },
  ],
  'direct-id': [
    { nom: 16, id: 16, labelPrefix: 'φ16' },
    { nom: 20, id: 20, labelPrefix: 'φ20' },
    { nom: 25, id: 25, labelPrefix: 'φ25' },
    { nom: 32, id: 32, labelPrefix: 'φ32' },
    { nom: 40, id: 40, labelPrefix: 'φ40' },
    { nom: 50, id: 50, labelPrefix: 'φ50' },
    { nom: 63, id: 63, labelPrefix: 'φ63' },
    { nom: 75, id: 75, labelPrefix: 'φ75' },
    { nom: 90, id: 90, labelPrefix: 'φ90' },
    { nom: 110, id: 110, labelPrefix: 'φ110' },
  ],
};

const STANDARD_TRUNKING_HEIGHTS = [15, 20, 25, 30, 40, 50, 60, 80, 100, 120, 150, 200];

interface WirePreset {
  id: string;
  labelZh: string;
  labelEn: string;
  od: number;
  insulatedArea: number;
}

const WIRE_PRESETS: WirePreset[] = [
  { id: 'pv4', labelZh: '+ PV1-F 4mm² (φ5.5)', labelEn: '+ PV1-F 4mm² (OD 5.5)', od: 5.5, insulatedArea: 23.8 },
  { id: 'pv6', labelZh: '+ PV1-F 6mm² (φ6.2)', labelEn: '+ PV1-F 6mm² (OD 6.2)', od: 6.2, insulatedArea: 30.2 },
  { id: 'pv10', labelZh: '+ PV1-F 10mm² (φ7.4)', labelEn: '+ PV1-F 10mm² (OD 7.4)', od: 7.4, insulatedArea: 43.0 },
  { id: 'bv15', labelZh: '+ BV 1.5mm² (φ3.1)', labelEn: '+ BV 1.5mm² (OD 3.1)', od: 3.1, insulatedArea: 7.5 },
  { id: 'bv25', labelZh: '+ BV 2.5mm² (φ3.6)', labelEn: '+ BV 2.5mm² (OD 3.6)', od: 3.6, insulatedArea: 10.2 },
  { id: 'bv4', labelZh: '+ BV 4mm² (φ4.2)', labelEn: '+ BV 4mm² (OD 4.2)', od: 4.2, insulatedArea: 13.9 },
  { id: 'bv6', labelZh: '+ BV 6mm² (φ4.9)', labelEn: '+ BV 6mm² (OD 4.9)', od: 4.9, insulatedArea: 18.9 },
  { id: 'yjv16', labelZh: '+ YJV 4×16 (φ21.5)', labelEn: '+ YJV 4×16 (OD 21.5)', od: 21.5, insulatedArea: 363.1 },
  { id: 'yjv25', labelZh: '+ YJV 4×25 (φ25.5)', labelEn: '+ YJV 4×25 (OD 25.5)', od: 25.5, insulatedArea: 510.7 },
  { id: 'yjv35', labelZh: '+ YJV 4×35 (φ28.5)', labelEn: '+ YJV 4×35 (OD 28.5)', od: 28.5, insulatedArea: 637.9 },
];

interface WireGroup {
  value: number;
  count: number;
}

const DEFAULTS = {
  inputMode: 'section' as 'section' | 'od',
  groups: [
    { value: 10.2, count: 3 },
    { value: 0, count: 0 },
  ] as WireGroup[],
  fillRatio: 30,
  conduitType: 'round' as 'round' | 'trunking',
  conduitSpec: 'direct-id' as 'pvc-od' | 'steel-sc' | 'direct-id',
  trunkingWidth: 100,
};

const COPY = {
  zh: {
    title: '多规格电线穿管/线槽管径计算',
    description:
      '支持按电线外径或按截面积累加多种规格电线总截面，按 PVC 公称外径（扣减壁厚）、焊接钢管 SC 内径或直接内径校核管径，超限时自动给出多管分穿建议。',
    note: '管槽占用率上限按现行电气设计规范取值：PVC 线管常用 30%～40%，钢管 25%～35%；工程精确穿管校核建议切换至“按外径 (mm)”模式输入含绝缘外径（如 PV1-F 4mm² 外径约 5.5 mm），并选用对应管材壁厚系列。',
    inputModeLabel: '参数输入方式',
    modeSection: '按截面积 (mm²)',
    modeOd: '按电线外径 (mm)',
    presetsLabel: '一键添加常用光伏/布线/电力电缆（含绝缘外径）',
    groupSection: (n: number) => `规格${n} 截面积`,
    groupOd: (n: number) => `规格${n} 含绝缘外径`,
    groupCount: (n: number) => `规格${n} 根数`,
    unitCount: '根',
    addRow: '+ 添加电线规格',
    removeRow: '删除',
    fillRatio: '允许管槽占用率',
    fillRatioWarn: '常用穿管占用率上限为 25%～40%（PVC 管 ≤40%，钢管 ≤35%）',
    conduitType: '管槽类型',
    conduitTypeRound: '圆形线管（PVC/钢管）',
    conduitTypeTrunking: '矩形线槽（已知宽度，求高度）',
    conduitSpec: '圆形线管规格系列（内径计算基准）',
    specPvcOd: 'PVC 穿线管公称外径 DN（自动扣减壁厚得内径）',
    specSteelSc: '焊接钢管 SC / 水煤气管（按标准内径）',
    specDirectId: '直接按管内径匹配（16～110 mm）',
    trunkingWidth: '线槽宽度',
    totalArea: '电线总截面积',
    requiredArea: '所需管槽截面积',
    requiredDiameter: '所需最小管内径',
    recommendedDiameter: '推荐标准线管规格',
    splitConduitRec: '多管分穿建议方案',
    requiredHeight: '理论所需线槽高度',
    recommendedHeight: '推荐标准线槽高度',
    actualFillRatio: '实际占用率',
    kpiDiam: '推荐管径',
    kpiHeight: '推荐线槽高度',
    kpiFill: '实际占用率',
    kpiArea: '电线总截面积',
    limitShort: '上限',
    invalidMsg: '请检查输入：电线规格与根数须 ≥ 0，占用率须在 (0, 100] 之间，线槽宽度须 > 0。',
    emptyMsg: '请输入至少一组大于 0 的电线规格和根数（或点击上方常用线缆预设）。',
    exceedsMaxMsg: (splitText: string) =>
      `单管所需内径已超过当前管材系列最大规格，建议分设多根平行穿线管（推荐：${splitText}）或改用电缆桥架/线槽。`,
    trunkingExceedsMsg: '所需线槽高度已超过 200 mm 常规规格，建议加宽线槽或分槽敷设。',
  },
  en: {
    title: 'Multi-size Conduit / Raceway Fill',
    description:
      'Sums wire areas by cross-section or outer diameter across multiple gauges, sizes round conduit via PVC nominal OD (wall-deducted), SC steel ID, or direct ID, and recommends parallel conduit splits when single conduit capacity is exceeded.',
    note: 'Typical fill caps: PVC conduit 30%–40%, steel conduit 25%–35%. For accurate sizing, switch to "By Outer Diameter (mm)" with insulated OD (e.g. PV1-F 4mm² ≈ 5.5 mm) and select the actual conduit wall series.',
    inputModeLabel: 'Input mode',
    modeSection: 'By Area (mm²)',
    modeOd: 'By Outer Diameter (mm)',
    presetsLabel: 'Quick-add common PV / building / power cables (insulated OD)',
    groupSection: (n: number) => `Gauge ${n} area`,
    groupOd: (n: number) => `Gauge ${n} outer diameter`,
    groupCount: (n: number) => `Gauge ${n} count`,
    unitCount: 'wires',
    addRow: '+ Add wire gauge',
    removeRow: 'Remove',
    fillRatio: 'Allowed conduit/raceway fill ratio',
    fillRatioWarn: 'Recommended conduit fill cap is typically 25%–40% (PVC ≤40%, steel ≤35%)',
    conduitType: 'Conduit/raceway type',
    conduitTypeRound: 'Round conduit (PVC/steel)',
    conduitTypeTrunking: 'Rectangular raceway (known width, solve height)',
    conduitSpec: 'Round conduit inner-diameter basis',
    specPvcOd: 'PVC nominal OD DN (auto-deducts wall thickness)',
    specSteelSc: 'Steel conduit SC (standard inner diameter)',
    specDirectId: 'Direct inner diameter match (16–110 mm)',
    trunkingWidth: 'Raceway width',
    totalArea: 'Total wire cross-section area',
    requiredArea: 'Required conduit/raceway area',
    requiredDiameter: 'Min required inner diameter',
    recommendedDiameter: 'Recommended standard conduit',
    splitConduitRec: 'Parallel conduit split suggestion',
    requiredHeight: 'Theoretical raceway height',
    recommendedHeight: 'Recommended standard height',
    actualFillRatio: 'Actual fill ratio',
    kpiDiam: 'Rec. Conduit',
    kpiHeight: 'Std. Height',
    kpiFill: 'Actual Fill',
    kpiArea: 'Wire Area',
    limitShort: 'Limit',
    invalidMsg: 'Invalid inputs: wire values & counts must be ≥ 0, fill ratio in (0, 100], and raceway width > 0.',
    emptyMsg: 'Enter at least one wire gauge with count > 0, or click a quick-add PV wire preset above.',
    exceedsMaxMsg: (splitText: string) =>
      `Required inner diameter exceeds the largest single conduit in this series — split across parallel conduits (${splitText}) or switch to cable tray/raceway.`,
    trunkingExceedsMsg: 'Required raceway height exceeds 200 mm — increase raceway width or split into parallel raceways.',
  },
};

export default function ConduitFillCalc() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, setState, reset } = useCalcState('conduit-fill', DEFAULTS);
  const { inputMode, groups, fillRatio, conduitType, conduitSpec, trunkingWidth } = state;

  const switchInputMode = (nextMode: 'section' | 'od') => {
    if (nextMode === inputMode) return;
    setState((prev) => ({
      ...prev,
      inputMode: nextMode,
      groups: prev.groups.map((g) => {
        if (!Number.isFinite(g.value) || g.value <= 0) return g;
        if (nextMode === 'od') {
          const od = Math.sqrt((4 * g.value) / Math.PI);
          return { ...g, value: Number(od.toFixed(2)) };
        }
        const area = Math.PI * Math.pow(g.value / 2, 2);
        return { ...g, value: Number(area.toFixed(1)) };
      }),
    }));
  };

  const updateGroup = (idx: number, key: keyof WireGroup, value: number) => {
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g, i) => (i === idx ? { ...g, [key]: value } : g)),
    }));
  };

  const addGroup = () => {
    setState((prev) => ({
      ...prev,
      groups: [...prev.groups, { value: 0, count: 0 }],
    }));
  };

  const removeGroup = (idx: number) => {
    setState((prev) => ({
      ...prev,
      groups: prev.groups.length <= 1 ? prev.groups : prev.groups.filter((_, i) => i !== idx),
    }));
  };

  const applyPreset = (p: WirePreset) => {
    const val = inputMode === 'od' ? p.od : p.insulatedArea;
    setState((prev) => {
      const emptyIdx = prev.groups.findIndex((g) => g.value <= 0 || g.count <= 0);
      const nextGroups =
        emptyIdx >= 0
          ? prev.groups.map((g, i) => (i === emptyIdx ? { value: val, count: 2 } : g))
          : [...prev.groups, { value: val, count: 2 }];
      return { ...prev, groups: nextGroups };
    });
  };

  const result = useMemo(() => {
    const groupsValid = groups.every((g) => Number.isFinite(g.value) && Number.isFinite(g.count) && g.value >= 0 && g.count >= 0);
    const valid =
      groupsValid &&
      Number.isFinite(fillRatio) &&
      fillRatio > 0 &&
      fillRatio <= 40 &&
      (conduitType === 'round' || (Number.isFinite(trunkingWidth) && trunkingWidth > 0));

    if (!valid) {
      return { valid: false as const };
    }

    const totalArea = groups.reduce((sum, g) => {
      const singleArea = inputMode === 'section' ? g.value : Math.PI * Math.pow(g.value / 2, 2);
      return sum + singleArea * g.count;
    }, 0);

    if (totalArea <= 0) {
      return {
        valid: true as const,
        empty: true as const,
        totalArea: 0,
        requiredArea: 0,
        requiredDiameter: 0,
        recommendedNom: 0,
        recommendedId: 0,
        recommendedLabel: '—',
        splitSuggestion: '',
        requiredHeight: 0,
        recommendedHeight: 0,
        actualFillRatio: 0,
        exceedsMax: false,
      };
    }

    const requiredArea = totalArea / (fillRatio / 100);

    if (conduitType === 'round') {
      const series = CONDUIT_SERIES[conduitSpec] ?? CONDUIT_SERIES['direct-id'];
      const requiredDiameter = Math.sqrt((4 * requiredArea) / Math.PI);
      const largest = series[series.length - 1];
      const exceedsMax = requiredDiameter > largest.id;
      const picked = series.find((c) => c.id >= requiredDiameter) ?? largest;
      const recommendedArea = (Math.PI / 4) * picked.id * picked.id;
      const actualFillRatio = (totalArea / recommendedArea) * 100;
      const recommendedLabel =
        conduitSpec === 'direct-id' ? `${picked.nom} mm` : `${picked.labelPrefix} (ID ${picked.id} mm)`;

      let splitSuggestion = '';
      if (exceedsMax) {
        for (let n = 2; n <= 12; n++) {
          const perConduitReqArea = requiredArea / n;
          const match = series.find((c) => (Math.PI / 4) * c.id * c.id >= perConduitReqArea);
          if (match) {
            splitSuggestion = `${n} × ${match.labelPrefix} (ID ${match.id} mm)`;
            break;
          }
        }
        if (!splitSuggestion) {
          const nNeed = Math.ceil(requiredArea / ((Math.PI / 4) * largest.id * largest.id));
          splitSuggestion = `${nNeed} × ${largest.labelPrefix} (ID ${largest.id} mm)`;
        }
      }

      return {
        valid: true as const,
        empty: false as const,
        totalArea,
        requiredArea,
        requiredDiameter,
        recommendedNom: picked.nom,
        recommendedId: picked.id,
        recommendedLabel,
        splitSuggestion,
        requiredHeight: 0,
        recommendedHeight: 0,
        actualFillRatio,
        exceedsMax,
      };
    } else {
      const requiredHeight = requiredArea / trunkingWidth;
      const maxH = STANDARD_TRUNKING_HEIGHTS[STANDARD_TRUNKING_HEIGHTS.length - 1];
      const exceedsMax = requiredHeight > maxH;
      const recommendedHeight = STANDARD_TRUNKING_HEIGHTS.find((h) => h >= requiredHeight) ?? maxH;
      const actualFillRatio = (totalArea / (trunkingWidth * recommendedHeight)) * 100;
      return {
        valid: true as const,
        empty: false as const,
        totalArea,
        requiredArea,
        requiredDiameter: 0,
        recommendedNom: 0,
        recommendedId: 0,
        recommendedLabel: '',
        splitSuggestion: '',
        requiredHeight,
        recommendedHeight,
        actualFillRatio,
        exceedsMax,
      };
    }
  }, [groups, inputMode, fillRatio, conduitType, conduitSpec, trunkingWidth]);

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        {
          label: conduitType === 'round' ? copy.kpiDiam : copy.kpiHeight,
          value: result.empty ? '—' : conduitType === 'round' ? `φ${result.recommendedNom}` : String(result.recommendedHeight),
          unit: result.empty ? undefined : 'mm',
          tone: result.empty ? 'default' : result.exceedsMax ? 'bad' : 'good',
        },
        {
          label: copy.kpiFill,
          value: result.actualFillRatio.toFixed(1),
          unit: '%',
          tone: result.empty ? 'default' : result.actualFillRatio <= fillRatio ? 'good' : 'bad',
        },
        { label: copy.kpiArea, value: result.totalArea.toFixed(1), unit: 'mm²' },
      ]
    : undefined;

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.inputModeLabel}</div>
            <div className="segmented-control mb-sm">
              <button
                type="button"
                className={`segmented-btn${inputMode === 'section' ? ' active' : ''}`}
                onClick={() => switchInputMode('section')}
              >
                {copy.modeSection}
              </button>
              <button
                type="button"
                className={`segmented-btn${inputMode === 'od' ? ' active' : ''}`}
                onClick={() => switchInputMode('od')}
              >
                {copy.modeOd}
              </button>
            </div>
            <div className="calc-group-label">{copy.presetsLabel}</div>
            <div className="preset-bar">
              {WIRE_PRESETS.map((p) => (
                <button key={p.id} type="button" className="preset-btn" onClick={() => applyPreset(p)}>
                  {locale === 'zh' ? p.labelZh : p.labelEn}
                </button>
              ))}
            </div>
            {groups.map((g, i) => (
              <div key={i} className="conduit-wire-row">
                <div className="conduit-wire-col">
                  <NumberField
                    label={inputMode === 'section' ? copy.groupSection(i + 1) : copy.groupOd(i + 1)}
                    unit={inputMode === 'section' ? 'mm²' : 'mm'}
                    value={g.value}
                    onChange={(v) => updateGroup(i, 'value', v)}
                    step={inputMode === 'section' ? 0.5 : 0.1}
                    min={0}
                  />
                </div>
                <div className="conduit-wire-col">
                  <NumberField
                    label={copy.groupCount(i + 1)}
                    unit={copy.unitCount}
                    value={g.count}
                    onChange={(v) => updateGroup(i, 'count', v)}
                    step={1}
                    min={0}
                  />
                </div>
                {groups.length > 1 ? (
                  <button type="button" className="calc-remove-btn" onClick={() => removeGroup(i)} title={copy.removeRow}>
                    {copy.removeRow}
                  </button>
                ) : null}
              </div>
            ))}
            <button type="button" className="calc-action-btn" onClick={addGroup}>
              {copy.addRow}
            </button>
            <NumberField
              label={copy.fillRatio}
              unit="%"
              value={fillRatio}
              onChange={(v) => setField('fillRatio', v)}
              step={1}
              min={5}
              max={40}
              rangeHint={{ min: 25, max: 40, message: copy.fillRatioWarn }}
            />
            <SelectField
              label={copy.conduitType}
              value={conduitType}
              onChange={(v) => setField('conduitType', v as 'round' | 'trunking')}
              options={[
                { value: 'round', label: copy.conduitTypeRound },
                { value: 'trunking', label: copy.conduitTypeTrunking },
              ]}
            />
            {conduitType === 'round' ? (
              <SelectField
                label={copy.conduitSpec}
                value={conduitSpec}
                onChange={(v) => setField('conduitSpec', v as 'pvc-od' | 'steel-sc' | 'direct-id')}
                options={[
                  { value: 'direct-id', label: copy.specDirectId },
                  { value: 'pvc-od', label: copy.specPvcOd },
                  { value: 'steel-sc', label: copy.specSteelSc },
                ]}
              />
            ) : (
              <NumberField
                label={copy.trunkingWidth}
                unit="mm"
                value={trunkingWidth}
                onChange={(v) => setField('trunkingWidth', v)}
                step={10}
                min={10}
              />
            )}
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.totalArea} value="—" unit="mm²" />
              <ResultRow label={copy.requiredArea} value="—" unit="mm²" />
              <ResultRow label={copy.actualFillRatio} value="—" unit="%" />
              <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
            </>
          ) : result.empty ? (
            <>
              <ResultRow label={copy.totalArea} value="0.0" unit="mm²" />
              <ResultRow label={copy.requiredArea} value="0.0" unit="mm²" />
              <ResultRow label={conduitType === 'round' ? copy.recommendedDiameter : copy.recommendedHeight} value="—" unit="mm" />
              <ResultRow label={copy.actualFillRatio} value="0.0" unit="%" />
              <ResultMessage tone="warn">{copy.emptyMsg}</ResultMessage>
            </>
          ) : (
            <>
              <div className="calc-diagram-wrap">
                <ConduitCrossSectionDiagram
                  mode={conduitType}
                  fillRatioPct={result.actualFillRatio}
                  allowedFillPct={fillRatio}
                  diameterMm={result.recommendedId}
                  widthMm={trunkingWidth}
                  heightMm={result.recommendedHeight}
                  wires={groups.map((g) => ({ size: g.value, count: g.count }))}
                  labels={{ fillLabel: copy.actualFillRatio, limitLabel: copy.limitShort }}
                />
              </div>
              <ResultRow label={copy.totalArea} value={result.totalArea.toFixed(1)} unit="mm²" />
              <ResultRow label={copy.requiredArea} value={result.requiredArea.toFixed(1)} unit="mm²" />
              {conduitType === 'round' ? (
                <>
                  <ResultRow label={copy.requiredDiameter} value={result.requiredDiameter.toFixed(1)} unit="mm" />
                  <ResultRow
                    label={copy.recommendedDiameter}
                    value={result.recommendedLabel}
                    tone={result.exceedsMax ? 'bad' : 'good'}
                  />
                  {result.exceedsMax && result.splitSuggestion ? (
                    <ResultRow label={copy.splitConduitRec} value={result.splitSuggestion} tone="warn" />
                  ) : null}
                </>
              ) : (
                <>
                  <ResultRow label={copy.requiredHeight} value={result.requiredHeight.toFixed(1)} unit="mm" />
                  <ResultRow
                    label={copy.recommendedHeight}
                    value={String(result.recommendedHeight)}
                    unit="mm"
                    tone={result.exceedsMax ? 'bad' : 'good'}
                  />
                </>
              )}
              <ResultRow
                label={copy.actualFillRatio}
                value={result.actualFillRatio.toFixed(1)}
                unit="%"
                tone={result.actualFillRatio <= fillRatio ? 'good' : 'bad'}
              />
              {result.exceedsMax ? (
                <ResultMessage tone="bad">
                  {conduitType === 'round' ? copy.exceedsMaxMsg(result.splitSuggestion) : copy.trunkingExceedsMsg}
                </ResultMessage>
              ) : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}

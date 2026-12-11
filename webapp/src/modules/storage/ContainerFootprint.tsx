import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const CONTAINER_PRESETS = [
  { id: '20ft', zh: '20 尺柜（≈1.0 MWh）', en: '20ft (≈1.0 MWh)', length: 6.06, width: 2.44, height: 2.59, cap: 1000 },
  { id: '40ft', zh: '40 尺柜（≈2.0 MWh）', en: '40ft (≈2.0 MWh)', length: 12.19, width: 2.44, height: 2.59, cap: 2000 },
  { id: '40hq', zh: '40 尺高柜（≈2.5 MWh）', en: '40ft HC (≈2.5 MWh)', length: 12.19, width: 2.44, height: 2.89, cap: 2500 },
] as const;

const DEFAULTS = {
  preset: '40ft' as string,
  capacityKwh: 6000,
  gapM: 1.5,
  roadM: 4,
  doubleRow: 'single' as string,
};

const COPY = {
  zh: {
    title: '储能集装箱数量与占地',
    description:
      '按总容量选集装箱规格与台数，计入防火间距与检修道路，估算设备区占地与总平布置边界。用于工商业/电网侧储能电站的总平方案。',
    note: '单柜容量为含电池舱的典型值（2.0 MWh/40 尺为当前主流液冷柜）；间距含防火与散热通道，实际须按 GB 51048 与厂家布置手册复核，并另计升压舱/PCS 舱与消防设施占地。',
    groupCab: '集装箱选型',
    groupLayout: '总平参数',
    preset: '集装箱规格',
    capacity: '系统总容量',
    gap: '柜间净距（防火/散热）',
    road: '环形检修道路宽',
    layout: '布置方式',
    singleRow: '单排布置',
    doubleRow: '双排背靠背',
    unitCount: '所需集装箱台数',
    installedCap: '实际装机容量',
    equipLength: '设备区长度（含间距）',
    equipWidth: '设备区宽度（含道路）',
    footprint: '总占地面积',
    density: '单位容量占地',
    okMsg: (n: string, a: string) => `共 ${n} 台集装箱，总占地约 ${a} m²（仅设备区，不含升压与消防设施）。`,
    invalidMsg: '请输入有效值：总容量 > 0、柜间净距 ≥ 0、道路宽 ≥ 0。',
    kpiCount: '集装箱台数',
    kpiArea: '设备区占地',
    kpiDensity: '占地指标',
  },
  en: {
    title: 'ESS Container Count & Footprint',
    description:
      'Chooses container size/count from total capacity and estimates the equipment-area footprint including fire spacing and access roads. For C&I / grid-scale ESS site planning.',
    note: 'Per-container capacity is a typical battery-only figure (2.0 MWh per 40ft liquid-cooled cabinet is the current mainstream); spacing covers fire/thermal access — verify against GB 51048 and manufacturer layouts, and add transformer/PCS/fire-facility land separately.',
    groupCab: 'Container selection',
    groupLayout: 'Site layout',
    preset: 'Container size',
    capacity: 'Total system capacity',
    gap: 'Inter-container gap (fire/cooling)',
    road: 'Perimeter road width',
    layout: 'Layout',
    singleRow: 'Single row',
    doubleRow: 'Double row, back-to-back',
    unitCount: 'Containers required',
    installedCap: 'Installed capacity',
    equipLength: 'Equipment length (incl. gaps)',
    equipWidth: 'Equipment width (incl. roads)',
    footprint: 'Total footprint',
    density: 'Land per MWh',
    okMsg: (n: string, a: string) => `${n} container(s), ≈${a} m² equipment-area footprint (excl. transformer/fire facilities).`,
    invalidMsg: 'Enter valid values: total capacity > 0, gap ≥ 0, road width ≥ 0.',
    kpiCount: 'Containers',
    kpiArea: 'Footprint',
    kpiDensity: 'Land Intensity',
  },
};

export interface ContainerParams {
  lengthM: number;
  widthM: number;
  capacityPerUnit: number;
  totalCapacityKwh: number;
  gapM: number;
  roadM: number;
  doubleRow: boolean;
}

/** 集装箱数量与占地（纯函数） */
export function computeContainerFootprint(p: ContainerParams) {
  const { lengthM, widthM, capacityPerUnit, totalCapacityKwh, gapM, roadM, doubleRow } = p;
  const valid =
    Number.isFinite(lengthM) && lengthM > 0 &&
    Number.isFinite(widthM) && widthM > 0 &&
    Number.isFinite(capacityPerUnit) && capacityPerUnit > 0 &&
    Number.isFinite(totalCapacityKwh) && totalCapacityKwh > 0 &&
    Number.isFinite(gapM) && gapM >= 0 &&
    Number.isFinite(roadM) && roadM >= 0;
  if (!valid) return null;

  const count = Math.max(1, Math.ceil(totalCapacityKwh / capacityPerUnit));
  const installedCap = count * capacityPerUnit;
  const rows = doubleRow ? 2 : 1;
  const perRow = Math.ceil(count / rows);
  const equipLength = perRow * lengthM + Math.max(0, perRow - 1) * gapM;
  const equipWidthSingle = widthM;
  const equipWidthDouble = 2 * widthM + gapM;
  const equipWidthCore = doubleRow ? equipWidthDouble : equipWidthSingle;
  const equipWidth = equipWidthCore + 2 * roadM;
  const footprint = equipLength * equipWidth;
  const density = installedCap > 0 ? footprint / (installedCap / 1000) : 0;

  return { count, installedCap, rows, perRow, equipLength, equipWidth, footprint, density };
}

export default function ContainerFootprint() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('container-footprint', DEFAULTS);
  const { preset, capacityKwh, gapM, roadM, doubleRow } = state;

  const spec = CONTAINER_PRESETS.find((c) => c.id === preset) ?? CONTAINER_PRESETS[1];
  const isDouble = doubleRow === 'double';

  const result = useMemo(
    () =>
      computeContainerFootprint({
        lengthM: spec.length,
        widthM: spec.width,
        capacityPerUnit: spec.cap,
        totalCapacityKwh: capacityKwh,
        gapM,
        roadM,
        doubleRow: isDouble,
      }),
    [spec, capacityKwh, gapM, roadM, isDouble],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiCount, value: String(result.count), unit: locale === 'en' ? 'unit(s)' : '台', tone: 'good' },
        { label: copy.kpiArea, value: Math.round(result.footprint).toLocaleString(), unit: 'm²', tone: 'good' },
        { label: copy.kpiDensity, value: result.density.toFixed(1), unit: locale === 'en' ? 'm²/MWh' : 'm²/MWh' },
      ]
    : [{ label: copy.kpiCount, value: '—', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupCab}</div>
            <SelectField
              label={copy.preset}
              value={preset}
              onChange={(v) => setField('preset', v)}
              options={CONTAINER_PRESETS.map((c) => ({ value: c.id, label: locale === 'en' ? c.en : c.zh }))}
            />
            <NumberField label={copy.capacity} unit="kWh" value={capacityKwh} onChange={(v) => setField('capacityKwh', v)} step={500} min={1} />
            <div className="calc-group-label">{copy.groupLayout}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.gap} unit="m" value={gapM} onChange={(v) => setField('gapM', v)} step={0.5} min={0} max={10} />
              <NumberField label={copy.road} unit="m" value={roadM} onChange={(v) => setField('roadM', v)} step={0.5} min={0} max={12} />
            </div>
            <SelectField
              label={copy.layout}
              value={isDouble ? 'double' : 'single'}
              onChange={(v) => setField('doubleRow', v)}
              options={[
                { value: 'single', label: copy.singleRow },
                { value: 'double', label: copy.doubleRow },
              ]}
            />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.unitCount} value={String(result.count)} unit={locale === 'en' ? 'unit(s)' : '台'} tone="good" />
              <ResultRow label={copy.installedCap} value={Math.round(result.installedCap).toLocaleString()} unit="kWh" />
              <ResultRow label={copy.equipLength} value={result.equipLength.toFixed(1)} unit="m" />
              <ResultRow label={copy.equipWidth} value={result.equipWidth.toFixed(1)} unit="m" />
              <ResultRow label={copy.footprint} value={Math.round(result.footprint).toLocaleString()} unit="m²" tone="good" />
              <ResultRow label={copy.density} value={result.density.toFixed(1)} unit={locale === 'en' ? 'm²/MWh' : 'm²/MWh'} />
              <ResultMessage tone="good">{copy.okMsg(String(result.count), Math.round(result.footprint).toLocaleString())}</ResultMessage>
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}

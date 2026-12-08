import React, { useEffect, useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, PullValueButton } from '../../components/fields';
import { useSharedValues } from '../../state/sharedValues';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const MODULE_PRESETS = [
  { id: '182-72', cellW: 182, cellH: 91, cellCount: 144, moduleW: 1134, moduleH: 2278, power: 550, massKg: 28.5, pcsPerContainer: 620, zh: '182-72 (2278×1134, 550W)', en: '182-72 (2278×1134, 550W)' },
  { id: '182-54', cellW: 182, cellH: 91, cellCount: 108, moduleW: 1134, moduleH: 1722, power: 430, massKg: 21.5, pcsPerContainer: 936, zh: '182-54 (1722×1134, 430W)', en: '182-54 (1722×1134, 430W)' },
  { id: '210-66', cellW: 210, cellH: 105, cellCount: 132, moduleW: 1303, moduleH: 2384, power: 660, massKg: 34.4, pcsPerContainer: 527, zh: '210-66 (2384×1303, 660W)', en: '210-66 (2384×1303, 660W)' },
  { id: '210r-66', cellW: 182.2, cellH: 105, cellCount: 132, moduleW: 1134, moduleH: 2382, power: 610, massKg: 32.5, pcsPerContainer: 620, zh: '210R-66 (2382×1134, 610W)', en: '210R-66 (2382×1134, 610W)' },
] as const;

const DEFAULTS = {
  cellW: 182,
  cellH: 91,
  cellCount: 144,
  moduleW: 1134,
  moduleH: 2278,
  power: 550,
  moduleMassKg: 28.5,
  pcsPerContainer: 620,
};

const COPY = {
  zh: {
    title: '组件面积与功率密度计算',
    description:
      '根据电池片尺寸与片数、组件外形尺寸、重量及标称功率，计算封装填充率、功率密度（W/m²）、STC 转换效率、屋面单位面荷载（kg/m²）以及 40尺高柜（40\'HQ）装箱容量参考。',
    note: '半片组件的单片电池片尺寸约为整片的一半（例如 182mm 144 半片组件单片约 182×91 mm，或按 72 整片 182×182 mm 输入）。STC 辐照度 1000 W/m² 下转换效率（%）= 功率密度（W/m²）÷ 10。双玻组件面密度通常约 11～14 kg/m²，彩钢瓦屋面复核荷载时需重点关注。算出的组件面积已自动同步。',
    presetLabel: '常见主流组件版型预设',
    cellW: '单片电池片宽',
    cellH: '单片电池片高（半片请填半片高）',
    cellCount: '电池片总片数',
    cellCountWarn: '常规组件电池片总片数通常为 36～168 片，请核实输入',
    moduleW: '组件外形宽',
    moduleWWarn: '主流光伏组件宽度通常在 800～1450 mm 之间',
    moduleH: '组件外形高',
    moduleHWarn: '主流光伏组件高度通常在 1000～2600 mm 之间',
    power: '组件标称功率',
    powerWarn: '常规单块商业晶硅组件功率通常在 200～800 Wp 之间',
    pullLabel: '从「组件功率计算」获取',
    logisticsGroup: '重量荷载与海运装箱参数',
    moduleMass: '单块组件重量',
    massWarn: '主流晶硅双玻/单玻组件单重一般为 15～45 kg',
    pcsPerContainer: '40\'HQ 高柜单柜装箱片数',
    pcsUnit: '块',
    kpiArea: '组件面积',
    kpiPacking: '封装填充率',
    kpiEfficiency: 'STC 效率',
    cellArea: '电池片有效总面积',
    moduleArea: '组件外形面积',
    nonActiveArea: '边框与片间隙非发电面积',
    packingRatio: '封装填充率（电池面积 / 组件面积）',
    powerDensity: '组件功率密度',
    moduleEfficiency: '组件 STC 转换效率',
    cellActiveEfficiency: '电池有效面积等效效率',
    areaWeight: '组件单位面积重量（屋面荷载参考）',
    powerPerKg: '组件比功率（功重比）',
    containerPower: '40\'HQ 单柜装机容量',
    containerMass: '40\'HQ 单柜组件净重',
    tonUnit: '吨',
    packingOverWarn: '封装填充率超过 100%，通常是因为将半片组件的片数（如 144 片）与整片尺寸（如 182×182 mm）混用，请将半片高度减半或改为等效整片数。',
    packingLowWarn: '封装填充率低于 75%，请确认组件边框/片间距或输入的电池片数量是否准确。',
    effHighWarn: '组件 STC 转换效率超过 26%，请核实标称功率与组件外形尺寸是否匹配。',
    invalidInput: '请输入有效的正数尺寸、重量与功率（所有宽高、片数、功率、重量均须 > 0）。',
  },
  en: {
    title: 'Module Area & Power Density',
    description:
      'Calculates cell active area, module outer area, packing ratio, power density (W/m²), STC efficiency, unit roof load (kg/m²), and 40\'HQ container shipping capacity from module dimensions and weight.',
    note: 'For half-cut modules, each piece has half the full cell height (e.g., 182×91 mm for 144 half-cut pieces). Under STC (1000 W/m²), efficiency (%) = power density (W/m²) ÷ 10. Dual-glass modules typically weigh 11–14 kg/m², a key input for metal roof load checks. Module area syncs downstream automatically.',
    presetLabel: 'Common module dimension presets',
    cellW: 'Single cell piece width',
    cellH: 'Single cell piece height (use half height for half-cut)',
    cellCount: 'Cell piece count',
    cellCountWarn: 'Standard PV module piece count is typically 36–168 — verify your input',
    moduleW: 'Module outer width',
    moduleWWarn: 'Standard PV module width is typically 800–1,450 mm',
    moduleH: 'Module outer height',
    moduleHWarn: 'Standard PV module height is typically 1,000–2,600 mm',
    power: 'Module nameplate power',
    powerWarn: 'Standard commercial c-Si module power is typically 200–800 Wp',
    pullLabel: 'Pull from "Module Power Calc"',
    logisticsGroup: 'Weight & 40\'HQ Container Logistics',
    moduleMass: 'Single module weight',
    massWarn: 'Commercial c-Si module weight is typically 15–45 kg',
    pcsPerContainer: 'Modules per 40\'HQ container',
    pcsUnit: 'pcs',
    kpiArea: 'Module Area',
    kpiPacking: 'Packing Ratio',
    kpiEfficiency: 'STC Efficiency',
    cellArea: 'Total active cell area',
    moduleArea: 'Module outer area',
    nonActiveArea: 'Frame & gap inactive area',
    packingRatio: 'Packing (fill) ratio',
    powerDensity: 'Power density',
    moduleEfficiency: 'Module STC efficiency',
    cellActiveEfficiency: 'Active-cell-area efficiency',
    areaWeight: 'Area weight (roof dead load)',
    powerPerKg: 'Specific power-to-weight',
    containerPower: '40\'HQ container capacity',
    containerMass: '40\'HQ module net weight',
    tonUnit: 't',
    packingOverWarn: 'Packing ratio exceeds 100% — usually caused by mixing half-cut count (e.g. 144) with full-cell dimensions (e.g. 182×182 mm). Halve the cell height or enter equivalent full-cell count.',
    packingLowWarn: 'Packing ratio is below 75% — verify cell dimensions, cell count, or module outer frame dimensions.',
    effHighWarn: 'Computed STC module efficiency exceeds 26% — verify nameplate power against module outer dimensions.',
    invalidInput: 'Enter valid positive dimensions, cell count, weight, and nameplate power (all > 0).',
  },
};

export default function ModuleAreaDensity() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values, setValue } = useSharedValues();
  const { state, setField, setState, reset } = useCalcState('module-area-density', DEFAULTS);
  const { cellW, cellH, cellCount, moduleW, moduleH, power, moduleMassKg, pcsPerContainer } = state;

  const result = useMemo(() => {
    const valid =
      Number.isFinite(cellW) &&
      cellW > 0 &&
      Number.isFinite(cellH) &&
      cellH > 0 &&
      Number.isFinite(cellCount) &&
      cellCount > 0 &&
      Number.isFinite(moduleW) &&
      moduleW > 0 &&
      Number.isFinite(moduleH) &&
      moduleH > 0 &&
      Number.isFinite(power) &&
      power > 0 &&
      Number.isFinite(moduleMassKg) &&
      moduleMassKg > 0 &&
      Number.isFinite(pcsPerContainer) &&
      pcsPerContainer >= 1;
    if (!valid) return null;

    const cellArea = (cellW / 1000) * (cellH / 1000) * cellCount; // m^2
    const moduleArea = (moduleW / 1000) * (moduleH / 1000); // m^2
    const nonActiveArea = Math.max(0, moduleArea - cellArea);
    const packingRatio = (cellArea / moduleArea) * 100;
    const powerDensity = power / moduleArea;
    const moduleEfficiency = (power / (moduleArea * 1000)) * 100;
    const cellActiveEfficiency = (power / (cellArea * 1000)) * 100;
    const areaWeight = moduleMassKg / moduleArea;
    const powerPerKg = power / moduleMassKg;
    const containerPcs = Math.round(pcsPerContainer);
    const containerKw = (containerPcs * power) / 1000;
    const containerTons = (containerPcs * moduleMassKg) / 1000;
    return {
      cellArea,
      moduleArea,
      nonActiveArea,
      packingRatio,
      powerDensity,
      moduleEfficiency,
      cellActiveEfficiency,
      areaWeight,
      powerPerKg,
      containerKw,
      containerTons,
    };
  }, [cellW, cellH, cellCount, moduleW, moduleH, power, moduleMassKg, pcsPerContainer]);

  useEffect(() => {
    setValue('moduleAreaM2', result && result.moduleArea > 0 ? result.moduleArea : null);
  }, [result, setValue]);

  const packingTone = result
    ? result.packingRatio > 100
      ? 'bad'
      : result.packingRatio < 75
        ? 'warn'
        : 'good'
    : 'default';

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiArea, value: result.moduleArea.toFixed(3), unit: 'm²' },
        { label: copy.kpiPacking, value: result.packingRatio.toFixed(1), unit: '%', tone: packingTone },
        {
          label: copy.kpiEfficiency,
          value: result.moduleEfficiency.toFixed(2),
          unit: '%',
          tone: result.moduleEfficiency > 26 ? 'warn' : 'good',
        },
      ]
    : [{ label: copy.kpiArea, value: '—', unit: 'm²', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.presetLabel}</div>
            <div className="preset-bar">
              {MODULE_PRESETS.map((p) => {
                const isActive =
                  cellW === p.cellW &&
                  cellH === p.cellH &&
                  cellCount === p.cellCount &&
                  moduleW === p.moduleW &&
                  moduleH === p.moduleH;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`preset-btn ${isActive ? 'active' : ''}`}
                    onClick={() =>
                      setState({
                        cellW: p.cellW,
                        cellH: p.cellH,
                        cellCount: p.cellCount,
                        moduleW: p.moduleW,
                        moduleH: p.moduleH,
                        power: p.power,
                        moduleMassKg: p.massKg,
                        pcsPerContainer: p.pcsPerContainer,
                      })
                    }
                  >
                    {p[locale]}
                  </button>
                );
              })}
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.cellW} unit="mm" value={cellW} onChange={(v) => setField('cellW', v)} step={0.5} min={1} />
              <NumberField label={copy.cellH} unit="mm" value={cellH} onChange={(v) => setField('cellH', v)} step={0.5} min={1} />
            </div>
            <NumberField
              label={copy.cellCount}
              value={cellCount}
              onChange={(v) => setField('cellCount', v)}
              step={1}
              min={1}
              rangeHint={{ min: 36, max: 168, message: copy.cellCountWarn }}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.moduleW}
                unit="mm"
                value={moduleW}
                onChange={(v) => setField('moduleW', v)}
                step={1}
                min={100}
                rangeHint={{ min: 800, max: 1450, message: copy.moduleWWarn }}
              />
              <NumberField
                label={copy.moduleH}
                unit="mm"
                value={moduleH}
                onChange={(v) => setField('moduleH', v)}
                step={1}
                min={100}
                rangeHint={{ min: 1000, max: 2600, message: copy.moduleHWarn }}
              />
            </div>
            <NumberField
              label={copy.power}
              unit="Wp"
              value={power}
              onChange={(v) => setField('power', v)}
              step={1}
              min={1}
              rangeHint={{ min: 200, max: 800, message: copy.powerWarn }}
            />
            <PullValueButton
              label={copy.pullLabel}
              value={values.modulePowerW}
              onPull={(v) => setField('power', v)}
              formatValue={(v) => `${v.toFixed(1)} W`}
            />
            <div className="calc-group-label">{copy.logisticsGroup}</div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.moduleMass}
                unit="kg"
                value={moduleMassKg}
                onChange={(v) => setField('moduleMassKg', v)}
                step={0.1}
                min={1}
                rangeHint={{ min: 15, max: 45, message: copy.massWarn }}
              />
              <NumberField
                label={copy.pcsPerContainer}
                unit={copy.pcsUnit}
                value={pcsPerContainer}
                onChange={(v) => setField('pcsPerContainer', v)}
                step={10}
                min={1}
              />
            </div>
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.cellArea} value={result.cellArea.toFixed(4)} unit="m²" />
              <ResultRow label={copy.moduleArea} value={result.moduleArea.toFixed(4)} unit="m²" />
              <ResultRow
                label={copy.nonActiveArea}
                value={`${result.nonActiveArea.toFixed(4)} m² (${Math.max(0, 100 - result.packingRatio).toFixed(1)}%)`}
              />
              <ResultRow label={copy.packingRatio} value={result.packingRatio.toFixed(2)} unit="%" tone={packingTone} />
              <ResultRow label={copy.powerDensity} value={result.powerDensity.toFixed(1)} unit="W/m²" tone="good" />
              <ResultRow label={copy.moduleEfficiency} value={result.moduleEfficiency.toFixed(2)} unit="%" tone="good" />
              <ResultRow label={copy.cellActiveEfficiency} value={result.cellActiveEfficiency.toFixed(2)} unit="%" />
              <ResultRow label={copy.areaWeight} value={result.areaWeight.toFixed(2)} unit="kg/m²" />
              <ResultRow label={copy.powerPerKg} value={result.powerPerKg.toFixed(2)} unit="W/kg" />
              <ResultRow label={copy.containerPower} value={result.containerKw.toFixed(1)} unit="kWp" tone="good" />
              <ResultRow label={copy.containerMass} value={result.containerTons.toFixed(2)} unit={copy.tonUnit} />
              {result.packingRatio > 100 ? <ResultMessage tone="bad">{copy.packingOverWarn}</ResultMessage> : null}
              {result.packingRatio < 75 ? <ResultMessage tone="warn">{copy.packingLowWarn}</ResultMessage> : null}
              {result.moduleEfficiency > 26 ? <ResultMessage tone="warn">{copy.effHighWarn}</ResultMessage> : null}
            </>
          ) : (
            <>
              <ResultRow label={copy.moduleArea} value="—" unit="m²" tone="bad" />
              <ResultMessage tone="bad">{copy.invalidInput}</ResultMessage>
            </>
          )
        }
      />
    </CalcPage>
  );
}

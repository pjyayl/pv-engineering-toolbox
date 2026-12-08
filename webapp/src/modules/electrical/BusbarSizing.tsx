import React, { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import UtilizationBarGroup from '../../components/visuals/UtilizationBarGroup';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const RESISTIVITY: Record<string, number> = { copper: 0.0184, aluminum: 0.029 };
const MATERIAL_DENSITY: Record<string, number> = { copper: 8.9, aluminum: 2.7 };

interface BusbarPreset {
  id: string;
  label: string;
  width: number;
  thickness: number;
}

const BUSBAR_PRESETS: BusbarPreset[] = [
  { id: '4x0.2', label: '4 × 0.2 mm', width: 4, thickness: 0.2 },
  { id: '5x0.25', label: '5 × 0.25 mm', width: 5, thickness: 0.25 },
  { id: '6x0.3', label: '6 × 0.3 mm', width: 6, thickness: 0.3 },
  { id: '6x0.4', label: '6 × 0.4 mm', width: 6, thickness: 0.4 },
  { id: '8x0.4', label: '8 × 0.4 mm', width: 8, thickness: 0.4 },
  { id: '10x1.0', label: '10 × 1.0 mm', width: 10, thickness: 1.0 },
  { id: '15x2.0', label: '15 × 2.0 mm', width: 15, thickness: 2.0 },
];

const DEFAULTS = {
  topology: 'center' as 'center' | 'single',
  material: 'copper' as 'copper' | 'aluminum',
  im: 13.5,
  densityMin: 5,
  densityMax: 8,
  barWidth: 6,
  barThickness: 0.4,
  pricePerKg: 85,
  heatTransferH: 11,
  tempLimitK: 35,
  activePreset: '6x0.4',
};

const COPY = {
  zh: {
    title: '焊带/汇流条截面积选型计算',
    description:
      '按工作电流 Im 与允许电流密度估算头尾及中间汇流条理论截面积，校核所选实际规格（宽 × 厚）的电流密度、单位长度功耗/压降、自然对流温升 ΔT 与允许载流量，并估算线重与材料造价。',
    note: '自然散热温升按稳态热平衡 ΔT = P_loss / [h_c · 2(W+t)] 简化估算（自由空气对流+辐射 h_c 常取 10～14 W/(m²·K)，层压封装内部散热系数需实测修正）；正式选型以厂家规格书及温升试验数据为准。',
    presetsLabel: '常用汇流条规格预设（宽 × 厚）',
    topology: '汇流条电流分配方式',
    topologyCenter: '对称分流/中心抽头（头尾按 Im/2，中间按 Im）',
    topologySingle: '单侧全流汇流（头尾与中间均按 Im）',
    material: '导体材质',
    materialCopper: '镀锡铜带（ρ≈0.0184 Ω·mm²/m，8.9 g/cm³）',
    materialAluminum: '铝带/铝排（ρ≈0.0290 Ω·mm²/m，2.7 g/cm³）',
    im: '组件/支路工作电流 Im',
    imWarn: '常规晶体硅组件工作电流 Im 多在 5～25 A 之间（汇流排按实际总电流）',
    densityMin: '允许电流密度下限',
    densityMax: '允许电流密度上限',
    densityWarn: '光伏组件镀锡铜汇流条常用允许电流密度为 5～8 A/mm²（开关柜铜排常取 1.5～3 A/mm²）',
    barWidth: '拟选汇流条宽度 W',
    barThickness: '拟选汇流条厚度 t',
    pricePerKg: '导体材料单价',
    priceUnit: '元/kg',
    heatTransferH: '综合散热系数 h_c',
    heatWarn: '空气自然对流+辐射散热系数常取 8～20 W/(m²·K)',
    tempLimitK: '允许温升限值 ΔT_limit',
    tempWarn: '常见导体温升限值为 20～55 K（如 40°C 环境最高允许 75°C 即 ΔT=35 K）',
    headTailMin: '头尾汇流条理论最小截面积',
    headTailMax: '头尾汇流条理论最大截面积',
    middleMin: '中间汇流条理论最小截面积',
    middleMax: '中间汇流条理论最大截面积',
    actualArea: '拟选规格实际截面积',
    actualDensityHt: '头尾实际电流密度',
    actualDensityMid: '中间实际电流密度',
    lossPerMeter: '中间汇流条单位长度功耗',
    dropPerMeter: '中间汇流条单位长度压降',
    tempRise: '估算稳态温升 ΔT',
    allowAmpacity: '温升限值下允许载流量',
    linearMass: '导体单位长度重量',
    linearCost: '单位长度材料成本（百米成本）',
    kpiArea: '拟选截面积',
    kpiDensityMid: '中间电流密度',
    kpiTempRise: '估算温升 ΔT',
    chartTitle: '电流密度与稳态温升校核',
    chartMidLabel: '中间汇流条密度 / 上限',
    chartHtLabel: '头尾汇流条密度 / 上限',
    chartTempLabel: '估算温升 ΔT / 温升限值',
    invalidMsg: '请检查输入：电流、截面尺寸、电流密度、散热系数与温升限值须 > 0，单价须 ≥ 0，且密度下限 ≤ 上限。',
    overheatMsg: (j: string, maxJ: number) =>
      `中间汇流条实际电流密度（${j} A/mm²）已超过上限 ${maxJ} A/mm²，建议加宽或加厚汇流条。`,
    tempOverMsg: (dt: string, lim: number) =>
      `估算稳态温升（${dt} K）已超过温升限值 ${lim} K，存在过热风险，建议加大截面或强化散热。`,
    oversizedMsg: (j: string, minJ: number) =>
      `中间汇流条实际电流密度（${j} A/mm²）低于下限 ${minJ} A/mm²，载流裕量充足但材料成本偏高，可评估减小规格。`,
    passMsg: '拟选汇流条规格同时满足电流密度区间与稳态温升要求，载流与成本匹配合理。',
  },
  en: {
    title: 'Ribbon / Busbar Cross-section Sizing',
    description:
      'Estimates head/tail and interconnect busbar cross-section ranges from operating current Im and density bounds, and checks selected width × thickness for current density, per-meter loss/drop, steady-state temperature rise ΔT, ampacity, weight and cost.',
    note: 'Steady-state temperature rise uses ΔT = P_loss / [h_c · 2(W+t)] (free air convection + radiation h_c ≈ 10–14 W/(m²·K); laminated modules differ). Confirm final selection with vendor ampacity and thermal rise tests.',
    presetsLabel: 'Common busbar size presets (W × t)',
    topology: 'Busbar current distribution',
    topologyCenter: 'Center-tap / split JB (head/tail Im/2, mid Im)',
    topologySingle: 'Single-end full current (head/tail & mid = Im)',
    material: 'Conductor material',
    materialCopper: 'Tinned copper (ρ≈0.0184, 8.9 g/cm³)',
    materialAluminum: 'Aluminum strip/bar (ρ≈0.0290, 2.7 g/cm³)',
    im: 'Operating current Im',
    imWarn: 'Typical crystalline PV module Im is 5–25 A (use total current for cabinet busbars)',
    densityMin: 'Allowed current density lower bound',
    densityMax: 'Allowed current density upper bound',
    densityWarn: 'PV tinned copper busbars typically use 5–8 A/mm² (switchgear busbars use 1.5–3 A/mm²)',
    barWidth: 'Selected busbar width W',
    barThickness: 'Selected busbar thickness t',
    pricePerKg: 'Conductor unit price',
    priceUnit: 'CNY/kg',
    heatTransferH: 'Heat transfer coefficient h_c',
    heatWarn: 'Free-air convection + radiation coefficient is typically 8–20 W/(m²·K)',
    tempLimitK: 'Allowable temperature rise ΔT_limit',
    tempWarn: 'Typical conductor ΔT limit is 20–55 K (e.g. 35 K above 40°C ambient)',
    headTailMin: 'Head/tail busbar theoretical min area',
    headTailMax: 'Head/tail busbar theoretical max area',
    middleMin: 'Interconnect busbar theoretical min area',
    middleMax: 'Interconnect busbar theoretical max area',
    actualArea: 'Selected spec actual cross-section',
    actualDensityHt: 'Head/tail actual current density',
    actualDensityMid: 'Interconnect actual current density',
    lossPerMeter: 'Interconnect power loss per meter',
    dropPerMeter: 'Interconnect voltage drop per meter',
    tempRise: 'Est. steady-state temp rise ΔT',
    allowAmpacity: 'Allowable ampacity at ΔT_limit',
    linearMass: 'Conductor linear mass',
    linearCost: 'Material cost per meter (per 100 m)',
    kpiArea: 'Selected Area',
    kpiDensityMid: 'Interconnect J',
    kpiTempRise: 'Est. ΔT',
    chartTitle: 'Current Density & Thermal Rise Check',
    chartMidLabel: 'Interconnect J / Max Allowed',
    chartHtLabel: 'Head/Tail J / Max Allowed',
    chartTempLabel: 'Est. Temp Rise ΔT / Limit',
    invalidMsg: 'Invalid inputs: current, dimensions, density limits, h_c & ΔT limit must be > 0; price ≥ 0; lower ≤ upper bound.',
    overheatMsg: (j: string, maxJ: number) =>
      `Interconnect current density (${j} A/mm²) exceeds upper limit (${maxJ} A/mm²) — increase width or thickness.`,
    tempOverMsg: (dt: string, lim: number) =>
      `Estimated temperature rise (${dt} K) exceeds limit (${lim} K) — overheating risk; increase cross-section or cooling.`,
    oversizedMsg: (j: string, minJ: number) =>
      `Interconnect current density (${j} A/mm²) is below lower bound (${minJ} A/mm²) — ample margin, possibly over-sized.`,
    passMsg: 'Selected busbar dimensions meet both the target current density range and steady-state thermal rise limit.',
  },
};

export default function BusbarSizing() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, setState, reset } = useCalcState('busbar-sizing', DEFAULTS);
  const { topology, material, im, densityMin, densityMax, barWidth, barThickness, pricePerKg, heatTransferH, tempLimitK, activePreset } =
    state;

  const applyPreset = (p: BusbarPreset) => {
    setState((prev) => ({
      ...prev,
      activePreset: p.id,
      barWidth: p.width,
      barThickness: p.thickness,
    }));
  };

  const result = useMemo(() => {
    const valid =
      Number.isFinite(im) &&
      Number.isFinite(densityMin) &&
      Number.isFinite(densityMax) &&
      Number.isFinite(barWidth) &&
      Number.isFinite(barThickness) &&
      Number.isFinite(pricePerKg) &&
      Number.isFinite(heatTransferH) &&
      Number.isFinite(tempLimitK) &&
      im > 0 &&
      densityMin > 0 &&
      densityMax > 0 &&
      densityMin <= densityMax &&
      barWidth > 0 &&
      barThickness > 0 &&
      pricePerKg >= 0 &&
      heatTransferH > 0 &&
      tempLimitK > 0;

    if (!valid) {
      return { valid: false as const };
    }

    const headTailCurrent = topology === 'center' ? im / 2 : im;
    const headTailMin = headTailCurrent / densityMax;
    const headTailMax = headTailCurrent / densityMin;
    const middleMin = im / densityMax;
    const middleMax = im / densityMin;

    const actualArea = barWidth * barThickness;
    const actualDensityHt = headTailCurrent / actualArea;
    const actualDensityMid = im / actualArea;
    const rho20 = RESISTIVITY[material] ?? RESISTIVITY.copper;
    const rhoMass = MATERIAL_DENSITY[material] ?? MATERIAL_DENSITY.copper;
    // 电阻率温度修正：θ = 40℃ 环温 + 允许温升 ΔT（偏保守，取设计最高运行温度）；
    // 铜 α = 0.00393 /K、铝 α = 0.00403 /K。20℃ 的 0.0184 在 75℃ 时约 0.0224（+22%）
    const alphaT = material === 'aluminum' ? 0.00403 : 0.00393;
    const workTempC = 40 + tempLimitK;
    const rho = rho20 * (1 + alphaT * (workTempC - 20));
    const lossPerMeter = im * im * (rho / actualArea);
    const dropMvPerMeter = im * (rho / actualArea) * 1000;

    const surfaceAreaPerM = (2 * (barWidth + barThickness)) / 1000;
    const tempRiseK = lossPerMeter / (heatTransferH * surfaceAreaPerM);
    const allowableAmpacity = Math.sqrt((tempLimitK * heatTransferH * surfaceAreaPerM * actualArea) / rho);
    const thermalOk = tempRiseK <= tempLimitK;

    const linearMassKgM = (actualArea * rhoMass) / 1000;
    const costPerM = linearMassKgM * pricePerKg;
    const costPer100M = costPerM * 100;

    return {
      valid: true as const,
      headTailMin,
      headTailMax,
      middleMin,
      middleMax,
      actualArea,
      actualDensityHt,
      actualDensityMid,
      lossPerMeter,
      dropMvPerMeter,
      tempRiseK,
      allowableAmpacity,
      thermalOk,
      linearMassKgM,
      costPerM,
      costPer100M,
    };
  }, [topology, material, im, densityMin, densityMax, barWidth, barThickness, pricePerKg, heatTransferH, tempLimitK]);

  const midTone: 'default' | 'good' | 'warn' | 'bad' = !result.valid
    ? 'default'
    : result.actualDensityMid > densityMax
      ? 'bad'
      : result.actualDensityMid < densityMin
        ? 'warn'
        : 'good';

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        { label: copy.kpiArea, value: result.actualArea.toFixed(2), unit: 'mm²' },
        { label: copy.kpiDensityMid, value: result.actualDensityMid.toFixed(2), unit: 'A/mm²', tone: midTone },
        {
          label: copy.kpiTempRise,
          value: result.tempRiseK.toFixed(1),
          unit: 'K',
          tone: result.thermalOk ? (result.tempRiseK > tempLimitK * 0.85 ? 'warn' : 'good') : 'bad',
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
            <SelectField
              label={copy.topology}
              value={topology}
              onChange={(v) => setField('topology', v as 'center' | 'single')}
              options={[
                { value: 'center', label: copy.topologyCenter },
                { value: 'single', label: copy.topologySingle },
              ]}
            />
            <SelectField
              label={copy.material}
              value={material}
              onChange={(v) => {
                const next = v as 'copper' | 'aluminum';
                setState((prev) => ({
                  ...prev,
                  material: next,
                  pricePerKg: next === 'copper' ? 85 : 28,
                }));
              }}
              options={[
                { value: 'copper', label: copy.materialCopper },
                { value: 'aluminum', label: copy.materialAluminum },
              ]}
            />
            <NumberField
              label={copy.im}
              unit="A"
              value={im}
              onChange={(v) => setField('im', v)}
              step={0.1}
              min={0.1}
              rangeHint={{ min: 5, max: 25, message: copy.imWarn }}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.densityMin}
                unit="A/mm²"
                value={densityMin}
                onChange={(v) => setField('densityMin', v)}
                step={0.5}
                min={0.5}
                rangeHint={{ min: 1.5, max: 8, message: copy.densityWarn }}
              />
              <NumberField
                label={copy.densityMax}
                unit="A/mm²"
                value={densityMax}
                onChange={(v) => setField('densityMax', v)}
                step={0.5}
                min={0.5}
                rangeHint={{ min: 2, max: 10, message: copy.densityWarn }}
              />
            </div>
            <div className="calc-group-label">{copy.presetsLabel}</div>
            <div className="preset-bar">
              {BUSBAR_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-btn${activePreset === p.id ? ' active' : ''}`}
                  onClick={() => applyPreset(p)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.barWidth}
                unit="mm"
                value={barWidth}
                onChange={(v) => setState((prev) => ({ ...prev, activePreset: '', barWidth: v }))}
                step={0.5}
                min={0.5}
              />
              <NumberField
                label={copy.barThickness}
                unit="mm"
                value={barThickness}
                onChange={(v) => setState((prev) => ({ ...prev, activePreset: '', barThickness: v }))}
                step={0.05}
                min={0.05}
              />
            </div>
            <div className="calc-row-3col">
              <NumberField
                label={copy.pricePerKg}
                unit={copy.priceUnit}
                value={pricePerKg}
                onChange={(v) => setField('pricePerKg', v)}
                step={1}
                min={0}
              />
              <NumberField
                label={copy.heatTransferH}
                unit="W/m²·K"
                value={heatTransferH}
                onChange={(v) => setField('heatTransferH', v)}
                step={0.5}
                min={1}
                rangeHint={{ min: 8, max: 20, message: copy.heatWarn }}
              />
              <NumberField
                label={copy.tempLimitK}
                unit="K"
                value={tempLimitK}
                onChange={(v) => setField('tempLimitK', v)}
                step={1}
                min={5}
                rangeHint={{ min: 20, max: 55, message: copy.tempWarn }}
              />
            </div>
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.headTailMin} value="—" unit="mm²" />
              <ResultRow label={copy.middleMax} value="—" unit="mm²" />
              <ResultRow label={copy.actualDensityMid} value="—" unit="A/mm²" />
              <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
            </>
          ) : (
            <>
              <div className="calc-diagram-wrap">
                <UtilizationBarGroup
                  title={copy.chartTitle}
                  items={[
                    {
                      label: copy.chartMidLabel,
                      ratioPct: result.actualDensityMid,
                      detail: `${result.actualDensityMid.toFixed(2)} / ${densityMax} A/mm²`,
                      limitPct: densityMax,
                    },
                    {
                      label: copy.chartHtLabel,
                      ratioPct: result.actualDensityHt,
                      detail: `${result.actualDensityHt.toFixed(2)} / ${densityMax} A/mm²`,
                      limitPct: densityMax,
                    },
                    {
                      label: copy.chartTempLabel,
                      ratioPct: result.tempRiseK,
                      detail: `${result.tempRiseK.toFixed(1)} / ${tempLimitK} K`,
                      limitPct: tempLimitK,
                    },
                  ]}
                />
              </div>
              <ResultRow label={copy.headTailMin} value={result.headTailMin.toFixed(3)} unit="mm²" />
              <ResultRow label={copy.headTailMax} value={result.headTailMax.toFixed(3)} unit="mm²" />
              <ResultRow label={copy.middleMin} value={result.middleMin.toFixed(3)} unit="mm²" />
              <ResultRow label={copy.middleMax} value={result.middleMax.toFixed(3)} unit="mm²" />
              <ResultRow label={copy.actualArea} value={result.actualArea.toFixed(2)} unit="mm²" />
              <ResultRow
                label={copy.actualDensityHt}
                value={result.actualDensityHt.toFixed(2)}
                unit="A/mm²"
                tone={result.actualDensityHt <= densityMax ? 'good' : 'bad'}
              />
              <ResultRow label={copy.actualDensityMid} value={result.actualDensityMid.toFixed(2)} unit="A/mm²" tone={midTone} />
              <ResultRow
                label={copy.tempRise}
                value={result.tempRiseK.toFixed(1)}
                unit="K"
                tone={result.thermalOk ? (result.tempRiseK > tempLimitK * 0.85 ? 'warn' : 'good') : 'bad'}
              />
              <ResultRow label={copy.allowAmpacity} value={result.allowableAmpacity.toFixed(1)} unit="A" />
              <ResultRow label={copy.lossPerMeter} value={result.lossPerMeter.toFixed(2)} unit="W/m" />
              <ResultRow label={copy.dropPerMeter} value={result.dropMvPerMeter.toFixed(1)} unit="mV/m" />
              <ResultRow label={copy.linearMass} value={result.linearMassKgM.toFixed(3)} unit="kg/m" />
              <ResultRow
                label={copy.linearCost}
                value={`${result.costPerM.toFixed(2)} (${result.costPer100M.toFixed(0)})`}
                unit={locale === 'zh' ? '元/m' : 'CNY/m'}
              />
              {!result.thermalOk ? <ResultMessage tone="bad">{copy.tempOverMsg(result.tempRiseK.toFixed(1), tempLimitK)}</ResultMessage> : null}
              {result.actualDensityMid > densityMax ? (
                <ResultMessage tone="bad">{copy.overheatMsg(result.actualDensityMid.toFixed(2), densityMax)}</ResultMessage>
              ) : result.actualDensityMid < densityMin ? (
                <ResultMessage tone="warn">{copy.oversizedMsg(result.actualDensityMid.toFixed(2), densityMin)}</ResultMessage>
              ) : result.thermalOk ? (
                <ResultMessage tone="good">{copy.passMsg}</ResultMessage>
              ) : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}

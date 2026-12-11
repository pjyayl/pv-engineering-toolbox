import { useEffect, useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, PullValueButton } from '../../components/fields';
import { useSharedValues } from '../../state/sharedValues';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const GCR_PRESETS = [
  { id: 'ground', gcr: 0.4, zh: '固定地面电站 0.40', en: 'Fixed Ground 0.40' },
  { id: 'tracker', gcr: 0.32, zh: '平单轴跟踪 0.32', en: 'Tracker 0.32' },
  { id: 'flatroof', gcr: 0.6, zh: '平屋顶支架 0.60', en: 'Flat Roof 0.60' },
  { id: 'metalroof', gcr: 0.8, zh: '彩钢瓦平铺 0.80', en: 'Metal Roof 0.80' },
] as const;

const INVERTER_PRESETS = [110, 300, 320, 3125];
const TRANSFORMER_PRESETS = [1600, 2500, 3150, 6300];

const DEFAULTS = {
  siteArea: 10000,
  moduleArea: 2.583,
  gcr: 0.4,
  modulePower: 550,
  dcAcRatio: 1.2,
  inverterPowerKw: 300,
  transformerKva: 3150,
  aspectRatio: 1.5,
  usableLandRate: 85,
};

const COPY = {
  zh: {
    usableLandRate: '场地 / 屋面可用率',
    usableLandRateHelp: '扣除障碍物、天窗、消防通道、不可利用边角后的有效面积占比，屋顶项目常 70%～90%',
    netSiteArea: '有效场地面积',
    title: '场地布置容量估算',
    description:
      '按可用场地面积、地面覆盖率（GCR）、单组件面积与容配比，估算可布置组件数、直流装机容量、逆变器与箱变配置台数、场区围栏估算周长及折合用地指标（亩/MWp）。',
    note: 'GCR（组件面积/场地面积）与阵列间距、地形、道路及边界退让相关：固定倾角地面电站典型 0.35～0.45，跟踪支架 0.28～0.38，彩钢瓦屋面平铺 0.75～0.85；1 公顷 = 10,000 m² = 15 亩。算出的直流装机容量已自动同步，可在「年发电量估算」中一键取用。',
    presetLabel: '典型场址 GCR 覆盖率预设',
    siteArea: '可用场地面积',
    moduleArea: '单组件外形面积',
    pullAreaLabel: '从「组件面积与功率密度」获取',
    gcr: '地面覆盖率 GCR',
    pullGcrLabel: '从「阵列前后排间距」获取 GCR',
    gcrWarn: '地面/屋面常规 GCR 介于 0.25～0.85，超出该范围请核实阴影间距或铺装条件',
    modulePower: '单组件功率',
    pullLabel: '从「组件功率计算」获取',
    dcAcRatio: '设计容配比（DC/AC）',
    dcAcWarn: '常规集中式/组串式电站容配比一般取 1.05～1.40',
    blockGroup: '逆变器、箱变选型与场区长宽比',
    inverterKw: '单台逆变器额定功率',
    transformerKva: '单台升压箱变容量',
    aspectRatio: '场地长宽比（用于估算围栏周长）',
    kpiModules: '可布置组件',
    kpiDc: '直流装机容量',
    kpiAc: '逆变器 / 实际容配比',
    siteAreaConverted: '场地面积折算（公顷 / 亩）',
    usableModuleArea: '可用于布置组件的面积',
    moduleCount: '预计可布置组件数量',
    unitPcs: '块',
    unitSets: '台',
    capacityKw: '预计直流装机容量（kWp）',
    capacityMw: '折合直流装机容量（MWp）',
    acCapacityKw: '理论交流侧逆变器容量（kWac）',
    inverterPlan: '建议逆变器配置台数与实际容配比',
    transformerPlan: '建议升压箱变配置台数',
    sitePerimeter: '估算场区边界周长（围栏参考）',
    densityMwPerHectare: '折算单位面积容量密度',
    landPerMw: '单位兆瓦用地指标',
    zeroModulesWarn: '当前可用布置面积小于单组件面积，可布置组件数为 0，请增大场地面积或 GCR。',
    invalidInput: '请输入有效正数：场地面积 > 0、单组件面积 > 0、GCR 在 (0, 1]、可用率在 (0, 100]、组件功率 > 0、容配比 > 0、逆变器/箱变/长宽比 > 0。',
  },
  en: {
    usableLandRate: 'Usable site / roof ratio',
    usableLandRateHelp: 'Share of area left after obstacles, skylights, fire access and unusable corners — typically 70%–90% for roofs',
    netSiteArea: 'Net usable area',
    title: 'Site Layout Capacity Estimate',
    description:
      'Estimates deployable module count, DC capacity, inverter & box-transformer unit counts, estimated site perimeter, and land-use intensity (mu/MWp & m²/kWp) from site area and GCR.',
    note: 'GCR (module area / site area) depends on row pitch, terrain, roads and setbacks: fixed-tilt ground-mount is typically 0.35–0.45, trackers 0.28–0.38, and flush metal roofs 0.75–0.85. 1 ha = 10,000 m² = 15 mu. Computed DC capacity syncs automatically for "Annual Generation Estimate".',
    presetLabel: 'Typical site GCR presets',
    siteArea: 'Usable site area',
    moduleArea: 'Single module area',
    pullAreaLabel: 'Pull from "Module Area & Density"',
    gcr: 'Ground coverage ratio GCR',
    pullGcrLabel: 'Pull GCR from "Row Spacing"',
    gcrWarn: 'Typical GCR ranges from 0.25 (trackers) to 0.85 (flush roofs) — verify shading clearance',
    modulePower: 'Single module power',
    pullLabel: 'Pull from "Module Power Calc"',
    dcAcRatio: 'DC/AC sizing ratio',
    dcAcWarn: 'Typical PV plant DC/AC ratio is 1.05–1.40',
    blockGroup: 'Inverter, Transformer & Site Aspect Ratio',
    inverterKw: 'Inverter unit AC rating',
    transformerKva: 'Step-up transformer unit rating',
    aspectRatio: 'Site aspect ratio (for perimeter)',
    kpiModules: 'Deployable Modules',
    kpiDc: 'DC Capacity',
    kpiAc: 'Inverters / Actual DC:AC',
    siteAreaConverted: 'Equivalent site area (ha / mu)',
    usableModuleArea: 'Area available for modules',
    moduleCount: 'Estimated deployable modules',
    unitPcs: 'pcs',
    unitSets: 'units',
    capacityKw: 'Estimated DC capacity (kWp)',
    capacityMw: 'Estimated DC capacity (MWp)',
    acCapacityKw: 'Target AC inverter capacity (kWac)',
    inverterPlan: 'Recommended inverters & actual DC/AC',
    transformerPlan: 'Recommended step-up transformers',
    sitePerimeter: 'Estimated site perimeter (fencing)',
    densityMwPerHectare: 'Equivalent capacity density',
    landPerMw: 'Land-use intensity',
    zeroModulesWarn: 'Usable module area is smaller than a single module — 0 modules fit; increase site area or GCR.',
    invalidInput: 'Enter valid positive values: site area > 0, module area > 0, GCR in (0, 1], usable ratio in (0, 100], module power > 0, DC/AC > 0, inverter/transformer/aspect > 0.',
  },
};

export default function LayoutEstimate() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values, setValue } = useSharedValues();
  const { state, setField, reset } = useCalcState('layout-estimate', DEFAULTS);
  const { siteArea, moduleArea, gcr, modulePower, dcAcRatio, inverterPowerKw, transformerKva, aspectRatio, usableLandRate } = state;

  const result = useMemo(() => {
    const valid =
      Number.isFinite(siteArea) &&
      siteArea > 0 &&
      Number.isFinite(moduleArea) &&
      moduleArea > 0 &&
      Number.isFinite(gcr) &&
      gcr > 0 &&
      gcr <= 1 &&
      Number.isFinite(modulePower) &&
      modulePower > 0 &&
      Number.isFinite(dcAcRatio) &&
      dcAcRatio > 0 &&
      Number.isFinite(usableLandRate) &&
      usableLandRate > 0 &&
      usableLandRate <= 100 &&
      Number.isFinite(inverterPowerKw) &&
      inverterPowerKw > 0 &&
      Number.isFinite(transformerKva) &&
      transformerKva > 0 &&
      Number.isFinite(aspectRatio) &&
      aspectRatio >= 1 &&
      aspectRatio <= 20;
    if (!valid) return null;

    const siteHa = siteArea / 10000;
    const siteMu = siteArea / 666.6667;
    const netSiteArea = siteArea * (usableLandRate / 100);
    const usableModuleArea = netSiteArea * gcr;
    const moduleCount = Math.floor(usableModuleArea / moduleArea);
    const capacityKw = (moduleCount * modulePower) / 1000;
    const capacityMw = capacityKw / 1000;
    const acCapacityKw = capacityKw / dcAcRatio;
    const inverterCount = moduleCount > 0 ? Math.max(1, Math.ceil(acCapacityKw / inverterPowerKw)) : 0;
    const actualAcKw = inverterCount * inverterPowerKw;
    const actualDcAcRatio = actualAcKw > 0 ? capacityKw / actualAcKw : 0;
    const transformerCount = moduleCount > 0 ? Math.max(1, Math.ceil(actualAcKw / transformerKva)) : 0;
    const siteW = Math.sqrt(siteArea / aspectRatio);
    const siteL = siteW * aspectRatio;
    const perimeterM = 2 * (siteW + siteL);
    const densityMwPerHectare = capacityMw / siteHa;
    const muPerMw = capacityMw > 0 ? siteMu / capacityMw : 0;
    const m2PerKw = capacityKw > 0 ? siteArea / capacityKw : 0;
    return {
      siteHa,
      netSiteArea,
      siteMu,
      usableModuleArea,
      moduleCount,
      capacityKw,
      capacityMw,
      acCapacityKw,
      inverterCount,
      actualAcKw,
      actualDcAcRatio,
      transformerCount,
      perimeterM,
      densityMwPerHectare,
      muPerMw,
      m2PerKw,
    };
  }, [siteArea, moduleArea, gcr, modulePower, dcAcRatio, inverterPowerKw, transformerKva, aspectRatio, usableLandRate]);

  // 把算出的装机容量同步写入跨计算器共享值，供"年发电量估算"一键取用
  useEffect(() => {
    setValue('plantCapacityKw', result && result.capacityKw > 0 ? result.capacityKw : null);
  }, [result, setValue]);

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiModules, value: result.moduleCount.toLocaleString(), unit: copy.unitPcs, tone: result.moduleCount > 0 ? 'good' : 'warn' },
        { label: copy.kpiDc, value: result.capacityKw.toFixed(1), unit: 'kWp', tone: result.moduleCount > 0 ? 'good' : 'warn' },
        {
          label: copy.kpiAc,
          value: result.inverterCount > 0 ? `${result.inverterCount}× / ${result.actualDcAcRatio.toFixed(2)}` : '—',
        },
      ]
    : [{ label: copy.kpiDc, value: '—', unit: 'kWp', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.presetLabel}</div>
            <div className="preset-bar">
              {GCR_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-btn ${Math.abs(gcr - p.gcr) < 0.005 ? 'active' : ''}`}
                  onClick={() => setField('gcr', p.gcr)}
                >
                  {p[locale]}
                </button>
              ))}
            </div>
            <NumberField label={copy.siteArea} unit="m²" value={siteArea} onChange={(v) => setField('siteArea', v)} step={100} min={1} />
            <NumberField
              label={copy.usableLandRate}
              unit="%"
              help={copy.usableLandRateHelp}
              value={usableLandRate}
              onChange={(v) => setField('usableLandRate', v)}
              step={5}
              min={40}
              max={100}
            />
            <NumberField label={copy.moduleArea} unit="m²" value={moduleArea} onChange={(v) => setField('moduleArea', v)} step={0.01} min={0.1} />
            <PullValueButton
              label={copy.pullAreaLabel}
              value={values.moduleAreaM2}
              onPull={(v) => setField('moduleArea', Number(v.toFixed(4)))}
              formatValue={(v) => `${v.toFixed(3)} m²`}
            />
            <NumberField
              label={copy.gcr}
              value={gcr}
              onChange={(v) => setField('gcr', v)}
              step={0.01}
              min={0.05}
              max={0.95}
              rangeHint={{ min: 0.25, max: 0.85, message: copy.gcrWarn }}
            />
            <PullValueButton
              label={copy.pullGcrLabel}
              value={values.gcrPct}
              onPull={(v) => setField('gcr', Number((v / 100).toFixed(3)))}
              formatValue={(v) => `${v.toFixed(1)}%`}
            />
            <NumberField label={copy.modulePower} unit="Wp" value={modulePower} onChange={(v) => setField('modulePower', v)} step={1} min={1} />
            <PullValueButton
              label={copy.pullLabel}
              value={values.modulePowerW}
              onPull={(v) => setField('modulePower', v)}
              formatValue={(v) => `${v.toFixed(1)} W`}
            />
            <NumberField
              label={copy.dcAcRatio}
              value={dcAcRatio}
              onChange={(v) => setField('dcAcRatio', v)}
              step={0.05}
              min={0.8}
              max={2.0}
              rangeHint={{ min: 1.05, max: 1.4, message: copy.dcAcWarn }}
            />
            <div className="calc-group-label">{copy.blockGroup}</div>
            <div className="preset-bar">
              {INVERTER_PRESETS.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  className={`preset-btn ${inverterPowerKw === kw ? 'active' : ''}`}
                  onClick={() => setField('inverterPowerKw', kw)}
                >
                  {kw} kW
                </button>
              ))}
              {TRANSFORMER_PRESETS.map((kva) => (
                <button
                  key={kva}
                  type="button"
                  className={`preset-btn ${transformerKva === kva ? 'active' : ''}`}
                  onClick={() => setField('transformerKva', kva)}
                >
                  {kva} kVA
                </button>
              ))}
            </div>
            <div className="calc-row-3col">
              <NumberField
                label={copy.inverterKw}
                unit="kWac"
                value={inverterPowerKw}
                onChange={(v) => setField('inverterPowerKw', v)}
                step={10}
                min={1}
              />
              <NumberField
                label={copy.transformerKva}
                unit="kVA"
                value={transformerKva}
                onChange={(v) => setField('transformerKva', v)}
                step={100}
                min={50}
              />
              <NumberField
                label={copy.aspectRatio}
                value={aspectRatio}
                onChange={(v) => setField('aspectRatio', v)}
                step={0.1}
                min={1}
                max={20}
              />
            </div>
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.netSiteArea} value={result.netSiteArea.toFixed(0)} unit="m²" />
              <ResultRow
                label={copy.siteAreaConverted}
                value={`${result.siteHa.toFixed(2)} ha / ${result.siteMu.toFixed(1)}`}
                unit={locale === 'en' ? 'mu' : '亩'}
              />
              <ResultRow label={copy.usableModuleArea} value={result.usableModuleArea.toLocaleString(undefined, { maximumFractionDigits: 0 })} unit="m²" />
              <ResultRow
                label={copy.moduleCount}
                value={result.moduleCount.toLocaleString()}
                unit={copy.unitPcs}
                tone={result.moduleCount > 0 ? 'good' : 'warn'}
              />
              <ResultRow label={copy.capacityKw} value={result.capacityKw.toFixed(1)} unit="kWp" tone={result.moduleCount > 0 ? 'good' : 'warn'} />
              <ResultRow label={copy.capacityMw} value={result.capacityMw.toFixed(3)} unit="MWp" />
              <ResultRow label={copy.acCapacityKw} value={result.acCapacityKw.toFixed(1)} unit="kWac" />
              <ResultRow
                label={copy.inverterPlan}
                value={
                  result.inverterCount > 0
                    ? `${result.inverterCount} ${copy.unitSets} (${result.actualAcKw.toLocaleString()} kWac · ${result.actualDcAcRatio.toFixed(2)})`
                    : '—'
                }
              />
              <ResultRow
                label={copy.transformerPlan}
                value={result.transformerCount > 0 ? `${result.transformerCount} × ${transformerKva} kVA` : '—'}
              />
              <ResultRow label={copy.sitePerimeter} value={result.perimeterM.toFixed(0)} unit="m" />
              <ResultRow
                label={copy.densityMwPerHectare}
                value={result.densityMwPerHectare.toFixed(3)}
                unit={locale === 'en' ? 'MWp/ha' : 'MWp/公顷'}
              />
              <ResultRow
                label={copy.landPerMw}
                value={result.capacityMw > 0 ? `${result.muPerMw.toFixed(1)} ${locale === 'en' ? 'mu/MWp' : '亩/MWp'} (${result.m2PerKw.toFixed(1)} m²/kWp)` : '—'}
              />
              {result.moduleCount === 0 ? <ResultMessage tone="warn">{copy.zeroModulesWarn}</ResultMessage> : null}
            </>
          ) : (
            <>
              <ResultRow label={copy.capacityKw} value="—" unit="kWp" tone="bad" />
              <ResultMessage tone="bad">{copy.invalidInput}</ResultMessage>
            </>
          )
        }
      />
    </CalcPage>
  );
}

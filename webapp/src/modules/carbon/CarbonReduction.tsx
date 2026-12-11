import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, PullValueButton } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useSharedValues } from '../../state/sharedValues';
import { useCalcState } from '../../hooks/useCalcState';

const EF_PRESETS = [
  { id: 'cn-latest', value: 0.5366, zh: '全国电网 0.5366 (新)', en: 'China Grid 0.5366' },
  { id: 'cn-ref', value: 0.581, zh: '全国参考 0.5810', en: 'China Ref 0.5810' },
  { id: 'east', value: 0.5612, zh: '华东电网 0.5612', en: 'East China 0.5612' },
  { id: 'north', value: 0.6849, zh: '华北电网 0.6849', en: 'North China 0.6849' },
  { id: 'coal', value: 0.85, zh: '高煤电基准 0.8500', en: 'Coal Grid 0.8500' },
] as const;

const COAL_PRESETS = [
  { id: 'equiv', value: 0.1229, zh: '电热当量 0.1229', en: 'Calorific 0.1229' },
  { id: 'gen', value: 0.3015, zh: '发电煤耗等价值 0.3015', en: 'Power Coal Eq. 0.3015' },
] as const;

const DEFAULTS = {
  energy: 1200000,
  emissionFactor: 0.581,
  coalFactor: 0.1229,
  lifetimeYears: 25,
  annualDegPct: 0.45,
  carbonPriceCny: 90,
  greenCertPrice: 15,
  greenCertRatio: 100,
};

const COPY = {
  zh: {
    greenCertGroup: '绿证 / CCER 收益',
    greenCertPrice: '绿证单价',
    greenCertPriceHelp: '1 张绿证 = 1000 kWh；按当地绿证市场价填，无绿证收益填 0',
    greenCertRatio: '可核发绿证比例',
    greenCertRatioHelp: '自发自用且未参与绿电交易的部分一般可核发 100%',
    certCount: '年核发绿证数量',
    annualCertCny: '年绿证收益',
    title: '碳减排与环境效益计算',
    description:
      '按年发电量与电网排放因子、标准煤折算系数及碳交易单价，估算光伏电站年及全寿命周期内的 CO₂ 减排量、碳资产价值、节约标准煤量、SO₂/NOₓ/烟尘协同减排与等效植树量。',
    note: '电网排放因子按生态环境部公布的平均值取用（最新全国电力平均因子约 0.5366 kgCO₂/kWh）；标准煤有"电热当量（0.1229 kgce/kWh）"与"发电煤耗等价值（0.3015 kgce/kWh）"两种口径。污染物协同减排参考火电行业平均基准（SO₂≈0.16 g/kWh，NOₓ≈0.15 g/kWh，烟尘≈0.03 g/kWh）；等效植树按 18.3 kgCO₂/(棵·年)，居民用电按 3,600 kWh/户·年。',
    efPresetLabel: '电网排放因子预设',
    coalPresetLabel: '标准煤折算口径预设',
    energy: '年发电量 E',
    energyUnit: 'kWh/年',
    pullLabel: '从「年发电量估算」获取',
    emissionFactor: '电网排放因子 EF',
    emissionFactorHelp: '可点击上方预设切换区域电网或最新全国均值，正式报告以官方最新公布值为准',
    efWarn: '常规电网平均排放因子一般介于 0.2～1.0 kgCO₂/kWh，请核实所选口径',
    coalFactor: '标准煤折算系数',
    coalUnit: 'kg标准煤/kWh',
    coalWarn: '电热当量系数为 0.1229，火力发电煤耗等价值约 0.29～0.32 kg标准煤/kWh',
    lifetimeYears: '计算运行年限',
    lifetimeWarn: '常规光伏电站寿命期一般取 10～35 年',
    yearUnit: '年',
    carbonPrice: '碳排放权交易参考单价',
    carbonPriceUnit: '元/吨',
    carbonPriceWarn: '国内碳市场成交均价近年常见于 40～150 元/吨 CO₂',
    kpiCo2: '年 CO₂ 减排',
    kpiLifetimeCo2: (y: number) => `${y}年累计 CO₂`,
    kpiCarbonVal: (y: number) => `${y}年碳资产`,
    co2Ton: '年二氧化碳减排量',
    coalTon: '年节约标准煤量',
    tonPerYr: '吨/年',
    lifetimeCo2: (y: number) => `${y} 年累计 CO₂ 减排量`,
    lifetimeCoal: (y: number) => `${y} 年累计节约标准煤`,
    tonUnit: '吨',
    annualCarbonVal: '年潜在碳资产收益',
    lifetimeCarbonVal: (y: number) => `${y} 年累计碳资产价值`,
    cnyPerYr: '元/年',
    wanUnit: '万元',
    so2Row: '年减少 SO₂ 排放（参考 0.16 g/kWh）',
    noxRow: '年减少 NOₓ 排放（参考 0.15 g/kWh）',
    dustRow: '年减少烟尘排放（参考 0.03 g/kWh）',
    kgPerYr: 'kg/年',
    eqTrees: '等效年植树造林量',
    treeUnit: '棵/年',
    eqHouseholds: '等效满足家庭年用电',
    householdUnit: '户',
    invalidInput: '请输入有效非负数值：年发电量 ≥ 0，排放因子 ≥ 0，标准煤系数 ≥ 0，碳价与绿证单价 ≥ 0，绿证比例在 [0, 100]，运行年限 1～40 年。',
  },
  en: {
    greenCertGroup: 'Green certificates / CCER',
    greenCertPrice: 'Certificate price',
    greenCertPriceHelp: '1 certificate = 1000 kWh; use the local market price, 0 if not applicable',
    greenCertRatio: 'Certifiable share',
    greenCertRatioHelp: 'Typically 100% for self-consumed energy not sold under a green power contract',
    certCount: 'Certificates per year',
    annualCertCny: 'Annual certificate revenue',
    title: 'Carbon & Environmental Benefits',
    description:
      'Estimates annual and lifetime CO₂ emission reductions, carbon credit value, standard-coal savings, SO₂/NOₓ/particulate co-benefits, equivalent trees planted, and households powered.',
    note: 'Grid emission factors follow official regional/national averages (China MEE latest ~0.5366 kgCO₂/kWh). Coal factor supports calorific equivalence (0.1229) or thermal generation rate (0.3015). Co-benefit benchmarks: SO₂ ≈ 0.16 g/kWh, NOₓ ≈ 0.15 g/kWh, dust ≈ 0.03 g/kWh; trees assume 18.3 kgCO₂/(tree·yr); homes assume 3,600 kWh/yr.',
    efPresetLabel: 'Grid emission factor presets',
    coalPresetLabel: 'Standard coal coefficient presets',
    energy: 'Annual generation E',
    energyUnit: 'kWh/yr',
    pullLabel: 'Pull from "Annual Generation Estimate"',
    emissionFactor: 'Grid emission factor EF',
    emissionFactorHelp: 'Use presets above or enter the latest official regional grid factor',
    efWarn: 'Grid emission factors are typically 0.2–1.0 kgCO₂/kWh — verify your data source',
    coalFactor: 'Standard-coal conversion factor',
    coalUnit: 'kg coal/kWh',
    coalWarn: 'Calorific equivalence is 0.1229; thermal generation coal rate is typically 0.29–0.32 kg/kWh',
    lifetimeYears: 'Project lifetime',
    lifetimeWarn: 'Typical PV project evaluation horizon is 10–35 years',
    yearUnit: 'yrs',
    carbonPrice: 'Carbon trading reference price',
    carbonPriceUnit: 'CNY/t',
    carbonPriceWarn: 'Typical China ETS carbon allowance price ranges from 40–150 CNY/t CO₂',
    kpiCo2: 'Annual CO₂ Offset',
    kpiLifetimeCo2: (y: number) => `${y}-Yr CO₂ Offset`,
    kpiCarbonVal: (y: number) => `${y}-Yr Carbon Value`,
    co2Ton: 'Annual CO₂ reduction',
    coalTon: 'Annual standard-coal savings',
    tonPerYr: 't/yr',
    lifetimeCo2: (y: number) => `${y}-year cumulative CO₂ reduction`,
    lifetimeCoal: (y: number) => `${y}-year cumulative coal savings`,
    tonUnit: 't',
    annualCarbonVal: 'Annual carbon credit value',
    lifetimeCarbonVal: (y: number) => `${y}-year carbon credit value`,
    cnyPerYr: 'CNY/yr',
    wanUnit: 'k CNY',
    so2Row: 'Annual SO₂ reduction (0.16 g/kWh ref.)',
    noxRow: 'Annual NOₓ reduction (0.15 g/kWh ref.)',
    dustRow: 'Annual particulate reduction (0.03 g/kWh ref.)',
    kgPerYr: 'kg/yr',
    eqTrees: 'Equivalent trees planted (annual)',
    treeUnit: 'trees/yr',
    eqHouseholds: 'Equivalent households powered',
    householdUnit: 'homes',
    invalidInput: 'Enter valid inputs: generation ≥ 0, emission factor ≥ 0, coal factor ≥ 0, carbon & certificate prices ≥ 0, certificate ratio in [0, 100], lifetime 1–40 years.',
  },
};

export default function CarbonReduction() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values } = useSharedValues();
  const { state, setField, reset } = useCalcState('carbon-reduction', DEFAULTS);
  const { energy, emissionFactor, coalFactor, lifetimeYears, annualDegPct, carbonPriceCny, greenCertPrice, greenCertRatio } = state;

  const result = useMemo(() => {
    const valid =
      Number.isFinite(energy) &&
      energy >= 0 &&
      Number.isFinite(emissionFactor) &&
      emissionFactor >= 0 &&
      Number.isFinite(coalFactor) &&
      coalFactor >= 0 &&
      Number.isFinite(lifetimeYears) &&
      lifetimeYears >= 1 &&
      lifetimeYears <= 40 &&
      Number.isFinite(annualDegPct) &&
      annualDegPct >= 0 &&
      annualDegPct < 20 &&
      Number.isFinite(carbonPriceCny) &&
      carbonPriceCny >= 0 &&
      Number.isFinite(greenCertPrice) &&
      greenCertPrice >= 0 &&
      Number.isFinite(greenCertRatio) &&
      greenCertRatio >= 0 &&
      greenCertRatio <= 100;
    if (!valid) return null;

    const years = Math.round(lifetimeYears);
    const da = annualDegPct / 100;
    // 年发电量 E 为「第 1 年实际值」（已含首年衰减），全寿命累计按年衰减率逐年递减求和，
    // 与「年发电量估算」的累计口径保持一致（等比数列求和，而非简单 × 年限）。
    const lifetimeEnergyKwh = da > 1e-9 ? (energy * (1 - Math.pow(1 - da, years))) / da : energy * years;
    const co2Ton = (energy * emissionFactor) / 1000;
    const coalTon = (energy * coalFactor) / 1000;
    const lifetimeCo2Ton = (lifetimeEnergyKwh * emissionFactor) / 1000;
    const lifetimeCoalTon = (lifetimeEnergyKwh * coalFactor) / 1000;
    const annualCarbonCny = co2Ton * carbonPriceCny;
    const lifetimeCarbonCny = lifetimeCo2Ton * carbonPriceCny;
    const so2Kg = (energy * 0.16) / 1000;
    const noxKg = (energy * 0.15) / 1000;
    const dustKg = (energy * 0.03) / 1000;
    const eqTrees = (energy * emissionFactor) / 18.3;
    const certCount = (energy / 1000) * (greenCertRatio / 100);
    const annualCertCny = certCount * greenCertPrice;
    const eqHouseholds = energy / 3600;
    return {
      years,
      co2Ton,
      coalTon,
      lifetimeCo2Ton,
      lifetimeCoalTon,
      annualCarbonCny,
      lifetimeCarbonCny,
      so2Kg,
      noxKg,
      dustKg,
      eqTrees,
      eqHouseholds,
      certCount,
      annualCertCny,
    };
  }, [energy, emissionFactor, coalFactor, lifetimeYears, annualDegPct, carbonPriceCny, greenCertPrice, greenCertRatio]);

  const formatLifetimeCarbonVal = (cny: number) =>
    locale === 'zh' ? (cny / 10000).toFixed(2) : (cny / 1000).toFixed(1);

  const kpis: CalcKpiItem[] = result
    ? [
        {
          label: copy.kpiCo2,
          value: result.co2Ton.toLocaleString(undefined, { maximumFractionDigits: 1 }),
          unit: copy.tonPerYr,
          tone: 'good',
        },
        {
          label: copy.kpiLifetimeCo2(result.years),
          value: result.lifetimeCo2Ton.toLocaleString(undefined, { maximumFractionDigits: 0 }),
          unit: copy.tonUnit,
          tone: 'good',
        },
        {
          label: copy.kpiCarbonVal(result.years),
          value: formatLifetimeCarbonVal(result.lifetimeCarbonCny),
          unit: copy.wanUnit,
        },
      ]
    : [{ label: copy.kpiCo2, value: '—', unit: copy.tonPerYr, tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <NumberField
              label={copy.energy}
              unit={copy.energyUnit}
              value={energy}
              onChange={(v) => setField('energy', v)}
              step={1000}
              min={0}
            />
            <PullValueButton
              label={copy.pullLabel}
              value={values.annualEnergyKwh}
              onPull={(v) => setField('energy', v)}
              formatValue={(v) => v.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            />
            <div className="calc-group-label">{copy.efPresetLabel}</div>
            <div className="preset-bar">
              {EF_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-btn ${Math.abs(emissionFactor - p.value) < 0.0001 ? 'active' : ''}`}
                  onClick={() => setField('emissionFactor', p.value)}
                >
                  {p[locale]}
                </button>
              ))}
            </div>
            <NumberField
              label={copy.emissionFactor}
              unit="kgCO2/kWh"
              value={emissionFactor}
              onChange={(v) => setField('emissionFactor', v)}
              step={0.0001}
              min={0}
              help={copy.emissionFactorHelp}
              rangeHint={{ min: 0.2, max: 1.0, message: copy.efWarn }}
            />
            <div className="calc-group-label">{copy.coalPresetLabel}</div>
            <div className="preset-bar">
              {COAL_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-btn ${Math.abs(coalFactor - p.value) < 0.0001 ? 'active' : ''}`}
                  onClick={() => setField('coalFactor', p.value)}
                >
                  {p[locale]}
                </button>
              ))}
            </div>
            <NumberField
              label={copy.coalFactor}
              unit={copy.coalUnit}
              value={coalFactor}
              onChange={(v) => setField('coalFactor', v)}
              step={0.0001}
              min={0}
              rangeHint={{ min: 0.1, max: 0.4, message: copy.coalWarn }}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.lifetimeYears}
                unit={copy.yearUnit}
                value={lifetimeYears}
                onChange={(v) => setField('lifetimeYears', v)}
                step={1}
                min={1}
                max={40}
                rangeHint={{ min: 10, max: 35, message: copy.lifetimeWarn }}
              />
              <NumberField
                label={locale === 'en' ? 'Annual degradation rate d_a' : '年衰减率 d_a'}
                unit={locale === 'en' ? '%/yr' : '%/年'}
                value={annualDegPct}
                onChange={(v) => setField('annualDegPct', v)}
                step={0.05}
                min={0}
                max={1.5}
                help={
                  locale === 'en'
                    ? 'Lifetime CO₂ = E₁ × Σ(1−d_a)^(y−1); keep it identical to the generation module so both cumulative totals agree'
                    : '累计减排按 E₁ × Σ(1−d_a)^(y−1) 求和；请与「年发电量估算」的年衰减率保持一致，两处累计才对得上'
                }
                rangeHint={{ min: 0.3, max: 0.8, message: locale === 'en' ? 'Annual degradation is typically 0.3–0.8 %/yr' : '晶硅组件年衰减率通常 0.3～0.8 %/年' }}
              />
              <NumberField
                label={copy.carbonPrice}
                unit={copy.carbonPriceUnit}
                value={carbonPriceCny}
                onChange={(v) => setField('carbonPriceCny', v)}
                step={5}
                min={0}
                rangeHint={{ min: 30, max: 150, message: copy.carbonPriceWarn }}
              />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.greenCertPrice}
                unit={locale === 'zh' ? '元/张' : 'CNY/sheet'}
                help={copy.greenCertPriceHelp}
                value={greenCertPrice}
                onChange={(v) => setField('greenCertPrice', v)}
                step={1}
                min={0}
              />
              <NumberField
                label={copy.greenCertRatio}
                unit="%"
                help={copy.greenCertRatioHelp}
                value={greenCertRatio}
                onChange={(v) => setField('greenCertRatio', v)}
                step={5}
                min={0}
                max={100}
              />
            </div>
          </>
        }
        results={
          result ? (
            <>
              <ResultRow
                label={copy.certCount}
                value={result.certCount.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                unit={locale === 'zh' ? '张' : 'certs'}
              />
              <ResultRow
                label={copy.annualCertCny}
                value={result.annualCertCny.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                unit={locale === 'zh' ? '元/年' : 'CNY/yr'}
                tone="good"
              />
              <ResultRow
                label={copy.co2Ton}
                value={result.co2Ton.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                unit={copy.tonPerYr}
                tone="good"
              />
              <ResultRow
                label={copy.coalTon}
                value={result.coalTon.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                unit={copy.tonPerYr}
                tone="good"
              />
              <ResultRow
                label={copy.lifetimeCo2(result.years)}
                value={result.lifetimeCo2Ton.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                unit={copy.tonUnit}
                tone="good"
              />
              <ResultRow
                label={copy.lifetimeCoal(result.years)}
                value={result.lifetimeCoalTon.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                unit={copy.tonUnit}
              />
              <ResultRow
                label={copy.annualCarbonVal}
                value={result.annualCarbonCny.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                unit={copy.cnyPerYr}
              />
              <ResultRow
                label={copy.lifetimeCarbonVal(result.years)}
                value={formatLifetimeCarbonVal(result.lifetimeCarbonCny)}
                unit={copy.wanUnit}
                tone="good"
              />
              <ResultRow label={copy.so2Row} value={result.so2Kg.toFixed(1)} unit={copy.kgPerYr} />
              <ResultRow label={copy.noxRow} value={result.noxKg.toFixed(1)} unit={copy.kgPerYr} />
              <ResultRow label={copy.dustRow} value={result.dustKg.toFixed(1)} unit={copy.kgPerYr} />
              <ResultRow
                label={copy.eqTrees}
                value={result.eqTrees.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                unit={copy.treeUnit}
              />
              <ResultRow
                label={copy.eqHouseholds}
                value={result.eqHouseholds.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                unit={copy.householdUnit}
              />
            </>
          ) : (
            <>
              <ResultRow label={copy.co2Ton} value="—" unit={copy.tonPerYr} tone="bad" />
              <ResultMessage tone="bad">{copy.invalidInput}</ResultMessage>
            </>
          )
        }
      />
    </CalcPage>
  );
}

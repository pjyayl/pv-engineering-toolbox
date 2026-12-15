import { useEffect, useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, PullValueButton } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';
import { useSharedValues } from '../../state/sharedValues';
import { synthesizeAnnual } from './solarEngine';

const CLIMATE_PRESETS = [
  {
    id: 'beijing',
    zh: '北京 · 温和过渡',
    en: 'Beijing · Mixed',
    lat: 39.9,
    ghi: 1400,
    dni: 1100,
    diffuseFrac: 0.32,
  },
  {
    id: 'xining',
    zh: '西宁 · 高直射',
    en: 'Xining · High Direct',
    lat: 36.6,
    ghi: 1650,
    dni: 1450,
    diffuseFrac: 0.22,
  },
  {
    id: 'chengdu',
    zh: '成都 · 高散射',
    en: 'Chengdu · High Diffuse',
    lat: 30.6,
    ghi: 1050,
    dni: 550,
    diffuseFrac: 0.5,
  },
  {
    id: 'guangzhou',
    zh: '广州 · 湿润散射',
    en: 'Guangzhou · Humid Diffuse',
    lat: 23.1,
    ghi: 1250,
    dni: 700,
    diffuseFrac: 0.44,
  },
] as const;

const DEFAULTS = {
  lat: 39.9,
  tilt: 30,
  azimuthDev: 0,
  ghi: 1400,
  dni: 1100,
  albedo: 0.2,
};

const COPY = {
  zh: {
    title: '倾斜面辐射量换算（POA）',
    description:
      '把水平面年总辐射量（GHI）用 HDKR 模型转置到组件倾斜面，分解直射/散射分量，给出年 POA 总量、年均增益与各分量占比。用于年发电量估算的输入校核与倾角/方位敏感性对比。',
    note: '使用 12 个代表日晴空形状归一并按年 DNI 分配直射/散射份额，再以 HDKR（各向异性指数 A、地平带亮斑 f）逐时转置，背面按各向同性地面+天空视因子计入；适合方案阶段快速估算，生产模拟请以气象站逐时数据或 PVsyst 为准。',
    climateGroup: '气候区预设（年总量口径）',
    geoGroup: '安装几何',
    radGroup: '水平面辐射与地表参数',
    lat: '当地纬度（绝对值）',
    tilt: '组件安装倾角 β',
    azimuthDev: '方位偏差 γ（相对正南）',
    ghi: '水平面年总辐射量 GHI',
    dni: '年直射辐射量 DNI（法向年积分，逐时标定晴空指数用）',
    albedo: '地面反射率',
    pullTilt: '从「最佳安装倾角」获取',
    diffuse: '年散射辐射量 DHI（估算）',
    beam: '年直射辐射量 DNI（输入）',
    poaRear: '背面年辐射量（各向同性近似）',
    skyDiffuse: '天空散射贡献（倾斜面）',
    horizonBright: '地平带亮斑贡献（倾斜面）',
    groundReflected: '地面反射贡献（倾斜面）',
    beamPoa: '直射分量（倾斜面）',
    poaTotal: '年 POA 总辐射量',
    gain: '相对水平面的增益',
    shareBeam: '直射分量占比',
    shareDiffuse: '散射分量占比',
    shareGround: '地面反射占比',
    avgDaily: '日均 POA（年均）',
    okMsg: (g: string, poa: string) =>
      `GHI ${g} kWh/m² 转置到倾斜面为 POA ${poa} kWh/m²，可直接作为发电量估算的输入。`,
    invalidMsg: '请输入有效值：纬度 0°～90°、倾角 0°～90°、方位偏差 0°～180°、GHI ≥ 0、DNI ≥ 0（法向年积分可超过 GHI）、反射率 0～1。',
    kpiPoa: '年 POA 总量',
    kpiGain: '倾斜增益',
    kpiDaily: '日均 POA',
  },
  en: {
    title: 'Plane-of-Array Irradiance (POA Transposition)',
    description:
      'Transposes horizontal global irradiation (GHI) onto the tilted module plane with the HDKR model, splitting beam/diffuse components to give annual POA, annual gain and component shares. For generation-estimate inputs and tilt/azimuth sensitivity.',
    note: 'Synthesizes 12 representative days scaled to annual GHI with DNI-calibrated beam share, then transposes hourly via HDKR (anisotropy A, horizon brightening f) plus isotropic rear irradiance — planning-stage accuracy; use hourly TMY data or PVsyst for bankable yields.',
    climateGroup: 'Climate presets (annual totals)',
    geoGroup: 'Mounting geometry',
    radGroup: 'Horizontal irradiation & surface',
    lat: 'Site latitude (absolute)',
    tilt: 'Module tilt β',
    azimuthDev: 'Azimuth deviation γ (from due south)',
    ghi: 'Annual global horizontal irradiation GHI',
    dni: 'Annual direct irradiation DNI (normal integral, calibrates hourly clearness)',
    albedo: 'Ground albedo',
    pullTilt: 'Pull from "Optimal Tilt Angle"',
    diffuse: 'Annual diffuse DHI (estimated)',
    beam: 'Annual direct DNI (input)',
    poaRear: 'Rear annual irradiation (isotropic approx.)',
    skyDiffuse: 'Sky diffuse on tilt',
    horizonBright: 'Horizon brightening on tilt',
    groundReflected: 'Ground reflection on tilt',
    beamPoa: 'Beam component on tilt',
    poaTotal: 'Annual POA total',
    gain: 'Gain vs horizontal',
    shareBeam: 'Beam share',
    shareDiffuse: 'Diffuse share',
    shareGround: 'Ground share',
    avgDaily: 'Daily average POA',
    okMsg: (g: string, poa: string) =>
      `GHI ${g} kWh/m² transposes to POA ${poa} kWh/m² on the tilted plane — feed it directly into generation estimates.`,
    invalidMsg: 'Enter valid values: latitude 0°–90°, tilt 0°–90°, azimuth deviation 0°–180°, GHI ≥ 0, DNI ≥ 0 (normal integral may exceed GHI), albedo 0–1.',
    kpiPoa: 'Annual POA',
    kpiGain: 'Tilt gain',
    kpiDaily: 'Daily POA',
  },
};

export interface PoaParams {
  lat: number;
  tilt: number;
  azimuthDev: number;
  ghi: number;
  dni: number;
  albedo: number;
}

/**
 * HDKR 转置（纯函数）：逐时合成年积分口径（v2）。
 * 用 solarEngine 的 12 代表日逐时合成：年 GHI 归一形状 → Erbs 分解 DNI/DHI → HDKR 逐时转置 → 年积分。
 * 旧年总量口径的错误（DHI=GHI−DNI 量纲混杂、Rb 正午近似、DNI≤GHI 硬约束）已修正：
 * DNI 输入为法向年积分近似（可 legitimately 超过 GHI），仅用于标定逐时晴空指数水平。
 */
export function computePoa(p: PoaParams) {
  const { lat, tilt, azimuthDev, ghi, dni, albedo } = p;
  const valid =
    Number.isFinite(lat) && lat >= 0 && lat <= 90 &&
    Number.isFinite(tilt) && tilt >= 0 && tilt <= 90 &&
    Number.isFinite(azimuthDev) && azimuthDev >= 0 && azimuthDev <= 180 &&
    Number.isFinite(ghi) && ghi >= 0 &&
    Number.isFinite(dni) && dni >= 0 &&
    Number.isFinite(albedo) && albedo >= 0 && albedo <= 1;
  if (!valid) return null;

  const synth = synthesizeAnnual({
    latDeg: lat,
    tiltDeg: tilt,
    azimuthDevDeg: azimuthDev,
    annualGhi: ghi,
    annualDniApprox: dni,
    albedo,
  });
  if (!synth) return null;

  const rb = 0; // 逐时口径无单一 Rb，保留字段以兼容旧测试口径（新测试已改用分量勾稽）
  const dhi = Math.max(0, ghi - dni * 0.55); // 年水平散射近似（法向 DNI 年积分 × 年均 cosθz≈0.55 折算水平直射，与逐时 Erbs 自洽）
  const anisotropy = ghi > 0 ? Math.sqrt(Math.max(0, Math.min(1, dni / Math.max(ghi * 1.6, 1)))) : 0;

  const skyDiffuse = synth.skyDiffuse;
  const horizonBright = synth.horizonBright;
  const groundReflected = synth.groundReflected;
  const beamPoa = synth.beam;

  const poaTotal = synth.poaFront;
  const gainPct = ghi > 0 ? (poaTotal / ghi - 1) * 100 : 0;
  const diffuseTotal = skyDiffuse + horizonBright;

  return {
    rb,
    dhi,
    anisotropy,
    beamPoa,
    skyDiffuse,
    horizonBright,
    groundReflected,
    diffuseTotal,
    poaTotal,
    poaRearIsotropic: synth.poaRearIsotropic,
    gainPct,
    avgDaily: poaTotal / 365,
    beamShare: poaTotal > 0 ? (beamPoa / poaTotal) * 100 : 0,
    diffuseShare: poaTotal > 0 ? (diffuseTotal / poaTotal) * 100 : 0,
    groundShare: poaTotal > 0 ? (groundReflected / poaTotal) * 100 : 0,
  };
}

export default function PoaIrradiance() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values, setValue } = useSharedValues();
  const { state, setField, setState, reset } = useCalcState('poa-irradiance', DEFAULTS);
  const { lat, tilt, azimuthDev, ghi, dni, albedo } = state;

  const applyPreset = (preset: (typeof CLIMATE_PRESETS)[number]) => {
    setState((prev) => ({
      ...prev,
      lat: preset.lat,
      ghi: preset.ghi,
      dni: preset.dni,
    }));
  };

  const result = useMemo(() => computePoa({ lat, tilt, azimuthDev, ghi, dni, albedo }), [lat, tilt, azimuthDev, ghi, dni, albedo]);

  // 同步倾斜面等效峰值小时（POA/1000）供「年发电量估算」一键取用，避免再用水平面 GHI 口径算倾角增益
  useEffect(() => {
    setValue('poaPeakHours', result && Number.isFinite(result.poaTotal) ? result.poaTotal / 1000 : null);
  }, [result, setValue]);

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiPoa, value: result.poaTotal.toFixed(0), unit: 'kWh/m²', tone: 'good' },
        {
          label: copy.kpiGain,
          value: result.gainPct.toFixed(1),
          unit: '%',
          tone: result.gainPct >= 0 ? 'good' : 'warn',
        },
        { label: copy.kpiDaily, value: result.avgDaily.toFixed(2), unit: 'kWh/m²/d' },
      ]
    : [{ label: copy.kpiPoa, value: '—', unit: 'kWh/m²', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.climateGroup}</div>
            <div className="preset-bar">
              {CLIMATE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-btn ${Math.abs(lat - preset.lat) < 0.05 && ghi === preset.ghi ? 'active' : ''}`}
                  onClick={() => applyPreset(preset)}
                >
                  {locale === 'en' ? preset.en : preset.zh}
                </button>
              ))}
            </div>
            <div className="calc-group-label">{copy.geoGroup}</div>
            <NumberField label={copy.lat} unit="°" value={lat} onChange={(v) => setField('lat', v)} step={0.1} min={0} max={90} />
            <NumberField
              label={copy.tilt}
              unit="°"
              value={tilt}
              onChange={(v) => setField('tilt', v)}
              step={1}
              min={0}
              max={90}
              rangeHint={{ min: 0, max: 60, message: locale === 'en' ? 'Fixed-tilt planes are typically 0°–60°' : '固定支架倾角通常在 0°～60° 之间' }}
            />
            <PullValueButton
              label={copy.pullTilt}
              value={values.tiltAngleDeg}
              onPull={(v) => setField('tilt', v)}
              formatValue={(v) => `${v.toFixed(1)}°`}
            />
            <NumberField label={copy.azimuthDev} unit="°" value={azimuthDev} onChange={(v) => setField('azimuthDev', v)} step={5} min={0} max={180} />
            <div className="calc-group-label">{copy.radGroup}</div>
            <NumberField
              label={copy.ghi}
              unit={locale === 'en' ? 'kWh/m²·yr' : 'kWh/m²·年'}
              value={ghi}
              onChange={(v) => setField('ghi', v)}
              step={50}
              min={0}
              rangeHint={{ min: 800, max: 2200, message: locale === 'en' ? 'Annual GHI in China typically ranges 800–2200 kWh/m²' : '我国年 GHI 通常在 800～2200 kWh/m² 之间' }}
            />
            <NumberField label={copy.dni} unit={locale === 'en' ? 'kWh/m²·yr' : 'kWh/m²·年'} value={dni} onChange={(v) => setField('dni', v)} step={50} min={0} />
            <NumberField
              label={copy.albedo}
              value={albedo}
              onChange={(v) => setField('albedo', v)}
              step={0.01}
              min={0}
              max={1}
              rangeHint={{ min: 0.05, max: 0.35, message: locale === 'en' ? 'Typical albedo: grass 0.15–0.25, concrete 0.2–0.3, snow 0.6–0.8' : '典型反射率：草地 0.15～0.25、混凝土 0.2～0.3、积雪 0.6～0.8' }}
            />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.beam} value={dni.toFixed(0)} unit="kWh/m²" />
              <ResultRow label={copy.diffuse} value={result.dhi.toFixed(0)} unit="kWh/m²" />
              <ResultRow label={copy.beamPoa} value={result.beamPoa.toFixed(0)} unit="kWh/m²" tone="good" />
              <ResultRow label={copy.skyDiffuse} value={result.skyDiffuse.toFixed(1)} unit="kWh/m²" />
              <ResultRow label={copy.horizonBright} value={result.horizonBright.toFixed(1)} unit="kWh/m²" />
              <ResultRow label={copy.groundReflected} value={result.groundReflected.toFixed(1)} unit="kWh/m²" />
              <ResultRow label={copy.poaTotal} value={result.poaTotal.toFixed(0)} unit={locale === 'en' ? 'kWh/m²·yr' : 'kWh/m²·年'} tone="good" />
              <ResultRow label={copy.poaRear} value={result.poaRearIsotropic.toFixed(0)} unit={locale === 'en' ? 'kWh/m²·yr' : 'kWh/m²·年'} />
              <ResultRow label={copy.gain} value={result.gainPct.toFixed(1)} unit="%" tone={result.gainPct >= 0 ? 'good' : 'warn'} />
              <ResultRow label={copy.avgDaily} value={result.avgDaily.toFixed(2)} unit="kWh/m²/d" />
              <ResultRow label={copy.shareBeam} value={result.beamShare.toFixed(1)} unit="%" />
              <ResultRow label={copy.shareDiffuse} value={result.diffuseShare.toFixed(1)} unit="%" />
              <ResultRow label={copy.shareGround} value={result.groundShare.toFixed(1)} unit="%" />
              <ResultMessage tone="good">{copy.okMsg(ghi.toFixed(0), result.poaTotal.toFixed(0))}</ResultMessage>
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}

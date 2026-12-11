import { useEffect, useMemo } from 'react';
import { CalcPage, CalcGrid, CalcKpiItem, ResultRow, ResultMessage } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useSharedValues } from '../../state/sharedValues';
import { useCalcState } from '../../hooks/useCalcState';

const toRad = (d: number) => (d * Math.PI) / 180;

const CITY_PRESETS = [
  { id: 'bj', lat: 39.9, zh: '北京 39.9°', en: 'Beijing 39.9°' },
  { id: 'sh', lat: 31.2, zh: '上海 31.2°', en: 'Shanghai 31.2°' },
  { id: 'gz', lat: 23.1, zh: '广州 23.1°', en: 'Guangzhou 23.1°' },
  { id: 'cd', lat: 30.6, zh: '成都 30.6°', en: 'Chengdu 30.6°' },
  { id: 'hrb', lat: 45.8, zh: '哈尔滨 45.8°', en: 'Harbin 45.8°' },
  { id: 'urc', lat: 43.8, zh: '乌鲁木齐 43.8°', en: 'Urumqi 43.8°' },
  { id: 'lxa', lat: 29.7, zh: '拉萨 29.7°', en: 'Lhasa 29.7°' },
  { id: 'sg', lat: 1.3, zh: '新加坡 1.3°', en: 'Singapore 1.3°' },
  { id: 'muc', lat: 48.1, zh: '慕尼黑 48.1°', en: 'Munich 48.1°' },
] as const;

const DEFAULTS = {
  lat: 34,
  hemisphere: 'north' as 'north' | 'south',
  bias: 'annual',
  azimuthDeg: 0,
  candidateTilt: 15,
};

function computeNoonCos(latDeg: number, declDeg: number, tiltDeg: number, azimuthDeg: number) {
  // 正午太阳高度角与方位（天顶角余弦：cosθ = sinδ·(sinφ·cosβ - cosφ·sinβ·cosγ) + cosδ·(cosφ·cosβ + sinφ·sinβ·cosγ)）
  const phi = toRad(latDeg);
  const delta = toRad(declDeg);
  const beta = toRad(tiltDeg);
  const gamma = toRad(azimuthDeg);
  const cosTheta =
    Math.sin(delta) * (Math.sin(phi) * Math.cos(beta) - Math.cos(phi) * Math.sin(beta) * Math.cos(gamma)) +
    Math.cos(delta) * (Math.cos(phi) * Math.cos(beta) + Math.sin(phi) * Math.sin(beta) * Math.cos(gamma));
  return Math.max(0, cosTheta);
}

const COPY = {
  zh: {
    title: '组件最佳安装倾角估算',
    description:
      '按当地纬度的经验公式估算固定支架光伏阵列的最优倾角，并支持对比屋面实际可做倾角（5°/10°/15°/20°/最优角）与方位角偏差 γ 在冬至/二分/夏至正午的太阳入射捕获效率。',
    note: '经验公式基于纬度分段拟合，仅为方案阶段快速估算；对比表的“正午平均入射因子”用于直观评估屋面受限采用低倾角时的折损趋势，精确发电量仍应以逐时辐照模拟软件为准。建议倾角与纬度已自动同步。',
    cityPresets: '典型城市纬度预设',
    lat: '当地纬度（绝对值）',
    hemisphere: '所在半球',
    hemiNorth: '北半球',
    hemiSouth: '南半球',
    bias: '设计偏向',
    biasAnnual: '全年发电量最优（默认）',
    biasWinter: '偏重冬季发电（如离网冬季负荷较高）',
    biasSummer: '偏重夏季发电（如夏季负荷较高/避免冬季积雪）',
    azimuthDeg: '阵列方位角偏差 γ（相对正南/北）',
    azimuthHelp: '0° 为正南（北半球），东西向偏转取绝对值（如东南/西南 30°）',
    candidateTilt: '工程拟用/屋面受限倾角 β_act',
    base: '经验公式基础倾角',
    tilt: '建议最优安装倾角',
    azimuthAdjTilt: '方位角修正建议倾角',
    winterNoon: '冬至日正午太阳高度角',
    equinoxNoon: '春/秋分正午太阳高度角',
    summerNoon: '夏至日正午太阳高度角',
    candidateRel: '拟用倾角正午相对捕获率（vs 最优角）',
    tableTitle: '多倾角正午直射捕获率对照（当前纬度 & 方位角）',
    colTilt: '倾角',
    colWinter: '冬至 cosθ',
    colEquinox: '二分 cosθ',
    colSummer: '夏至 cosθ',
    colRel: '相对最优',
    optTag: '最优',
    kpiTilt: '建议最优倾角',
    kpiCandidateRel: '拟用角相对捕获',
    kpiWinter: '冬至正午高度角',
    lowTiltWarn: '建议倾角低于 10°：平屋面低倾角容易积灰与雨水滞留，工程中常取不小于 5°～10° 以兼顾自清洁。',
    warn: '实际倾角还需结合屋面结构条件、组件间距（参见阵列间距计算）、限高要求等综合确定。',
    invalidMsg: '请输入有效的纬度（0°～90°）、方位角偏差（0°～90°）与拟用倾角（0°～90°）。',
  },
  en: {
    title: 'Optimal Tilt Angle Estimate',
    description:
      'Estimates optimal fixed-tilt angle from latitude with seasonal bias, and compares candidate roof tilts (5°/10°/15°/20°/optimal) and azimuth deviation γ across winter, equinox, and summer noon solar capture.',
    note: 'The empirical formula is a planning-stage fit; the noon cosine capture table illustrates relative geometric loss when roof constraints force a lower tilt. Recommended tilt and site latitude are automatically synced.',
    cityPresets: 'Representative city latitude presets',
    lat: 'Site latitude (absolute value)',
    hemisphere: 'Hemisphere',
    hemiNorth: 'Northern',
    hemiSouth: 'Southern',
    bias: 'Design bias',
    biasAnnual: 'Maximize annual generation (default)',
    biasWinter: 'Favor winter generation (e.g. higher off-grid winter load)',
    biasSummer: 'Favor summer generation (e.g. higher summer load / avoid winter snow buildup)',
    azimuthDeg: 'Array azimuth deviation γ (from due S/N)',
    azimuthHelp: '0° = due south (NH); enter deviation magnitude (e.g. 30° SE/SW)',
    candidateTilt: 'Candidate / roof-limited tilt β_act',
    base: 'Base tilt from empirical formula',
    tilt: 'Recommended optimal tilt',
    azimuthAdjTilt: 'Azimuth-adjusted suggested tilt',
    winterNoon: 'Winter solstice noon sun altitude',
    equinoxNoon: 'Equinox noon sun altitude',
    summerNoon: 'Summer solstice noon sun altitude',
    candidateRel: 'Candidate tilt relative noon capture',
    tableTitle: 'Multi-tilt noon cosine capture comparison',
    colTilt: 'Tilt',
    colWinter: 'Winter',
    colEquinox: 'Equinox',
    colSummer: 'Summer',
    colRel: 'vs Opt.',
    optTag: 'Opt',
    kpiTilt: 'Optimal Tilt',
    kpiCandidateRel: 'Candidate Capture',
    kpiWinter: 'Winter Noon Alt',
    lowTiltWarn: 'Recommended tilt is below 10°: very low tilt can cause dust accumulation and water pooling; ≥5°–10° is commonly kept for self-cleaning.',
    warn: 'The final tilt should also account for roof structural constraints, module spacing (see Row Spacing calculator), and height restrictions.',
    invalidMsg: 'Enter valid latitude (0°–90°), azimuth deviation (0°–90°), and candidate tilt (0°–90°).',
  },
};

export default function OptimalTilt() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { setValue } = useSharedValues();
  const { state, setField, reset } = useCalcState('optimal-tilt', DEFAULTS);
  const { lat, hemisphere, bias, azimuthDeg, candidateTilt } = state;

  const isValid =
    Number.isFinite(lat) &&
    lat >= 0 &&
    lat <= 90 &&
    Number.isFinite(azimuthDeg) &&
    azimuthDeg >= 0 &&
    azimuthDeg <= 90 &&
    Number.isFinite(candidateTilt) &&
    candidateTilt >= 0 &&
    candidateTilt <= 90;

  const result = useMemo(() => {
    if (!isValid) return null;
    let base: number;
    if (lat <= 25) base = 0.87 * lat;
    else if (lat <= 40) base = 21.75 + 0.7833 * (lat - 25);
    else if (lat <= 50) base = 33.5 + 0.78 * (lat - 40);
    else base = 41.3 + 0.3 * (lat - 50);

    let offset = 0;
    if (bias === 'winter') offset = 15;
    if (bias === 'summer') offset = -15;
    const tilt = Math.max(0, Math.min(90, base + offset));
    const azimuthAdjTilt = tilt * Math.cos(toRad(azimuthDeg));

    // 南半球季节与北半球互换：冬至对应赤纬 +23.45°、夏至对应 −23.45°，正午高度角相应互换
    const south = hemisphere === 'south';
    const winterDecl = south ? 23.45 : -23.45;
    const summerDecl = south ? -23.45 : 23.45;

    const winterNoon = Math.max(0, 90 - lat - Math.abs(winterDecl));
    const equinoxNoon = 90 - lat;
    const summerNoon = 90 - Math.abs(lat - Math.abs(summerDecl));

    const avgCos = (t: number) => {
      const w = computeNoonCos(lat, winterDecl, t, azimuthDeg);
      const eq = computeNoonCos(lat, 0, t, azimuthDeg);
      const s = computeNoonCos(lat, summerDecl, t, azimuthDeg);
      return { w, eq, s, avg: (w + 2 * eq + s) / 4 };
    };

    const optPerf = avgCos(tilt);
    const candPerf = avgCos(candidateTilt);
    const candRelPct = optPerf.avg > 1e-6 ? (candPerf.avg / optPerf.avg) * 100 : 100;

    const angles = [5, 10, 15, 20, Math.round(tilt * 10) / 10]
      .filter((a, idx, arr) => arr.findIndex((b) => Math.abs(a - b) < 0.05) === idx)
      .sort((a, b) => a - b);
    const table = angles.map((a, idx) => {
      const p = avgCos(a);
      return {
        key: `${idx}-${a}`,
        angle: a,
        isOpt: Math.abs(a - Math.round(tilt * 10) / 10) < 0.05,
        w: p.w,
        eq: p.eq,
        s: p.s,
        relPct: optPerf.avg > 1e-6 ? (p.avg / optPerf.avg) * 100 : 100,
      };
    });

    return { base, tilt, azimuthAdjTilt, winterNoon, equinoxNoon, summerNoon, candRelPct, table };
  }, [isValid, lat, hemisphere, bias, azimuthDeg, candidateTilt]);

  useEffect(() => {
    setValue('tiltAngleDeg', result && Number.isFinite(result.tilt) ? result.tilt : null);
    setValue('siteLatitudeDeg', isValid ? lat : null);
  }, [result, isValid, lat, setValue]);

  const kpis: CalcKpiItem[] = [
    { label: copy.kpiTilt, value: result ? result.tilt.toFixed(1) : '—', unit: result ? '°' : undefined, tone: result ? 'good' : 'bad' },
    {
      label: `${copy.kpiCandidateRel} (${Number.isFinite(candidateTilt) ? candidateTilt.toFixed(0) : '-'}°)`,
      value: result ? result.candRelPct.toFixed(1) : '—',
      unit: result ? '%' : undefined,
      tone: result ? (result.candRelPct >= 95 ? 'good' : 'warn') : 'bad',
    },
    { label: copy.kpiWinter, value: result ? result.winterNoon.toFixed(1) : '—', unit: result ? '°' : undefined },
  ];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.cityPresets}</div>
            <div className="preset-bar">
              {CITY_PRESETS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`preset-btn ${Math.abs(lat - c.lat) < 0.05 ? 'active' : ''}`}
                  onClick={() => setField('lat', c.lat)}
                >
                  {locale === 'en' ? c.en : c.zh}
                </button>
              ))}
            </div>
            <NumberField
              label={copy.lat}
              unit="°"
              value={lat}
              onChange={(v) => setField('lat', v)}
              step={0.1}
              min={0}
              max={90}
              rangeHint={{ min: 0, max: 90, message: locale === 'en' ? 'Latitude must be between 0° and 90°' : '纬度绝对值应处于 0°～90° 之间' }}
            />
            <SelectField
              label={copy.hemisphere}
              value={hemisphere}
              onChange={(v) => setField('hemisphere', v as 'north' | 'south')}
              options={[
                { value: 'north', label: copy.hemiNorth },
                { value: 'south', label: copy.hemiSouth },
              ]}
            />
            <SelectField
              label={copy.bias}
              value={bias}
              onChange={(v) => setField('bias', v)}
              options={[
                { value: 'annual', label: copy.biasAnnual },
                { value: 'winter', label: copy.biasWinter },
                { value: 'summer', label: copy.biasSummer },
              ]}
            />
            <NumberField
              label={copy.azimuthDeg}
              unit="°"
              value={azimuthDeg}
              onChange={(v) => setField('azimuthDeg', v)}
              step={5}
              min={0}
              max={90}
              help={copy.azimuthHelp}
              rangeHint={{ min: 0, max: 45, message: locale === 'en' ? 'Azimuth deviation >45° significantly reduces optimal tilt' : '方位角偏离正南超过 45° 时建议适当降低安装倾角' }}
            />
            <NumberField
              label={copy.candidateTilt}
              unit="°"
              value={candidateTilt}
              onChange={(v) => setField('candidateTilt', v)}
              step={1}
              min={0}
              max={90}
            />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.base} value={result.base.toFixed(1)} unit="°" />
              <ResultRow label={copy.tilt} value={result.tilt.toFixed(1)} unit="°" tone="good" />
              {azimuthDeg > 0 ? (
                <ResultRow label={copy.azimuthAdjTilt} value={result.azimuthAdjTilt.toFixed(1)} unit="°" />
              ) : null}
              <ResultRow label={copy.candidateRel} value={result.candRelPct.toFixed(1)} unit="%" tone={result.candRelPct >= 95 ? 'good' : 'warn'} />
              <ResultRow label={copy.winterNoon} value={result.winterNoon.toFixed(1)} unit="°" />
              <ResultRow label={copy.equinoxNoon} value={result.equinoxNoon.toFixed(1)} unit="°" />
              <ResultRow label={copy.summerNoon} value={result.summerNoon.toFixed(1)} unit="°" />

              <div className="calc-group-label">{copy.tableTitle}</div>
              <table className="calc-subtable">
                <thead>
                  <tr>
                    <th>{copy.colTilt}</th>
                    <th>{copy.colWinter}</th>
                    <th>{copy.colEquinox}</th>
                    <th>{copy.colSummer}</th>
                    <th>{copy.colRel}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.table.map((row) => (
                    <tr key={row.key}>
                      <td>{row.isOpt ? `${row.angle.toFixed(1)}° (${copy.optTag})` : `${row.angle.toFixed(0)}°`}</td>
                      <td>{(row.w * 100).toFixed(1)}%</td>
                      <td>{(row.eq * 100).toFixed(1)}%</td>
                      <td>{(row.s * 100).toFixed(1)}%</td>
                      <td>{row.relPct.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {result.tilt < 10 ? <ResultMessage tone="warn">{copy.lowTiltWarn}</ResultMessage> : null}
              <ResultMessage tone="warn">{copy.warn}</ResultMessage>
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}

import { useEffect, useMemo } from 'react';
import { CalcPage, CalcGrid, CalcKpiItem, ResultRow, ResultMessage } from '../../components/CalcPanel';
import { NumberField, SelectField, PullValueButton } from '../../components/fields';
import RowSpacingDiagram from '../../components/visuals/RowSpacingDiagram';
import { useLocale } from '../../i18n/LocaleContext';
import { useSharedValues } from '../../state/sharedValues';
import { useCalcState } from '../../hooks/useCalcState';

const toRad = (d: number) => (d * Math.PI) / 180;
const toDeg = (r: number) => (r * 180) / Math.PI;

const MODULE_LENGTH_PRESETS = [
  { id: '1p-182', value: 2.28, zh: '1P 竖装 2.28m', en: '1P Portrait 2.28m' },
  { id: '1p-210r', value: 2.38, zh: '1P 竖装 2.38m', en: '1P Portrait 2.38m' },
  { id: '2p-182', value: 4.6, zh: '2P 竖装 4.60m', en: '2P Portrait 4.60m' },
  { id: '1l-182', value: 1.13, zh: '1P 横装 1.13m', en: '1P Landscape 1.13m' },
] as const;

const HOUR_ANGLE_PRESETS = [
  { id: '9-15', omega: 45, zh: '9:00–15:00（时角 ±45°）', en: '9:00–15:00 (hour angle ±45°)' },
  { id: '830-1530', omega: 52.5, zh: '8:30–15:30（时角 ±52.5°）', en: '8:30–15:30 (hour angle ±52.5°)' },
  { id: '8-16', omega: 60, zh: '8:00–16:00（时角 ±60°）', en: '8:00–16:00 (hour angle ±60°)' },
  { id: '10-14', omega: 30, zh: '10:00–14:00（时角 ±30°）', en: '10:00–14:00 (hour angle ±30°)' },
  { id: 'custom', omega: null, zh: '自定义时角 ω', en: 'Custom hour angle ω' },
] as const;

const DEFAULTS = {
  L: 2.28,
  beta: 30,
  lat: 34,
  hemisphere: 'north',
  azimuthDeg: 0,
  preset: '9-15',
  customOmega: 45,
  terrainSlopeDeg: 0,
  targetD: 0,
};

const COPY = {
  zh: {
    title: '阵列前后排间距计算',
    description:
      '按冬至日（北半球 12月）或冬至日（南半球 6月）临界时刻的太阳高度角与方位角，估算固定倾角光伏阵列前后排不产生阴影遮挡所需的最小间距，支持方位角偏差 γ 与日照时长限制校核。',
    note: '当阵列偏离正南/正北方向（γ ≠ 0°）时，上/下午阴影投影不再对称，程序自动取保证时段两端（-ω 与 +ω）较不利一侧的垂直净距作为控制值。算出的行中心距与 GCR 已自动同步。',
    presetLabel: '常见支架斜长预设',
    L: '组件/支架斜长 L',
    beta: '安装倾角 β',
    pullTilt: '从「组件最佳安装倾角估算」获取倾角',
    lat: '当地纬度（绝对值）',
    latHelp: '请输入纬度绝对值（0°–90°），南北半球在下方单独选择',
    pullLat: '从「组件最佳安装倾角估算」获取纬度',
    hemisphere: '所在半球',
    north: '北半球（按 12 月冬至日计算）',
    south: '南半球（按 6 月当地冬至日计算）',
    azimuthDeg: '阵列方位角偏差 γ（偏西为正/偏东为负）',
    azimuthHelp: '0° 为正南（北半球）或正北（南半球），范围 -90°～+90°',
    preset: '保证无遮挡时段',
    presetHelp: '保证时段越宽，所需间距越大，但全年有效发电时长也越长',
    customOmega: '自定义太阳时角 ω',
    customOmegaHelp: '正午 12:00 为 0°，每小时对应 15°（如 9:00/15:00 为 45°）',
    terrainSlope: '地形坡度 αg（后排高程差）',
    terrainSlopeHelp: '正值=后排更高需更大间距，负值=下坡可减小；平地填 0',
    targetD: '拟定净间距 D（用于近遮挡损失估算，0=按最小间距）',
    slopeDelta: '坡度修正增量（相对平地）',
    shadeLossEst: '冬至近遮挡损失估算（方向性）',
    h: '太阳高度角 h',
    aNorth: '太阳方位角 |A|（偏正南）',
    aSouth: '太阳方位角 |A|（偏正北）',
    daylightInfo: '临界日日照时长 / 最大日出时角',
    govSide: '控制间距临界时刻',
    sideSym: '上/下午对称（正朝赤道）',
    sidePm: '下午侧控制（阵列偏西）',
    sideAm: '上午侧控制（阵列偏东）',
    H: '阵列抬高高度 H',
    projW: '阵列水平投影宽 L·cosβ',
    D: '前后排净间距 D',
    pitch: '桩（行）中心距 Pitch',
    gcr: '地面覆盖率 GCR (L/Pitch)',
    dhRatio: '遮挡距高比 D/H',
    kpiD: '前后净间距 D',
    kpiPitch: '行中心距 Pitch',
    kpiGcr: '地面覆盖率 GCR',
    errorMsg: '所选时段对应临界日太阳高度角为负（该时刻太阳尚未升起），请缩小保证时段或检查纬度输入。',
    invalidMsg: '请输入有效的正斜长 L（>0）、倾角 β（0°–90°）、纬度（0°–90°）、方位角偏差（-90°～+90°）与时角 ω（0°–90°）。',
    sunLabel: '太阳光线',
  },
  en: {
    title: 'Row-to-Row Spacing',
    description:
      'Estimates minimum front-to-back spacing for fixed-tilt PV rows on local winter solstice, supporting array azimuth deviation γ (taking the governing morning/afternoon edge) and critical-day daylight limits.',
    note: 'When an array deviates from due south/north (γ ≠ 0°), morning (-ω) and afternoon (+ω) shadow projections are asymmetric — the larger perpendicular clearance governs. Row pitch and GCR are synced for downstream layout tools.',
    presetLabel: 'Common slope length presets',
    L: 'Module/mount slope length L',
    beta: 'Tilt angle β',
    pullTilt: 'Pull tilt from "Optimal Tilt Angle Estimate"',
    lat: 'Site latitude (abs.)',
    latHelp: 'Enter the absolute latitude (0°–90°); pick hemisphere below',
    pullLat: 'Pull latitude from "Optimal Tilt Angle Estimate"',
    hemisphere: 'Hemisphere',
    north: 'Northern (Dec winter solstice)',
    south: 'Southern (Jun local winter solstice)',
    azimuthDeg: 'Array azimuth deviation γ (+West / -East)',
    azimuthHelp: '0° = due south (NH) or due north (SH), range -90° to +90°',
    preset: 'Guaranteed shadow-free window',
    presetHelp: 'A wider window needs more spacing, but yields more usable generation hours per year',
    customOmega: 'Custom solar hour angle ω',
    customOmegaHelp: 'Solar noon is 0°, 15° per hour away from noon (e.g. 9:00/15:00 = 45°)',
    terrainSlope: 'Terrain slope αg (rear-row elevation)',
    terrainSlopeHelp: 'Positive = rear row higher (needs more spacing); negative = downslope (less); 0 for flat',
    targetD: 'Candidate clear spacing D (for near-shading loss; 0 = use minimum)',
    slopeDelta: 'Slope correction vs flat',
    shadeLossEst: 'Winter near-shading loss (indicative)',
    h: 'Solar altitude angle h',
    aNorth: 'Solar azimuth |A| (from due south)',
    aSouth: 'Solar azimuth |A| (from due north)',
    daylightInfo: 'Critical-day daylight / max sunrise ω_max',
    govSide: 'Governing window edge',
    sideSym: 'Symmetric (due S/N)',
    sidePm: 'Afternoon edge (west-facing)',
    sideAm: 'Morning edge (east-facing)',
    H: 'Row elevation height H',
    projW: 'Row horizontal projection L·cosβ',
    D: 'Net front-to-back clearance D',
    pitch: 'Row (post) center-to-center pitch',
    gcr: 'Ground coverage ratio GCR (L/Pitch)',
    dhRatio: 'Clearance-to-height ratio D/H',
    kpiD: 'Net Clearance D',
    kpiPitch: 'Row Pitch',
    kpiGcr: 'GCR',
    errorMsg: 'The sun angle at the chosen critical window is negative (the sun has not risen yet) — narrow the window or check the latitude.',
    invalidMsg: 'Enter valid inputs: L > 0, tilt β (0°–90°), latitude (0°–90°), azimuth γ (-90° to +90°), and hour angle ω (0°–90°).',
    sunLabel: 'sun ray',
  },
};

export default function RowSpacing() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values, setValue } = useSharedValues();
  const { state, setField, reset } = useCalcState('row-spacing', DEFAULTS);
  const { L, beta, lat, hemisphere, azimuthDeg, preset, customOmega, terrainSlopeDeg, targetD } = state;

  const selectedPreset = HOUR_ANGLE_PRESETS.find((p) => p.id === preset) ?? HOUR_ANGLE_PRESETS[0];
  const omega = selectedPreset.omega ?? customOmega;

  const isValid =
    Number.isFinite(L) &&
    L > 0 &&
    Number.isFinite(beta) &&
    beta >= 0 &&
    beta <= 90 &&
    Number.isFinite(lat) &&
    lat >= 0 &&
    lat <= 90 &&
    Number.isFinite(azimuthDeg) &&
    azimuthDeg >= -90 &&
    azimuthDeg <= 90 &&
    Number.isFinite(omega) &&
    omega >= 0 &&
    omega <= 90 &&
    Number.isFinite(terrainSlopeDeg) &&
    terrainSlopeDeg >= -30 &&
    terrainSlopeDeg <= 30 &&
    Number.isFinite(targetD) &&
    targetD >= 0;

  const result = useMemo(() => {
    if (!isValid) return { status: 'invalid' as const };
    const signedLat = hemisphere === 'south' ? -lat : lat;
    const decl = hemisphere === 'south' ? 23.45 : -23.45;
    const phi = toRad(signedLat);
    const delta = toRad(decl);
    const omegaR = toRad(omega);

    const cosOmegaMax = -Math.tan(phi) * Math.tan(delta);
    const omegaMaxDeg = cosOmegaMax >= 1 ? 0 : cosOmegaMax <= -1 ? 180 : toDeg(Math.acos(cosOmegaMax));
    const daylightHours = (2 * omegaMaxDeg) / 15;

    const sinH = Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.cos(omegaR);
    const h = Math.asin(Math.min(1, Math.max(-1, sinH)));
    if (h <= 1e-6) return { status: 'belowHorizon' as const };

    const denom = Math.cos(h) * Math.cos(phi);
    let cosAzimuthFromEquator = 1;
    if (denom > 1e-9) {
      const cosAFromSouth = (Math.sin(h) * Math.sin(phi) - Math.sin(delta)) / denom;
      cosAzimuthFromEquator = hemisphere === 'south' ? -cosAFromSouth : cosAFromSouth;
    }
    const A = Math.acos(Math.min(1, Math.max(-1, cosAzimuthFromEquator)));

    const gammaR = toRad(azimuthDeg);
    const cosAm = Math.max(0, Math.cos(-A - gammaR));
    const cosPm = Math.max(0, Math.cos(A - gammaR));
    const governingCos = Math.max(cosAm, cosPm);
    const govSide = Math.abs(azimuthDeg) < 0.05 ? 'sym' : cosPm >= cosAm ? 'pm' : 'am';

    const betaR = toRad(beta);
    const H = L * Math.sin(betaR);
    const projW = L * Math.cos(betaR);
    // 地形坡度修正：后排高程抬升 Δz = pitch·tan(αg) 使等效遮挡高增加，净距需求近似按
    // D_slope ≈ D_flat + pitch·tan(αg)·cos(A)/tan(h) 迭代一次（小坡度线性化，±30° 内可用）
    const Dflat = Math.max(0, (H * governingCos) / Math.tan(h));
    const slopeRad = toRad(terrainSlopeDeg);
    const slopeCorr = (terrainSlopeDeg !== 0)
      ? ((Dflat + projW) * Math.tan(slopeRad) * governingCos) / Math.tan(h)
      : 0;
    const D = Math.max(0, Dflat + slopeCorr);
    const pitch = D + projW;
    // 近遮挡损失方向性估算（冬至临界时刻）：拟定间距 < 最小间距时，按高度角缺口比例估算直射遮挡份额
    const effectiveD = targetD > 0 ? targetD : D;
    const shadeLossPct = effectiveD < D && D > 0 ? Math.min(100, ((D - effectiveD) / D) * 100 * 0.5) : 0;
    const gcr = pitch > 0 ? (L / pitch) * 100 : 0;
    const dhRatio = H > 1e-6 ? D / H : 0;

    return {
      status: 'ok' as const,
      hDeg: toDeg(h),
      ADeg: toDeg(A),
      omegaMaxDeg,
      daylightHours,
      govSide,
      H,
      projW,
      D,
      Dflat,
      slopeCorr,
      shadeLossPct,
      pitch,
      gcr,
      dhRatio,
    };
  }, [isValid, L, beta, lat, hemisphere, azimuthDeg, omega, terrainSlopeDeg, targetD]);

  const okResult = result.status === 'ok' ? result : null;

  useEffect(() => {
    setValue('rowPitchM', okResult && Number.isFinite(okResult.pitch) ? okResult.pitch : null);
    setValue('gcrPct', okResult && Number.isFinite(okResult.gcr) ? okResult.gcr : null);
  }, [okResult, setValue]);

  const kpis: CalcKpiItem[] = [
    { label: copy.kpiD, value: okResult ? okResult.D.toFixed(2) : '—', unit: okResult ? 'm' : undefined, tone: okResult ? 'good' : 'bad' },
    { label: copy.kpiPitch, value: okResult ? okResult.pitch.toFixed(2) : '—', unit: okResult ? 'm' : undefined, tone: okResult ? 'good' : 'bad' },
    { label: copy.kpiGcr, value: okResult ? okResult.gcr.toFixed(1) : '—', unit: okResult ? '%' : undefined },
  ];

  const govSideText = okResult
    ? okResult.govSide === 'sym'
      ? copy.sideSym
      : okResult.govSide === 'pm'
        ? copy.sidePm
        : copy.sideAm
    : '';

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <div className="calc-diagram-wrap">
        <RowSpacingDiagram
          beta={Number.isFinite(beta) ? beta : 30}
          labels={{
            L: Number.isFinite(L) && L > 0 ? `L=${L.toFixed(2)}m` : 'L=-',
            H: `H=${okResult ? okResult.H.toFixed(2) : '-'}m`,
            D: `D=${okResult ? okResult.D.toFixed(2) : '-'}m`,
            pitch: `pitch=${okResult ? okResult.pitch.toFixed(2) : '-'}m`,
            sun: copy.sunLabel,
          }}
        />
      </div>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.presetLabel}</div>
            <div className="preset-bar">
              {MODULE_LENGTH_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-btn ${Math.abs(L - p.value) < 0.005 ? 'active' : ''}`}
                  onClick={() => setField('L', p.value)}
                >
                  {locale === 'en' ? p.en : p.zh}
                </button>
              ))}
            </div>
            <NumberField
              label={copy.L}
              unit="m"
              value={L}
              onChange={(v) => setField('L', v)}
              step={0.01}
              min={0.1}
              rangeHint={{
                min: 0.5,
                max: 12,
                message: locale === 'en' ? 'Slope length is typically 0.5–12 m' : '支架斜长通常在 0.5～12 m 之间，请核实单位是否为米',
              }}
            />
            <NumberField
              label={copy.beta}
              unit="°"
              value={beta}
              onChange={(v) => setField('beta', v)}
              step={0.5}
              min={0}
              max={90}
              rangeHint={{
                min: 0,
                max: 65,
                message: locale === 'en' ? 'Fixed PV tilt angle is typically 0°–65°' : '固定光伏倾角通常在 0°～65° 之间',
              }}
            />
            <PullValueButton
              label={copy.pullTilt}
              value={values.tiltAngleDeg}
              onPull={(v) => setField('beta', v)}
              formatValue={(v) => `${v.toFixed(1)}°`}
            />
            <NumberField
              label={copy.lat}
              unit="°"
              value={lat}
              onChange={(v) => setField('lat', v)}
              step={0.1}
              min={0}
              max={90}
              help={copy.latHelp}
              rangeHint={{ min: 0, max: 90, message: locale === 'en' ? 'Latitude should be between 0° and 90°' : '纬度应为 0°~90° 的绝对值' }}
            />
            <PullValueButton
              label={copy.pullLat}
              value={values.siteLatitudeDeg}
              onPull={(v) => setField('lat', v)}
              formatValue={(v) => `${v.toFixed(1)}°`}
            />
            <SelectField
              label={copy.hemisphere}
              value={hemisphere}
              onChange={(v) => setField('hemisphere', v)}
              options={[
                { value: 'north', label: copy.north },
                { value: 'south', label: copy.south },
              ]}
            />
            <NumberField
              label={copy.azimuthDeg}
              unit="°"
              value={azimuthDeg}
              onChange={(v) => setField('azimuthDeg', v)}
              step={5}
              min={-90}
              max={90}
              help={copy.azimuthHelp}
              rangeHint={{ min: -45, max: 45, message: locale === 'en' ? 'Azimuth deviation is typically within ±45°' : '常规阵列方位角偏差通常在 ±45° 以内' }}
            />
            <SelectField
              label={copy.preset}
              value={preset}
              onChange={(v) => setField('preset', v)}
              options={HOUR_ANGLE_PRESETS.map((p) => ({ value: p.id, label: locale === 'en' ? p.en : p.zh }))}
              help={copy.presetHelp}
            />
            {preset === 'custom' ? (
              <NumberField
                label={copy.customOmega}
                unit="°"
                value={customOmega}
                onChange={(v) => setField('customOmega', v)}
                step={1}
                min={0}
                max={90}
                help={copy.customOmegaHelp}
              />
            ) : null}
            <NumberField
              label={copy.terrainSlope}
              unit="°"
              value={terrainSlopeDeg}
              onChange={(v) => setField('terrainSlopeDeg', v)}
              step={1}
              min={-30}
              max={30}
              help={copy.terrainSlopeHelp}
            />
            <NumberField
              label={copy.targetD}
              unit="m"
              value={targetD}
              onChange={(v) => setField('targetD', v)}
              step={0.1}
              min={0}
              help={copy.terrainSlopeHelp}
            />
          </>
        }
        results={
          okResult ? (
            <>
              <ResultRow label={copy.h} value={okResult.hDeg.toFixed(2)} unit="°" />
              <ResultRow label={hemisphere === 'south' ? copy.aSouth : copy.aNorth} value={okResult.ADeg.toFixed(2)} unit="°" />
              <ResultRow
                label={copy.daylightInfo}
                value={`${okResult.daylightHours.toFixed(2)} h (±${okResult.omegaMaxDeg.toFixed(1)}°)`}
              />
              <ResultRow label={copy.govSide} value={govSideText} />
              <ResultRow label={copy.H} value={okResult.H.toFixed(3)} unit="m" />
              <ResultRow label={copy.projW} value={okResult.projW.toFixed(3)} unit="m" />
              <ResultRow label={copy.D} value={okResult.D.toFixed(3)} unit="m" tone="good" />
              {Math.abs(okResult.slopeCorr) > 1e-9 ? (
                <ResultRow label={copy.slopeDelta} value={`${okResult.slopeCorr >= 0 ? '+' : ''}${okResult.slopeCorr.toFixed(3)}`} unit="m" tone="warn" />
              ) : null}
              {okResult.shadeLossPct > 0 ? (
                <ResultRow label={copy.shadeLossEst} value={okResult.shadeLossPct.toFixed(1)} unit="%" tone="warn" />
              ) : null}
              <ResultRow label={copy.pitch} value={okResult.pitch.toFixed(3)} unit="m" tone="good" />
              <ResultRow label={copy.gcr} value={okResult.gcr.toFixed(1)} unit="%" />
              <ResultRow label={copy.dhRatio} value={okResult.dhRatio.toFixed(2)} />
            </>
          ) : (
            <ResultMessage tone="bad">{result.status === 'invalid' ? copy.invalidMsg : copy.errorMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}

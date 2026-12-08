import React, { useMemo } from 'react';
import { CalcPage, CalcGrid, CalcKpiItem, ResultRow, ResultMessage } from '../../components/CalcPanel';
import { NumberField, SelectField, PullValueButton } from '../../components/fields';
import ShadingDiagram from '../../components/visuals/ShadingDiagram';
import { useLocale } from '../../i18n/LocaleContext';
import { useSharedValues } from '../../state/sharedValues';
import { useCalcState } from '../../hooks/useCalcState';

const toRad = (d: number) => (d * Math.PI) / 180;
const toDeg = (r: number) => (r * 180) / Math.PI;

const HOUR_ANGLE_PRESETS = [
  { id: '9-15', omega: 45, zh: '9:00–15:00（时角 ±45°）', en: '9:00–15:00 (hour angle ±45°)' },
  { id: '830-1530', omega: 52.5, zh: '8:30–15:30（时角 ±52.5°）', en: '8:30–15:30 (hour angle ±52.5°)' },
  { id: '8-16', omega: 60, zh: '8:00–16:00（时角 ±60°）', en: '8:00–16:00 (hour angle ±60°)' },
  { id: '10-14', omega: 30, zh: '10:00–14:00（时角 ±30°）', en: '10:00–14:00 (hour angle ±30°)' },
  { id: 'custom', omega: null, zh: '自定义时角 ω', en: 'Custom hour angle ω' },
] as const;

const MULTI_HOUR_ROWS = [
  { omega: 0, zh: '12:00 正午', en: '12:00 Noon' },
  { omega: 30, zh: '10:00 / 14:00', en: '10:00 / 14:00' },
  { omega: 45, zh: '09:00 / 15:00', en: '09:00 / 15:00' },
  { omega: 52.5, zh: '08:30 / 15:30', en: '08:30 / 15:30' },
  { omega: 60, zh: '08:00 / 16:00', en: '08:00 / 16:00' },
] as const;

const DEFAULTS = {
  deltaH: 3,
  lat: 34,
  hemisphere: 'north',
  groundSlopeDeg: 0,
  presetId: '9-15',
  customOmega: 45,
};

function computeShadowAtOmega(deltaH: number, lat: number, hemisphere: string, omegaDeg: number, groundSlopeDeg: number) {
  const signedLat = hemisphere === 'south' ? -lat : lat;
  const decl = hemisphere === 'south' ? 23.45 : -23.45;
  const phi = toRad(signedLat);
  const delta = toRad(decl);
  const omegaR = toRad(omegaDeg);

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

  // 考虑阴影方向地面坡度 α_g（正值=向北上坡/南向坡迎光，负值=向北下坡/北向背光坡）
  const cosA = Math.cos(A);
  const slopeTan = Math.tan(toRad(groundSlopeDeg));
  const rayDropRate = cosA > 1e-6 ? Math.tan(h) / cosA : Infinity;
  const netRate = rayDropRate + slopeTan;
  if (netRate <= 1e-6) {
    return { status: 'infiniteSlope' as const, hDeg: toDeg(h), ADeg: toDeg(A) };
  }

  const minClearance = Math.max(0, deltaH / netRate);
  const slopeDist = minClearance / Math.cos(toRad(groundSlopeDeg));
  const totalShadow = cosA > 1e-6 ? minClearance / cosA : deltaH / Math.tan(h);
  const ewOffset = totalShadow * Math.sin(A);

  return {
    status: 'ok' as const,
    hDeg: toDeg(h),
    ADeg: toDeg(A),
    totalShadow,
    minClearance,
    slopeDist,
    ewOffset,
  };
}

const COPY = {
  zh: {
    title: '遮挡物阴影影长计算',
    description: '估算设备、女墙、相邻建筑等遮挡物在冬至日（南半球 6 月冬至）临界时刻投射的阴影长度、南北净距与东西偏移，支持地形坡度修正与多时段对照。',
    note: '南北净距假设遮挡物位于阵列正南（北半球）或正北（南半球）方向；地面坡度正值表示沿阴影去向（北半球向北）上坡，负值表示沿阴影去向下坡（如北向坡山地）。',
    deltaH: '遮挡物顶部高出被遮挡点的高差 ΔH',
    lat: '当地纬度（绝对值）',
    pullLat: '从「组件最佳安装倾角估算」获取纬度',
    hemisphere: '所在半球',
    north: '北半球（按 12 月冬至日计算）',
    south: '南半球（按 6 月当地冬至日计算）',
    groundSlopeDeg: '阴影方向地面/屋面坡度 αg',
    groundSlopeHelp: '平地取 0°；向阴影方向上坡取正值（如南向山坡向北爬升 +10°），下坡取负值（如北向坡 -10°）',
    preset: '保证无遮挡时段',
    presetHelp: '保证时段越宽，所需间距越大，但全年有效发电时长也越长',
    customOmega: '自定义太阳时角 ω',
    customOmegaHelp: '正午 12:00 为 0°，每小时对应 15°（如 9:00/15:00 为 45°）',
    h: '太阳高度角 h',
    aNorth: '太阳方位角 A（偏正南）',
    aSouth: '太阳方位角 A（偏正北）',
    shadowTotal: '光线方向斜距影长 L',
    ewOffset: '东西向阴影偏移量（E–W）',
    minClearance: '南北向水平净距 D_horiz',
    slopeDist: '沿坡面实际距离 D_slope',
    multiHourTitle: '临界日各时段阴影长度对照',
    colTime: '时段',
    colAlt: '高度角 h',
    colRay: '总影长',
    colNS: '南北净距',
    belowHorizon: '未升起',
    infiniteLabel: '无穷远',
    kpiAlt: '太阳高度角 h',
    kpiRay: '光线影长 L',
    kpiNs: '南北向净距 D',
    sunLabel: '太阳光线',
    errorMsg: '所选时段临界日太阳尚未升起（高度角 ≤ 0°），请缩小保证时段或检查纬度输入。',
    infiniteSlopeMsg: '阴影去向下坡过陡（地面坡降速度 ≥ 太阳光线高度角投影），阴影将无限延伸无法在坡面交汇，请避开该背光陡坡区域或减小遮挡物高度。',
    invalidMsg: '请输入有效的正高差 ΔH（>0）、纬度（0°–90°）、坡度（-45°～+45°）与时角 ω（0°–90°）。',
  },
  en: {
    title: 'Shading Length Calculation',
    description:
      'Estimates shadow ray length, N–S clearance, along-slope distance, and E–W lateral sweep cast by an obstruction on local winter solstice, with terrain slope correction and multi-hour table.',
    note: 'N–S clearance assumes the obstruction is due south (NH) or due north (SH). Positive ground slope αg means terrain rises in the shadow direction (shortening shadow); negative αg means terrain drops away (lengthening shadow).',
    deltaH: 'Height difference ΔH above shaded point',
    lat: 'Site latitude (absolute value)',
    pullLat: 'Pull latitude from "Optimal Tilt Angle Estimate"',
    hemisphere: 'Hemisphere',
    north: 'Northern (Dec winter solstice)',
    south: 'Southern (Jun local winter solstice)',
    groundSlopeDeg: 'Terrain / roof slope in shadow direction αg',
    groundSlopeHelp: '0° flat; positive = uphill in shadow direction (+10°); negative = downhill (-10°)',
    preset: 'Guaranteed shadow-free window',
    presetHelp: 'A wider window needs more clearance, but yields more usable generation hours per year',
    customOmega: 'Custom solar hour angle ω',
    customOmegaHelp: 'Solar noon is 0°, 15° per hour away from noon (e.g. 9:00/15:00 = 45°)',
    h: 'Solar altitude angle h',
    aNorth: 'Solar azimuth A (from due south)',
    aSouth: 'Solar azimuth A (from due north)',
    shadowTotal: 'Shadow ray length L',
    ewOffset: 'East–West lateral shadow offset',
    minClearance: 'Required horizontal N–S clearance D_horiz',
    slopeDist: 'Along-slope clearance distance D_slope',
    multiHourTitle: 'Critical-day multi-hour shadow profile',
    colTime: 'Time',
    colAlt: 'Alt. h',
    colRay: 'Ray L',
    colNS: 'N–S D',
    belowHorizon: 'Dark',
    infiniteLabel: '∞',
    kpiAlt: 'Solar Alt h',
    kpiRay: 'Shadow Ray L',
    kpiNs: 'N–S Clearance D',
    sunLabel: 'sun ray',
    errorMsg: 'The sun has not risen at the chosen critical window (altitude ≤ 0°) — narrow the window or check latitude.',
    infiniteSlopeMsg: 'Downhill terrain drops steeper than the solar ray projection — the shadow extends indefinitely along the slope.',
    invalidMsg: 'Enter valid inputs: ΔH > 0, latitude (0°–90°), slope (-45° to +45°), and hour angle ω (0°–90°).',
  },
};

export default function ShadingLength() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values } = useSharedValues();
  const { state, setField, reset } = useCalcState('shading-length', DEFAULTS);
  const { deltaH, lat, hemisphere, groundSlopeDeg, presetId, customOmega } = state;

  const selectedPreset = HOUR_ANGLE_PRESETS.find((p) => p.id === presetId) ?? HOUR_ANGLE_PRESETS[0];
  const omega = selectedPreset.omega ?? customOmega;

  const isValid =
    Number.isFinite(deltaH) &&
    deltaH > 0 &&
    Number.isFinite(lat) &&
    lat >= 0 &&
    lat <= 90 &&
    Number.isFinite(groundSlopeDeg) &&
    groundSlopeDeg > -60 &&
    groundSlopeDeg < 60 &&
    Number.isFinite(omega) &&
    omega >= 0 &&
    omega <= 90;

  const result = useMemo(() => {
    if (!isValid) return { status: 'invalid' as const };
    const main = computeShadowAtOmega(deltaH, lat, hemisphere, omega, groundSlopeDeg);
    const profile = MULTI_HOUR_ROWS.map((row) => ({
      ...row,
      data: computeShadowAtOmega(deltaH, lat, hemisphere, row.omega, groundSlopeDeg),
    }));
    return { status: main.status, main, profile };
  }, [isValid, deltaH, lat, hemisphere, omega, groundSlopeDeg]);

  const okMain = result.status === 'ok' && result.main && result.main.status === 'ok' ? result.main : null;

  const kpis: CalcKpiItem[] = [
    { label: copy.kpiAlt, value: okMain ? okMain.hDeg.toFixed(1) : '—', unit: okMain ? '°' : undefined },
    { label: copy.kpiRay, value: okMain ? okMain.totalShadow.toFixed(2) : '—', unit: okMain ? 'm' : undefined },
    { label: copy.kpiNs, value: okMain ? okMain.minClearance.toFixed(2) : '—', unit: okMain ? 'm' : undefined, tone: okMain ? 'good' : 'bad' },
  ];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      {okMain ? (
        <div className="calc-diagram-wrap">
          <ShadingDiagram
            deltaH={deltaH}
            solarAltDeg={okMain.hDeg}
            shadowNs={okMain.minClearance}
            shadowEw={okMain.ewOffset}
            labels={{
              height: `ΔH=${deltaH.toFixed(1)}m`,
              alt: `h=${okMain.hDeg.toFixed(1)}°`,
              shadowNs: `D=${okMain.minClearance.toFixed(2)}m`,
              shadowEw: `E-W=${okMain.ewOffset.toFixed(2)}m`,
              sun: copy.sunLabel,
            }}
          />
        </div>
      ) : null}
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <NumberField
              label={copy.deltaH}
              unit="m"
              value={deltaH}
              onChange={(v) => setField('deltaH', v)}
              step={0.1}
              min={0.05}
              rangeHint={{ min: 0.1, max: 50, message: locale === 'en' ? 'Obstruction height ΔH is typically 0.1–50 m' : '高差 ΔH 通常在 0.1～50 m 之间' }}
            />
            <NumberField
              label={copy.lat}
              unit="°"
              value={lat}
              onChange={(v) => setField('lat', v)}
              step={0.1}
              min={0}
              max={90}
              rangeHint={{ min: 0, max: 90, message: locale === 'en' ? 'Latitude should be between 0° and 90°' : '纬度绝对值应处于 0°～90° 之间' }}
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
              label={copy.groundSlopeDeg}
              unit="°"
              value={groundSlopeDeg}
              onChange={(v) => setField('groundSlopeDeg', v)}
              step={1}
              min={-45}
              max={45}
              help={copy.groundSlopeHelp}
              rangeHint={{ min: -30, max: 30, message: locale === 'en' ? 'Typical ground/roof slope is -30° to +30°' : '常规坡度范围一般在 -30°～+30° 之间' }}
            />
            <SelectField
              label={copy.preset}
              value={presetId}
              onChange={(v) => setField('presetId', v)}
              options={HOUR_ANGLE_PRESETS.map((p) => ({ value: p.id, label: locale === 'en' ? p.en : p.zh }))}
              help={copy.presetHelp}
            />
            {presetId === 'custom' ? (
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
          </>
        }
        results={
          result.status === 'invalid' ? (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          ) : (
            <>
              {okMain ? (
                <>
                  <ResultRow label={copy.h} value={okMain.hDeg.toFixed(2)} unit="°" />
                  <ResultRow
                    label={hemisphere === 'south' ? copy.aSouth : copy.aNorth}
                    value={okMain.ADeg.toFixed(2)}
                    unit="°"
                  />
                  <ResultRow label={copy.shadowTotal} value={okMain.totalShadow.toFixed(3)} unit="m" />
                  <ResultRow label={copy.ewOffset} value={okMain.ewOffset.toFixed(3)} unit="m" />
                  <ResultRow label={copy.minClearance} value={okMain.minClearance.toFixed(3)} unit="m" tone="good" />
                  {Math.abs(groundSlopeDeg) > 0.05 ? (
                    <ResultRow label={copy.slopeDist} value={okMain.slopeDist.toFixed(3)} unit="m" tone="good" />
                  ) : null}
                </>
              ) : (
                <ResultMessage tone="bad">{result.status === 'infiniteSlope' ? copy.infiniteSlopeMsg : copy.errorMsg}</ResultMessage>
              )}

              <div className="calc-group-label">{copy.multiHourTitle}</div>
              <table className="calc-subtable">
                <thead>
                  <tr>
                    <th>{copy.colTime}</th>
                    <th>{copy.colAlt}</th>
                    <th>{copy.colRay}</th>
                    <th>{copy.colNS}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.profile.map((row) => (
                    <tr key={row.omega}>
                      <td>{locale === 'en' ? row.en : row.zh}</td>
                      <td>
                        {row.data.status === 'ok'
                          ? `${row.data.hDeg.toFixed(1)}°`
                          : row.data.status === 'infiniteSlope'
                            ? `${row.data.hDeg.toFixed(1)}°`
                            : copy.belowHorizon}
                      </td>
                      <td>
                        {row.data.status === 'ok'
                          ? `${row.data.totalShadow.toFixed(2)} m`
                          : row.data.status === 'infiniteSlope'
                            ? copy.infiniteLabel
                            : '—'}
                      </td>
                      <td>
                        {row.data.status === 'ok'
                          ? `${row.data.minClearance.toFixed(2)} m`
                          : row.data.status === 'infiniteSlope'
                            ? copy.infiniteLabel
                            : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )
        }
      />
    </CalcPage>
  );
}

/**
 * 逐时太阳引擎（纯函数集）：
 * - solarPosition：赤纬（Cooper）、时角、太阳高度角/方位角（真太阳时口径，南北半球均适用）；
 * - erbsDecompose：Kt → Kd（Erbs 模型），由逐时 GHI 分解出 DNI / DHI；
 * - transposeHourly：HDKR 逐时转置到倾斜面，并给出背面 POA（各向同性视因子近似）；
 * - iamAshrae：入射角修正系数（ASHRAE 模型）；
 * - cellTemperature：Faiman / NOCT 两模型的组件工作温度（Sandia 在 ModuleOperatingModel 中）；
 * - 另提供年等效合成：用 12 个代表日 × 24 h 的合成年积分代替 8760 步进，
 *   并以真实年 GHI/DNI 输入按季节权重分配，避免"逐时气温/辐照编造"。
 *
 * 所有角度内部用弧度，输入用角度制（°）。纬度带符号：北正南负。方位角以正南为 0°、西正东负（倾斜面朝向偏差 γ 同口径）。
 */

export const DEG = Math.PI / 180;
export const rad2deg = (r: number) => r / DEG;
export const deg2rad = (d: number) => d * DEG;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** 太阳赤纬（Cooper 公式，°）。dayOfYear: 1..365 */
export function solarDeclination(dayOfYear: number): number {
  return 23.45 * Math.sin(deg2rad((360 * (284 + dayOfYear)) / 365));
}

/** 太阳时角（°，正午 0）。太阳时 = hour + minute/60（真太阳时近似，不含时差修正） */
export function hourAngle(hourFloat: number): number {
  return (hourFloat - 12) * 15;
}

export interface SolarPositionResult {
  altitudeDeg: number;
  azimuthDeg: number; // 相对正南（北半球）/正北（南半球）的偏差：西正、东负；南半球以正北为 0 时取"从正南量起的等效值"
  zenithDeg: number;
  cosZenith: number;
}

/**
 * 太阳位置（真太阳时）。latDeg 带符号（北正南负），declinationDeg 带符号。
 * 方位角以正北为 0°、东负西正（因此北半球正午在正南 ±180°，南半球正午在正北 0°）；
 * cosIncidence 仍按组件方位角偏差 γ（正南为 0°、西正东负，仅适用于朝南基准或按对应半球调整）。
 */
export function solarPosition(latDeg: number, declinationDeg: number, hourFloat: number): SolarPositionResult {
  const phi = deg2rad(latDeg);
  const delta = deg2rad(declinationDeg);
  const omega = deg2rad(hourAngle(hourFloat));
  const cosZenith = clamp(
    Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.cos(omega),
    -1,
    1,
  );
  const zenith = Math.acos(cosZenith);
  const altitude = Math.PI / 2 - zenith;
  // 方位角（从正南量起，西正东负）：cosA = (sinδ − sinα·sinφ)/(cosα·cosφ)
  const sinAlt = Math.sin(altitude);
  const cosAlt = Math.max(1e-9, Math.cos(altitude));
  let cosAz = (Math.sin(delta) - sinAlt * Math.sin(phi)) / (cosAlt * Math.cos(phi));
  cosAz = clamp(cosAz, -1, 1);
  let az = Math.acos(cosAz); // 0..π
  if (hourFloat < 12) az = -az; // 上午为东（负）
  return {
    altitudeDeg: rad2deg(altitude),
    azimuthDeg: rad2deg(az),
    zenithDeg: rad2deg(zenith),
    cosZenith,
  };
}

/** 入射角余弦：倾斜面（倾角 β、朝向偏差 γ，西正）与太阳位置的夹角余弦 */
export function cosIncidence(
  latDeg: number,
  declinationDeg: number,
  hourFloat: number,
  tiltDeg: number,
  azimuthDevDeg: number,
): number {
  const phi = deg2rad(latDeg);
  const delta = deg2rad(declinationDeg);
  const omega = deg2rad(hourAngle(hourFloat));
  const beta = deg2rad(tiltDeg);
  const gamma = deg2rad(azimuthDevDeg);
  return clamp(
    Math.sin(delta) * Math.sin(phi) * Math.cos(beta) -
      Math.sin(delta) * Math.cos(phi) * Math.sin(beta) * Math.cos(gamma) +
      Math.cos(delta) * Math.cos(phi) * Math.cos(beta) * Math.cos(omega) +
      Math.cos(delta) * Math.sin(phi) * Math.sin(beta) * Math.cos(gamma) * Math.cos(omega) +
      Math.cos(delta) * Math.sin(beta) * Math.sin(gamma) * Math.sin(omega),
    -1,
    1,
  );
}

/**
 * Erbs 直散分解：由瞬时晴空指数 Kt = GHI / Gext（地外水平辐射）求散射比 Kd = DHI/GHI。
 * 分段公式（Erbs et al. 1982）：
 *   ωs ≤ 81.4°: Kd = 1 − 0.249K + 0.769K² − 0.440K³（配合日出角修正用下式简化）
 * 本实现用小时角相关的通用分段（不依赖 ωs 的主式）：
 *   K ≤ 0.22: Kd = 1；0.22<K≤0.8: Kd = 0.9511K⁴ − 4.388K³ + 6.065K² − 3.582K + 0.9786；
 *   K > 0.8: Kd = 0.165。
 */
export function erbsKd(kt: number): number {
  if (!Number.isFinite(kt) || kt <= 0) return 1;
  const k = clamp(kt, 0, 1.2);
  if (k <= 0.22) return 1;
  if (k <= 0.8) {
    return clamp(
      0.9511 * Math.pow(k, 4) - 4.388 * Math.pow(k, 3) + 6.065 * Math.pow(k, 2) - 3.582 * k + 0.9786,
      0,
      1,
    );
  }
  return 0.165;
}

/** 地外辐射太阳常数（W/m²）与偏心率修正因子 */
export const SOLAR_CONSTANT = 1361;
export function extraterrestrialFactor(dayOfYear: number): number {
  const b = deg2rad((360 * (dayOfYear - 1)) / 365);
  return 1 + 0.033 * Math.cos(b);
}

/** 水平面地外辐射（W/m²）：Gext = Gsc · E0 · cosθz */
export function extraterrestrialHorizontal(dayOfYear: number, latDeg: number, declinationDeg: number, hourFloat: number): number {
  const { cosZenith } = solarPosition(latDeg, declinationDeg, hourFloat);
  return SOLAR_CONSTANT * extraterrestrialFactor(dayOfYear) * Math.max(0, cosZenith);
}

export interface TransposeInput {
  ghi: number; // W/m²（瞬时）
  dni: number; // W/m²（瞬时，法向）
  dhi: number; // W/m²（瞬时，水平散射）
  latDeg: number;
  declinationDeg: number;
  hourFloat: number;
  tiltDeg: number;
  azimuthDevDeg: number;
  albedo: number;
}

export interface TransposeResult {
  beam: number;
  skyDiffuse: number;
  horizonBright: number;
  circumsolar: number; // HDKR 中并入天空项的环日增量（单独列示便于勾稽）
  groundReflected: number;
  poaFront: number;
  poaRearIsotropic: number; // 背面各向同性近似（地面反射 + 天空散射背面视因子）
  cosTheta: number;
  rb: number;
}

/**
 * HDKR 逐时转置（Hay-Davies-Klucher-Reindl）：
 * - Rb = cosθ / cosθz（倾斜/水平面直射几何因子），cosθz ≤ 0 时为 0；
 * - 各向异性指数 A = DNI / I_ext（I_ext 为地外法向辐射，逐日由经纬度无关的地外量给出近似）；
 * - 天空散射 = DHI/ Rb 分量：DHI·[A·Rb + (1−A)·(1+cosβ)/2] + DHI·f·sin³(β/2)·(1−cosβ)/2·sin²(β/2)… 的标准 HDKR 式；
 * 本实现取 HDKR 标准式：
 *   Dtilt = DHI·[ A·Rb + (1−A)·(1+cosβ)/2 · (1 + f·sin³(β/2)) ]，f = √(DHI·cosθz/GHI)·sin³(β/2) 的地平亮度因子在 horizonBright 中单列。
 * - 地面反射 = GHI·albedo·(1−cosβ)/2；
 * - 环日项 circumsolar = DHI·A·Rb − DHI·Rb 中已含在天空项的部分，为避免重复统计单独列示为 0 并在公式说明中声明口径。
 */
export function transposeHourly(input: TransposeInput): TransposeResult {
  const { ghi, dni, dhi, latDeg, declinationDeg, hourFloat, tiltDeg, azimuthDevDeg, albedo } = input;
  const beta = deg2rad(tiltDeg);
  const { cosZenith } = solarPosition(latDeg, declinationDeg, hourFloat);
  const cosTheta = cosIncidence(latDeg, declinationDeg, hourFloat, tiltDeg, azimuthDevDeg);
  const rb = cosZenith > 1e-6 ? Math.max(0, cosTheta / cosZenith) : 0;

  // 各向异性指数 A = DNI / I0n（地外法向）。I0n 由太阳常数×偏心因子近似（与日期无关项用年均 1.0 因子，误差 <3.3%，年积分可接受）
  const i0n = SOLAR_CONSTANT;
  const A = i0n > 0 ? clamp(dni / i0n, 0, 1) : 0;

  // HDKR 地平亮度因子 f = √(DHI·cosθz / GHI)（GHI=0 时 f=0）
  const f = ghi > 0 ? Math.sqrt(Math.max(0, (dhi * Math.max(0, cosZenith)) / ghi)) : 0;
  const horizonBright =
    dhi * (1 - A) * ((1 + Math.cos(beta)) / 2) * f * Math.pow(Math.sin(beta / 2), 3);
  const skyIsotropic = dhi * ((1 + Math.cos(beta)) / 2);
  const circumsolar = dhi * A * rb;
  const skyDiffuse = skyIsotropic * (1 - A) + circumsolar;
  const beam = dni * rb;
  const groundReflected = ghi * albedo * ((1 - Math.cos(beta)) / 2);
  const poaFront = beam + skyDiffuse + horizonBright + groundReflected;

  // 背面各向同性近似：地面反射（背面看到地面的视因子 (1+cosβ)/2 … 背面法向朝下后方，取 (1−cos(π−β))/2 口径）+ 天空散射 × (1−cosβ)/2
  const rearGround = ghi * albedo * ((1 + Math.cos(beta)) / 2);
  const rearSky = dhi * ((1 - Math.cos(beta)) / 2);
  const poaRearIsotropic = rearGround + rearSky;

  return {
    beam,
    skyDiffuse,
    horizonBright,
    circumsolar,
    groundReflected,
    poaFront,
    poaRearIsotropic,
    cosTheta,
    rb,
  };
}

/** ASHRAE 入射角修正系数 IAM = 1 − b0·(1/cosθ − 1)，θ > 90° 时为 0。b0 默认 0.05（普通平板玻璃） */
export function iamAshrae(cosTheta: number, b0 = 0.05): number {
  if (cosTheta <= 0.02) return 0;
  return clamp(1 - b0 * (1 / cosTheta - 1), 0, 1);
}

/**
 * 组件工作温度（双模型）：
 * - Faiman：Tcell = Tamb + POA / (U0 + U1·WS)，U0≈25 W/m²K（无风）、U1≈6.84 W/m²K·s/m（开架）；
 * - NOCT：Tcell = Tamb + POA·(NOCT−20)/800（线性，无风口径）。
 */
export function cellTemperatureFaiman(poa: number, tamb: number, windSpeed: number, u0 = 25, u1 = 6.84): number {
  return tamb + poa / (u0 + u1 * Math.max(0, windSpeed));
}
export function cellTemperatureNOCT(poa: number, tamb: number, noct: number): number {
  return tamb + (poa * (noct - 20)) / 800;
}

/**
 * 年等效合成日积分：给定纬度、倾角、方位偏差与年 GHI/DNI 总量，
 * 用 12 个代表日（每月 15 日）逐时合成，GHI 按"晴空指数形状 × 季节权重"分配到各代表日逐时，
 * DNI 由方位角与 Kt 经 Erbs 分解得到，输出年 POA 分量总量（kWh/m²·年）。
 * 季节权重：用代表日的地外水平辐射总量作形状权重，再按目标年 GHI 归一，
 * 使合成序列的年 GHI 恰好等于输入的年 GHI（保持资源总量口径可比）。
 */
export interface AnnualSynthesisInput {
  latDeg: number;
  tiltDeg: number;
  azimuthDevDeg: number;
  annualGhi: number; // kWh/m²·年
  annualDniApprox?: number; // kWh/m²·年（法向年积分近似；缺省由 GHI×0.75 估算直射占比）
  albedo: number;
}

export interface AnnualSynthesisResult {
  poaFront: number;
  beam: number;
  skyDiffuse: number;
  horizonBright: number;
  groundReflected: number;
  poaRearIsotropic: number;
  ghiCheck: number;
  hoursUsed: number;
}

const REPRESENTATIVE_DAYS = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];

export interface SynthesizedSolarHour {
  day: number;
  month: number;
  hour: number;
  ghi: number;
  dni: number;
  dhi: number;
  decl: number;
  cosZenith: number;
  altitudeDeg: number;
}

/**
 * 12 个代表日逐时辐射序列合成（被 POA 转置与 8760 逐时模拟共用）：
 * 按晴空形状归一到目标年 GHI，并按年 DNI 估算水平直射占比直接分配直射/散射，
 * 确保年 DNI 变化真实改变直射/散射比重（不会被年 GHI 归一抵消）。
 */
export function synthesizeSolarHours(
  latDeg: number,
  annualGhi: number,
  annualDniApprox?: number,
): { hours: SynthesizedSolarHour[]; dayWeight: number } | null {
  if (!Number.isFinite(latDeg) || Math.abs(latDeg) > 90) return null;
  if (!Number.isFinite(annualGhi) || annualGhi < 0) return null;

  const annualDni = Number.isFinite(annualDniApprox) && (annualDniApprox as number) >= 0
    ? (annualDniApprox as number)
    : annualGhi * 0.75;
  const targetBeamShare = annualGhi > 0 ? clamp((annualDni * 0.55) / annualGhi, 0.05, 0.95) : 0.5;

  const list: Array<{
    day: number;
    month: number;
    hour: number;
    ghiShape: number;
    beamWeight: number;
    decl: number;
    cosZenith: number;
    altitudeDeg: number;
  }> = [];
  let shapeTotal = 0;
  REPRESENTATIVE_DAYS.forEach((day, month) => {
    const decl = solarDeclination(day);
    for (let h = 0; h < 24; h += 1) {
      const hourFloat = h + 0.5;
      const { altitudeDeg, cosZenith } = solarPosition(latDeg, decl, hourFloat);
      if (altitudeDeg <= 0 || cosZenith <= 0) continue;
      const gext = SOLAR_CONSTANT * extraterrestrialFactor(day) * cosZenith;
      const shape = clamp(Math.pow(Math.sin(deg2rad(altitudeDeg)), 0.7), 0, 1);
      const ghiShape = gext * shape;
      list.push({ day, month, hour: hourFloat, ghiShape, beamWeight: ghiShape, decl, cosZenith, altitudeDeg });
      shapeTotal += ghiShape;
    }
  });
  if (shapeTotal <= 0) return null;

  const dayWeight = 365.25 / 12;
  const shapeAnnualWh = shapeTotal * dayWeight;
  const scale = (annualGhi * 1000) / Math.max(shapeAnnualWh, 1e-9);
  const ghiSamples = list.map((s) => s.ghiShape * scale);
  const wGhiSum = list.reduce((acc, s, i) => acc + s.beamWeight * ghiSamples[i], 0);
  const ghiTotal = ghiSamples.reduce((a2, v) => a2 + v, 0);
  const beamK = wGhiSum > 0 ? (targetBeamShare * ghiTotal) / wGhiSum : 0;

  const hours: SynthesizedSolarHour[] = list.map((s, idx) => {
    const ghi = ghiSamples[idx];
    const beamHorizontal = Math.min(ghi, ghi * beamK * s.beamWeight);
    const dhi = Math.max(0, ghi - beamHorizontal);
    const dni = s.cosZenith > 1e-6 ? beamHorizontal / s.cosZenith : 0;
    return {
      day: s.day,
      month: s.month,
      hour: s.hour,
      ghi,
      dni,
      dhi,
      decl: s.decl,
      cosZenith: s.cosZenith,
      altitudeDeg: s.altitudeDeg,
    };
  });

  return { hours, dayWeight };
}

export function synthesizeAnnual(input: AnnualSynthesisInput): AnnualSynthesisResult | null {
  const { latDeg, tiltDeg, azimuthDevDeg, annualGhi, albedo } = input;
  if (!Number.isFinite(tiltDeg) || tiltDeg < 0 || tiltDeg > 90) return null;
  if (!Number.isFinite(albedo) || albedo < 0 || albedo > 1) return null;

  const synthesized = synthesizeSolarHours(latDeg, annualGhi, input.annualDniApprox);
  if (!synthesized) return null;
  const { hours, dayWeight } = synthesized;

  let poaFront = 0;
  let beam = 0;
  let skyDiffuse = 0;
  let horizonBright = 0;
  let groundReflected = 0;
  let poaRearIsotropic = 0;
  let ghiAnnual = 0;

  void extraterrestrialHorizontal;
  for (const s of hours) {
    const tr = transposeHourly({
      ghi: s.ghi,
      dni: s.dni,
      dhi: s.dhi,
      latDeg,
      declinationDeg: s.decl,
      hourFloat: s.hour,
      tiltDeg,
      azimuthDevDeg,
      albedo,
    });
    poaFront += tr.poaFront;
    beam += tr.beam;
    skyDiffuse += tr.skyDiffuse;
    horizonBright += tr.horizonBright;
    groundReflected += tr.groundReflected;
    poaRearIsotropic += tr.poaRearIsotropic;
    ghiAnnual += s.ghi;
  }

  return {
    poaFront: (poaFront * dayWeight) / 1000,
    beam: (beam * dayWeight) / 1000,
    skyDiffuse: (skyDiffuse * dayWeight) / 1000,
    horizonBright: (horizonBright * dayWeight) / 1000,
    groundReflected: (groundReflected * dayWeight) / 1000,
    poaRearIsotropic: (poaRearIsotropic * dayWeight) / 1000,
    ghiCheck: (ghiAnnual * dayWeight) / 1000,
    hoursUsed: hours.length,
  };
}

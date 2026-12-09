/**
 * golden-value 回归测试：风荷载 / 雪荷载 / 电缆压降 / 支架重量 / 配重 / 电池容量 / 现金流 IRR。
 * 期望值按规范公式手算得出（不是把被测代码再跑一遍），因此能捕捉口径漂移。
 */
import { describe, expect, it } from 'vitest';
import { computeWindLoad } from '../modules/structural/WindLoad';
import { computeSnowLoad } from '../modules/structural/SnowLoad';
import { computeCableDrop } from '../modules/electrical/CableDrop';
import { computeSteelWeight } from '../modules/area/SteelWeightEstimate';
import { computeBallast } from '../modules/array/BallastWeight';
import { computeBatteryCapacity } from '../modules/storage/BatteryCapacity';
import { computeCashflow } from '../modules/economics/CashflowIrr';

const close = (actual: number, expected: number, tol = 1e-6) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tol);

/** 断言非空并收窄类型（测试里失败即抛错，比可选链更早暴露问题） */
function must<T>(v: T | null | undefined): T {
  if (v === null || v === undefined) throw new Error('expected a non-null result');
  return v;
}

describe('风荷载 wk = βeff·μz·|μs|·w0', () => {
  const r = must(computeWindLoad({
    windSpeed: 30,
    muZMode: 'auto',
    terrain: 'B',
    heightZ: 10,
    muZ: 1.0,
    muS: 1.3,
    cpi: -0.2,
    betaZ: 1.0,
    structType: 'envelope',
    betaGz: 1.7,
    gammaQStr: '1.5',
    panelArea: 2.58,
    ratedWindPa: 2400,
  }));

  it('B 类 10 m 自动 μz=1.0，wk=1.243 kN/m²', () => {
    expect(r).not.toBeNull();
    close(r.w0, 0.5625);
    close(r.effectiveMuZ, 1.0);
    close(r.wk, 1.243125, 1e-9);
  });

  it('设计值/合力/校核：wd=1864.7 Pa、Fd 对应荷载、余量 22.3%', () => {
    close(r.wDesignPa, 1864.6875, 1e-6);
    close(r.force, 3.2072625, 1e-9);
    expect(r.pass).toBe(true);
    close(r.marginPct, 22.3046875, 1e-6);
  });

  it('切主体结构改用 βz=1.0 后 wk 落到 0.731 kN/m²', () => {
    const main = computeWindLoad({
      windSpeed: 30,
      muZMode: 'auto',
      terrain: 'B',
      heightZ: 10,
      muZ: 1.0,
      muS: 1.3,
      cpi: -0.2,
      betaZ: 1.0,
      structType: 'main',
      betaGz: 1.7,
      gammaQStr: '1.5',
      panelArea: 2.58,
      ratedWindPa: 2400,
    });
    close(main!.wk, 0.73125, 1e-9);
  });

  it('非法输入（μs 为负）返回 null', () => {
    expect(
      computeWindLoad({
        windSpeed: 30,
        muZMode: 'auto',
        terrain: 'B',
        heightZ: 10,
        muZ: 1.0,
        muS: -1,
        cpi: -0.2,
        betaZ: 1.0,
        structType: 'envelope',
        betaGz: 1.7,
        gammaQStr: '1.5',
        panelArea: 2.58,
        ratedWindPa: 2400,
      }),
    ).toBeNull();
  });
});

describe('雪荷载 sk = μr·s0，法向 cf=cos²β', () => {
  const r = must(computeSnowLoad({
    s0: 0.4,
    beta: 30,
    snowMode: 'sliding',
    customMuR: 1,
    driftMuR: 1.4,
    gammaQStr: '1.5',
    panelArea: 2.58,
    ratedSnowPa: 5400,
    stepHeight: 0,
  }));

  it('30° 自由滑落 μr=0.857，sk=0.343 kN/m²', () => {
    close(r.muR, 0.8571428571428572, 1e-12);
    close(r.sk, 0.3428571428571429, 1e-12);
  });

  it('法向等效压强按 cos²30°=0.75 折减', () => {
    close(r.sNormalPa, 385.71428571428584, 1e-9);
    expect(r.pass).toBe(true);
  });

  it('合力含 cosβ（PV-7）：Fk = sk·A·cos30°', () => {
    close(r.force, 0.7660613286047494, 1e-9);
    close(r.forceDesign, 1.1490919929071241, 1e-9);
  });
});

describe('电缆压降 ΔU = k_drop·I·L·ρ / S_eff', () => {
  const r = computeCableDrop({
    system: 'dc',
    material: 'copper',
    current: 20,
    length: 80,
    section: 6,
    voltage: 600,
    cosPhi: 0.98,
    ampacityLimit: 44,
    derateFactor: 1,
    parallelRuns: 1,
    targetDropPct: '2',
    fullLoadHours: 1200,
    ikKa: 0,
    tSec: 0.1,
    thermalK: 143,
  });
  if (!r.valid) throw new Error('expected valid cable result');

  it('DC 二线制 2·I·L·ρ/S = 9.81 V (1.636%)', () => {
    expect(r.valid).toBe(true);
    close(r.dU, 9.813333333333333, 1e-9);
    close(r.dUPercent, 1.6355555555555554, 1e-9);
  });

  it('按目标压降反算最小截面 4.91 mm² → 推荐 6 mm²，L_max 97.8 m', () => {
    close(r.minSectionPerRun, 4.906666666666666, 1e-9);
    expect(r.recommendedSection).toBe(6);
    close(r.maxLengthM!, 97.82608695652173, 1e-9);
  });

  it('线损 196.3 W / 1.636%，年损耗 235.5 kWh', () => {
    close(r.powerLossW, 196.26666666666665, 1e-9);
    close(r.annualLossKwh, 235.51999999999998, 1e-9);
  });

  it('k_derate > 1 视为非法（PV-8：IEC 修正系数恒 ≤ 1）', () => {
    const bad = computeCableDrop({
      system: 'dc',
      material: 'copper',
      current: 20,
      length: 80,
      section: 6,
      voltage: 600,
      cosPhi: 0.98,
      ampacityLimit: 44,
      derateFactor: 1.2,
      parallelRuns: 1,
      targetDropPct: '2',
      fullLoadHours: 1200,
      ikKa: 0,
      tSec: 0.1,
      thermalK: 143,
    });
    expect(bad.valid).toBe(false);
  });
});

describe('支架重量：下料与镀锌各计一次', () => {
  const r = must(computeSteelWeight({
    members: [
      { role: 'post', sectionKey: '80×40×2.5 方管', customWeight: 4.52, unitLength: 2.2, qty: 24 },
      { role: 'purlin', sectionKey: 'C80×40×20×2.5 C型钢', customWeight: 3.73, unitLength: 4.2, qty: 40 },
      { role: 'brace', sectionKey: '4#角铁（4mm）', customWeight: 2.422, unitLength: 1.5, qty: 24 },
    ],
    lossMargin: 3,
    galvPct: 4,
    pricePerKg: 4,
    plantCapacityKw: 50,
  }));

  it('净重 952.5 kg（52.8/168/36 m 三行）', () => {
    close(r.totalLength, 256.8, 1e-9);
    close(r.netWeight, 952.488, 1e-9);
  });

  it('总重 = 净重×(1+3%)×(1+4%) = 1020.3 kg（不是再乘一次）', () => {
    close(r.totalWeight, 1020.3051456000001, 1e-6);
    expect(r.totalWeight / r.netWeight).toBeCloseTo(1.0712, 10);
  });

  it('镀锌层重量 39.2 kg，总造价 4081 元，20.41 kg/kWp', () => {
    close(r.galvWeight, 39.24250560000007, 1e-6);
    close(r.totalCost, 4081.2205824000002, 1e-6);
    close(r.kgPerKw!, 20.406102912, 1e-9);
  });

  it('galvPct 为负时不放行（PV-3 校验）', () => {
    expect(
      computeSteelWeight({
        members: [{ role: 'post', sectionKey: '80×40×2.5 方管', customWeight: 4.52, unitLength: 2.2, qty: 24 }],
        lossMargin: 3,
        galvPct: -4,
        pricePerKg: 4,
        plantCapacityKw: 50,
      }),
    ).toBeNull();
  });
});

describe('配重：抗风掀与抗滑移取大值', () => {
  const base = {
    windSpeed: 30,
    muS: 1.3,
    muZ: 1.0,
    betaZ: 1.0,
    structType: 'envelope' as const,
    betaGz: 1.7,
    tiltDeg: 10,
    area: 2.6,
    selfWeight: 0.18,
    safetyFactor: 1.5,
    frictionMu: 0.5,
    roofAllowableLoad: 1.0,
    density: 2400,
    blockWeight: 25,
  };

  it('βgz=1.7 时 wk=1.243，控制工况为抗滑移', () => {
    const r = must(computeBallast(base));
    close(r.wk, 1.243125, 1e-9);
    close(r.upliftForce, 3.232125, 1e-9);
    expect(r.govMode).toBe('slip');
    close(r.neededForce, 4.4478828487251825, 1e-9);
  });

  it('所需质量 453.9 kg / 19 块 25 kg', () => {
    const r = must(computeBallast(base));
    close(r.neededMassKg, 453.86559680869203, 1e-9);
    expect(r.blockCount).toBe(19);
    close(r.actualMassKg, 475, 1e-9);
  });

  it('改 βgz 必须改变结果（PV-2 依赖数组）', () => {
    const a = must(computeBallast(base));
    const b = must(computeBallast({ ...base, betaGz: 2.4 }));
    expect(b.wk).toBeGreaterThan(a.wk);
    expect(b.blockCount).toBeGreaterThan(a.blockCount);
  });

  it('βgz 非有限值时返回 null（PV-2 校验）', () => {
    expect(computeBallast({ ...base, betaGz: NaN })).toBeNull();
  });
});

describe('电池容量 C = E·N / (DoD·U·η·T)', () => {
  const r = must(computeBatteryCapacity({
    dailyLoad: 5000,
    autonomyDays: 3,
    batteryType: 'lithium',
    customDod: 0.8,
    systemVoltage: 48,
    efficiency: 0.9,
    tempDerating: 100,
    peakLoadW: 2000,
    blockVoltage: 51.2,
    blockAh: 100,
  }));

  it('5000 Wh/日 × 3 天，DOD 0.8 → 434.03 Ah / 20.83 kWh', () => {
    close(r.capacityAh, 434.02777777777766, 1e-9);
    close(r.capacityKwh, 20.83333333333333, 1e-9);
  });

  it('成组方案 1S×5P，实际 25.6 kWh', () => {
    expect(r.seriesCount).toBe(1);
    expect(r.parallelCount).toBe(5);
    expect(r.totalBlocks).toBe(5);
    close(r.actualBankKwh, 25.6, 1e-9);
  });

  it('峰值放电倍率 2000/(48×0.9)=46.3 A → 0.107C 在 LFP 限值内', () => {
    close(r.maxCurrentA, 46.2962962962963, 1e-9);
    expect(r.cRateExceeded).toBe(false);
  });
});

describe('现金流 IRR / NPV / 回收期', () => {
  const r = must(computeCashflow({
    capacityKwp: 1000,
    unitCostPerW: 3,
    yieldPerKwp: 1200,
    selfUseRatio: 100,
    selfUseTariff: 0.65,
    exportTariff: 0.3,
    omPerKwpYear: 40,
    firstYearDeg: 2,
    annualDeg: 0.5,
    lifetimeYears: 25,
    discountRate: 6,
  }));
  if (!r.valid) throw new Error('expected valid cashflow result');

  it('CAPEX 300 万元，首年发电 117.6 万 kWh', () => {
    close(r.capex, 3000000, 1e-9);
    close(r.year1Energy, 1176000, 1e-9);
    close(r.blended, 0.65, 1e-12);
  });

  it('静态回收期 4.18 年、动态 4.96 年', () => {
    close(r.payback!, 4.176608875596324, 1e-6);
    close(r.paybackDyn!, 4.959890086515365, 1e-6);
  });

  it('NPV(6%) = 583.1 万元，IRR ≈ 23.5%', () => {
    close(r.npv, 5831325.918769015, 1e-2);
    expect(r.irr).not.toBeNull();
    expect(Math.abs(r.irr! - 0.23510657470647722)).toBeLessThan(1e-3);
    expect(r.level).toBe('good');
  });
});

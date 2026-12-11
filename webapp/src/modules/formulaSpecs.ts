export interface FormulaSpec {
  equations: string[];
  variables: {
    zh: string[];
    en: string[];
  };
  standards: string[];
  assumptions: {
    zh: string;
    en: string;
  };
}

export const formulaSpecs: Record<string, FormulaSpec> = {
  'row-spacing': {
    equations: [
      'H = L · sin(β),   ω_max = arccos(−tanφ · tanδ)',
      'sin(h) = sin(φ)·sin(δ) + cos(φ)·cos(δ)·cos(ω)',
      'cos(A) = (sin(h)·sin(φ) − sin(δ)) / (cos(h)·cos(φ))',
      'D = H · max(0, cos(−A − γ), cos(A − γ)) / tan(h)',
      'pitch = L · cos(β) + D,   GCR = (L / pitch) × 100%',
    ],
    variables: {
      zh: [
        'L：组件斜面长度 (m)，β：安装倾角 (°)，γ：阵列方位角偏南/北偏角 (°)',
        'φ：项目纬度 (°，南半球取负值)，δ：冬至太阳赤纬 (±23.45°)，ω_max：日出日落极限时角',
        'ω：太阳时角 (°)，h：太阳高度角 (°)，A：太阳方位角',
        'D：上午/下午包络控制净间距 (m)，pitch：中心距 (m)，GCR：地面覆盖比 (%)',
      ],
      en: [
        'L: module slope length (m), β: tilt angle (°), γ: array azimuth deviation (°)',
        'φ: site latitude (°; negative in Southern Hemisphere), δ: solstice declination (±23.45°), ω_max: sunrise/sunset hour angle',
        'ω: hour angle (°), h: solar altitude (°), A: solar azimuth from equator',
        'D: governing clear spacing across ±ω (m), pitch: center-to-center pitch (m), GCR: ground coverage ratio (%)',
      ],
    },
    standards: ['GB 50797-2012 §6.3', 'NB/T 10115'],
    assumptions: {
      zh: '按平地前后排同高程、当地冬至真太阳时 ±ω 窗口校核上午与下午最不利方位角投影；非正南布置自动取 ±A 包络。',
      en: 'Checks governing morning (-ω) and afternoon (+ω) azimuth projections on local winter solstice over level terrain.',
    },
  },
  'ballast-weight': {
    equations: [
      'w0 = 0.5 · 1.25 · v² / 1000,   wk = μz · μs · βz · w0',
      'Fu = wk · A · cos(β) / 9.81 · 1000,   Fh = wk · A · sin(β) / 9.81 · 1000',
      'm_uplift = max(0, K · Fu − G_self),   m_slip = max(0, K · Fh / μ_f − G_self)',
      'm_req = max(m_uplift, m_slip),   q_total = G_self_kPa + m_installed · 9.81 / (1000 · A) ≤ q_allow',
    ],
    variables: {
      zh: [
        'v：基本风速 (m/s)，w0 / wk：基本风压与标准风压 (kN/m²)',
        'β：组件倾角 (°)，μ_f：压块/支座与屋面摩擦系数，A：单组件受风面积 (m²)',
        'Fu / Fh：垂直倾覆分力与水平推力 (kg)，K：安全系数，q_allow：屋面允许荷载 (kN/m²)',
      ],
      en: [
        'v: basic wind speed (m/s), w0 / wk: basic & characteristic wind pressure (kN/m²)',
        'β: tilt (°), μ_f: roof friction coefficient, A: windward area (m²)',
        'Fu / Fh: uplift & horizontal thrust (kg), K: safety factor, q_allow: allowable roof load (kN/m²)',
      ],
    },
    standards: ['GB 50009-2012', 'GB 55001-2021', 'ASCE 7'],
    assumptions: {
      zh: '同时校核抗风掀翻与水平抗滑移两项稳定工况取大值，并复核实际布块后屋面总等效面荷载是否满足结构限值。',
      en: 'Takes the governing mass of wind uplift vs sliding friction equilibrium and verifies total roof distributed bearing load.',
    },
  },
  'string-sizing': {
    equations: [
      'Voc(Tmin) = Voc · [1 + β_Voc · (Tmin − 25) / 100]',
      'Vmp(Tmax) = Vmp · [1 + β_Vmp · (Tmax − 25) / 100]',
      'Nmax = floor(V_inv_max / Voc(Tmin)),   Nmin = ceil(V_mppt_min / Vmp(Tmax))',
      'DC/AC = (N_mppt · N_str · P_str) / P_ac,   Isc,mppt = N_str · Isc ≤ Isc,max',
    ],
    variables: {
      zh: [
        'Voc / Vmp / Isc：STC 开路电压 / 工作电压 (V) / 短路电流 (A)',
        'β_Voc / β_Vmp：电压温度系数 (%/°C)，Tmin / Tmax：极端低温 / 组件工作高温 (°C)',
        'N_mppt / N_str：逆变器 MPPT 路数与每路并联串数，Isc,max：单路 MPPT 最大短路电流 (A)',
        'P_str / P_ac：单串功率 (kWp) 与逆变器交流额定功率 (kWac)',
      ],
      en: [
        'Voc / Vmp / Isc: STC open-circuit / MPP voltage (V) / short-circuit current (A)',
        'β_Voc / β_Vmp: voltage temp coeffs (%/°C), Tmin / Tmax: min ambient / max cell temp (°C)',
        'N_mppt / N_str: MPPT tracker count & strings per MPPT, Isc,max: max MPPT short-circuit current (A)',
        'P_str / P_ac: string power (kWp) & inverter AC rating (kWac)',
      ],
    },
    standards: ['GB 50797-2012 §6.4', 'IEC 62548'],
    assumptions: {
      zh: '同步校核低温开路耐压、高温 MPPT 下限、逆变器容配比及单路 MPPT 短路电流上限；双面组件 Isc 需计入背面增益余量。',
      en: 'Checks cold Voc, hot MPPT lower bound, DC/AC ratio, and MPPT Isc limit; allow rear-side Isc margin for bifacial modules.',
    },
  },
  'optimal-tilt': {
    equations: [
      'β_annual ≈ β_base(|φ|),   β_az = β_opt · cos(γ)',
      'β_winter ≈ β_base(|φ|) + 15°,   β_summer ≈ max(0, β_base(|φ|) − 15°)   （β_base 按纬度分段经验式）',
      'h_noon = 90° − |φ| + δ   （冬至 δ = −23.45°；夏季取 90° − |φ − 23.45°|，低纬度不会超过 90°）',
    ],
    variables: {
      zh: [
        'φ：场址地理纬度 (°)，γ：方位角偏南/北偏角 (°)',
        'β_annual / β_az：年发电推荐倾角与方位角修正倾角 (°)',
        'β_act：候选实际安装倾角 (°)，RelCapture：正午相对法向捕获效率 (%)',
      ],
      en: [
        'φ: site latitude (°), γ: array azimuth deviation (°)',
        'β_annual / β_az: annual optimal tilt & azimuth-adjusted tilt (°)',
        'β_act: candidate roof/actual tilt (°), RelCapture: relative noon incidence capture (%)',
      ],
    },
    standards: ['GB 50797-2012', 'PVsyst Meteo'],
    assumptions: {
      zh: '提供常见屋面候选倾角（5°–β_opt）多档对比；倾角 <10° 需注意雨水自清洁与积灰，大方位偏角宜适当放平倾角。',
      en: 'Compares candidate roof tilts (5°–β_opt); tilts <10° need self-cleaning drainage checks and large azimuth offsets favor flatter tilts.',
    },
  },
  'shading-length': {
    equations: [
      'sin(h) = sin(φ)·sin(δ) + cos(φ)·cos(δ)·cos(ω)',
      'cos(A) = (sin(h)·sin(φ) − sin(δ)) / (cos(h)·cos(φ))',
      'D_horiz = ΔH / [tan(h) / cos(A) + tan(α_g)]',
      'D_slope = D_horiz / cos(α_g),   D_ew = D_horiz · tan(A)',
    ],
    variables: {
      zh: [
        'ΔH：遮挡物相对组件下沿的高差 (m)，α_g：顺阴影方向坡度角 (°，上坡为正、下坡为负)',
        'h / A：太阳高度角 (°) 与太阳方位角',
        'D_horiz / D_slope：水平南北投影避让距与沿斜坡表面实际距离 (m)',
      ],
      en: [
        'ΔH: obstruction height above array bottom edge (m), α_g: ground slope (°; + uphill, - downhill)',
        'h / A: solar altitude (°) & solar azimuth',
        'D_horiz / D_slope: horizontal N–S clearance & along-slope clearance distance (m)',
      ],
    },
    standards: ['GB 50797-2012 §6.3'],
    assumptions: {
      zh: '支持坡地投影修正：下坡地形会显著拉长阴影，当光线倾角不大于下坡坡角时将产生理论无限长阴影。',
      en: 'Accounts for ground slope in shadow direction; downhill slopes lengthen shadows and steep negative slopes can cause infinite shading.',
    },
  },
  'wind-load': {
    equations: [
      'w0 = 0.5 · 1.25 · v² / 1000   (kN/m²)',
      'μz(A/B/C/D, z) = c_rough · (max(z, z_min) / 10)^(2α)   (GB 50009 幂律)',
      'wk = β_eff · |μs| · μz · w0,   wd = γQ · wk   (β_eff = βgz 围护 / βz 主体)',
      'Fk = wk · A,   Fd = wd · A   (kN)',
    ],
    variables: {
      zh: [
        'v：基本风速 (m/s)，w0：基本风压 (kN/m²)，z：组件离地高度 (m)',
        'A/B/C/D：GB 50009 地面粗糙度类别（α = 0.12 / 0.15 / 0.22 / 0.30）',
        'μz / μs / βz / γQ：高度系数、体型系数（正压/负吸）、风振系数与荷载分项系数',
      ],
      en: [
        'v: basic wind speed (m/s), w0: basic wind pressure (kN/m²), z: height above ground (m)',
        'A/B/C/D: GB 50009 terrain categories (α = 0.12 / 0.15 / 0.22 / 0.30)',
        'μz / μs / βz / γQ: height factor, shape coeff (pressure/uplift), gust factor, partial load factor',
      ],
    },
    standards: ['GB 50009-2012 §8', 'GB 55001-2021 §4.2', 'IEC 61215'],
    assumptions: {
      zh: '支持按 GB 50009 地面粗糙度与高度自动计算 μz 或手动输入。本模块每次只校核一个工况，wk 由输入的 |μs| 决定，不随“工况方向”切换自动变号：风吸（上掀，背面吸力型体系数，对背面额定荷载）与风压（下压，正面压力型体系数，对正面额定荷载）必须分别输入对应 μs 各算一次。',
      en: 'Supports automatic GB 50009 terrain-height μz calculation or manual override. Each run checks a single case: wk follows the |μs| you enter and does not change sign with a condition switch. Uplift (rear suction μs vs rear rating) and downward pressure (front pressure μs vs front rating) must be run separately.',
    },
  },
  'snow-load': {
    equations: [
      'μr(sliding) = 1.0 (β≤25°),  (60°−β)/35° (25°<β<60°),  0 (β≥60°)',
      'μr(blocked) = 1.0,   μr(drift) = 1.25',
      'sk = μr · s0,   sd = γQ · sk,   h_snow ≈ (sk · 1000 / (150 · 9.81)) × 100 cm',
    ],
    variables: {
      zh: [
        's0：基本雪压 (kN/m²)，β：组件倾角 (°)，μr：积雪分布系数（滑落/阻挡/漂积/自定义）',
        'γQ：荷载分项系数 (1.5 / 1.4)，sk / sd：标准值与设计值 (kN/m²)',
        'h_snow：按 150 kg/m³ 换算的等效积雪厚度 (cm)',
      ],
      en: [
        's0: ground snow load (kN/m²), β: tilt (°), μr: snow factor (sliding / blocked / drift / custom)',
        'γQ: partial load factor (1.5 / 1.4), sk / sd: characteristic & design snow load (kN/m²)',
        'h_snow: equivalent snow depth (cm at 150 kg/m³)',
      ],
    },
    standards: ['GB 50009-2012 §7', 'GB 55001-2021 §4.2', 'IEC 61215'],
    assumptions: {
      zh: '女儿墙挡雪或高低跨屋面雪漂堆积工况不能简单按斜屋面滑落折减，应选用阻挡或漂积系数。',
      en: 'Parapet-blocked or valley-drift roofs must not take steep-slope sliding credit; use blocked (1.0) or drift (1.25) modes.',
    },
  },
  'micro-pile': {
    equations: [
      'Ra = Quk / K = [u·Σ(qsik·li) + qpk·Ap] / K,   Ta = Tuk / K',
      'ρg = n_bar · d_bar² / d_mm²   (按配筋自动或手动输入)',
      'α = (m · b0 / (0.85 · Ec · I0))^(1/5),   αh = α · h',
      'L_req = max(L_req,comp, L_req,pull),   Rha = min(Rha_disp, Rha_crack)',
    ],
    variables: {
      zh: [
        'd / l / K：桩径 (m)、有效桩长 (m) 与竖向承载力安全系数（默认 2.0）',
        'n_bar / d_bar / ρg：纵筋根数、直径 (mm) 与截面配筋率',
        'Ra / Ta / Rha：单桩竖向抗压、抗拔与水平承载力特征值 (kN)',
        'L_req：反算满足受压与抗拔所需的最小有效桩长 (m)',
      ],
      en: [
        'd / l / K: pile diameter (m), effective length (m), and vertical safety factor (default 2.0)',
        'n_bar / d_bar / ρg: rebar count, bar diameter (mm), and reinforcement ratio',
        'Ra / Ta / Rha: characteristic compressive, uplift, and horizontal capacities (kN)',
        'L_req: minimum required effective pile length for compression & uplift (m)',
      ],
    },
    standards: ['JGJ 94-2008 §5.3 / §5.7', 'GB 50007-2011'],
    assumptions: {
      zh: '按 JGJ 94 弹性地基梁 m 法计算水平承载力；当 αh < 2.5 时桩偏刚性，建议按刚性短桩法复核。',
      en: 'Uses JGJ 94 elastic m-method for lateral capacity; if αh < 2.5, short rigid-pile behavior governs.',
    },
  },
  'color-steel-purlin': {
    equations: [
      'I_box = [b·h³ − (b−2t)·(h−2t)³] / 12,   W_box = 2·I_box / h',
      'Mmax = k_M · q_basic · L² / 8,   fmax = k_f · 5 · |q_std| · L⁴ / (384 · E · I)   (q = s · D2)',
      'σmax = Mmax / W ≤ fa,   fmax ≤ L / 400,   L_max = min(L_bend, L_max,defl)',
      'L_max,defl = ∛[384 · E · I / (2000 · k_f · |q_std|)],   R_H ≤ F_clamp · μ_slip',
    ],
    variables: {
      zh: [
        'b × h × t：自定义矩形方管截面宽、高、壁厚 (mm)，D2：檩条中心距 (mm)',
        'k_M / k_f：单跨简支 (1.0 / 1.0) 与多跨连续梁 (0.80 / 0.65) 弯矩/挠度修正系数',
        'q_basic / q_std：基本组合与标准组合均布线荷载 (N/mm)，L / L_max：实际跨距与最大允许跨距 (mm)',
      ],
      en: [
        'b × h × t: custom box-tube width, height, wall thickness (mm); D2: purlin spacing (mm)',
        'k_M / k_f: single-span (1.0 / 1.0) vs multi-span continuous (0.80 / 0.65) factors',
        'q_basic / q_std: factored & characteristic UDL (N/mm); L / L_max: span & max allowable span (mm)',
      ],
    },
    standards: ['GB 50017-2017', 'GB 50018-2002', 'GB 50429-2007'],
    assumptions: {
      zh: '弯曲强度与挠度均按均布线荷载 q = s·D2 模型求解，确保单跨与多跨连续檩条校核口径一致。',
      en: 'Both bending and deflection use the consistent UDL model q = s·D2 across single-span and continuous purlins.',
    },
  },
  'cable-drop': {
    equations: [
      'S_eff = S · n_parallel,   I_z,eff = I_z · k_derate · n_parallel',
      'ΔU = k_sys · I · L · ρ / S_eff   (DC: k=2, AC1φ: 2cosφ, AC3φ: √3cosφ)',
      'L_max = (U_sys · ΔU%_target / 100 · S_eff) / (k_sys · I · ρ)',
      'P_loss = n_cond · I² · ρ · L / S_eff',
    ],
    variables: {
      zh: [
        'S / n_parallel：单根导体截面 (mm²) 与并联根数，S_eff：等效总截面',
        'k_derate：环境温度与成束敷设载流量折减系数，I_z,eff：修正后允许载流量 (A)',
        'L / L_max：实际单程长度与满足目标压降的最大允许单程长度 (m)',
      ],
      en: [
        'S / n_parallel: conductor size (mm²) & parallel runs, S_eff: effective total area',
        'k_derate: temp & grouping derating factor, I_z,eff: derated ampacity (A)',
        'L / L_max: actual vs max allowable one-way length at target drop % (m)',
      ],
    },
    standards: ['GB 50217-2018', 'NB/T 10128', 'IEC 60364-5-52'],
    assumptions: {
      zh: '并联敷设应确保各分支路径长度与接触电阻一致；高温桥架或穿管并排敷设务必引入载流量修正系数 k_derate。',
      en: 'Parallel runs must share equal length and termination impedance; apply k_derate for elevated ambient temp and grouping.',
    },
  },
  'grounding-resistance': {
    equations: [
      'R1 = (ρ / (2π · L)) · [ln(8L / d) − 1],   Rv = R1 / (n · η)',
      'Rh = ρ / (4 · √(A / π)) + ρ / L_h   (复合水平接地网)',
      'R_total = (Rh · Rv) / ((Rh + Rv) · η_comp)',
      'n_req = ceil(R1 / (R_target · η))',
    ],
    variables: {
      zh: [
        'ρ / L / d：土壤电阻率 (Ω·m)、垂直接地极长度 (m) 与直径 (mm)',
        'A / L_h：水平接地网面积 (m²) 与水平扁钢总长 (m)',
        'Rv / Rh / R_total：垂直极、水平网及复合接地系统电阻 (Ω)',
      ],
      en: [
        'ρ / L / d: soil resistivity (Ω·m), vertical rod length (m), and diameter (mm)',
        'A / L_h: horizontal grid area (m²) and total flat-steel strip length (m)',
        'Rv / Rh / R_total: vertical rod, horizontal mesh, and composite ground resistance (Ω)',
      ],
    },
    standards: ['GB/T 50065-2011', 'DL/T 621-1997'],
    assumptions: {
      zh: '支持纯垂直接地极与“垂直接地极 + 水平接地网”复合计算，并输出接地钢材估算清单。',
      en: 'Models both vertical-rod-only and composite vertical + horizontal mesh grounding systems with steel material BOM.',
    },
  },
  'panel-load': {
    equations: [
      '单负荷: Pjs = Kx · Pe,   Qjs = Pjs · tanφ,   Sjs = Pjs / cosφ',
      '多回路聚合: Pjs = K_Σ · Σ(Pe_i · Kx_i),   Qjs = K_Σ · Σ(Pe_i · Kx_i · tanφ_i)',
      'Sjs = √(Pjs² + Qjs²),   Ijs = Sjs · 1000 / (k_phase · U)',
      '过载配合 (GB 50054): I_b ≤ I_n ≤ I_z   (I_n ≥ K_margin · Ijs, 电缆载流量 I_z ≥ I_n)',
    ],
    variables: {
      zh: [
        'Pe_i / Kx_i / cosφ_i：各支路装机功率 (kW)、需要系数与功率因数',
        'K_Σ：多回路同时系数，Sjs：聚合总视在计算负荷 (kVA)',
        'I_b (Ijs) / I_n / I_z：计算电流、断路器整定电流与铜芯电缆允许载流量 (A)',
      ],
      en: [
        'Pe_i / Kx_i / cosφ_i: branch power (kW), demand factor, and power factor',
        'K_Σ: coincidence factor across circuits, Sjs: aggregated apparent demand (kVA)',
        'I_b (Ijs) / I_n / I_z: design current, standard breaker rating, and Cu XLPE cable ampacity (A)',
      ],
    },
    standards: ['GB 50054-2011 §6.3.2', 'JGJ 16-2008'],
    assumptions: {
      zh: '按 GB 50054-2011 §6.3.2 严格校核 Ib ≤ In ≤ Iz 过载保护配合，断路器 Icu 与选择性需结合短路电流复核。',
      en: 'Enforces GB 50054-2011 §6.3.2 overload coordination (Ib ≤ In ≤ Iz); verify breaker Icu against local fault level.',
    },
  },
  'transformer-sizing': {
    equations: [
      'Pjs = Kx · P,   S_pre = Pjs / cosφ₁,   Qc = Pjs · (tanφ₁ − tanφ_target)',
      'S_comp = Pjs / cosφ_target   (启用无功补偿时),   S_overload = S_comp · K_overload',
      'S_design = S_overload · K_margin,   β = S_comp / S_rated',
      'η = Pjs / (Pjs + P0 + Pk · β²) × 100%,   E_loss,yr = P0 · T_energized + Pk · β² · τ_loss',
    ],
    variables: {
      zh: [
        'P / Kx / cosφ₁ / cosφ_target：接入功率 (kW)、同时系数、补偿前与目标功率因数',
        'Qc：所需无功补偿容量 (kvar)，K_overload / K_margin：逆变器连续过载系数与扩容裕度',
        'P0 / Pk / T_energized / τ_loss：变压器空载/负载损耗 (kW) 与年带电/等效损耗小时数',
      ],
      en: [
        'P / Kx / cosφ₁ / cosφ_target: connected power (kW), demand factor, pre-comp & target cosφ',
        'Qc: required reactive compensation (kvar), K_overload / K_margin: inverter overload & expansion margin',
        'P0 / Pk / T_energized / τ_loss: no-load/load losses (kW) & energized/load-loss hours/yr',
      ],
    },
    standards: ['GB 50053-2013', 'GB 20052-2024', 'NB/T 32026'],
    assumptions: {
      zh: '支持无功补偿容量与补偿后视在负荷核算，显式计入逆变器 1.10× 连续过载工况并按 SCB13/14/18/S20 估算年损耗。',
      en: 'Models reactive compensation Qc, explicit inverter continuous overload (1.10×), and annual losses per SCB13/14/18/S20.',
    },
  },
  'cable-tray-sizing': {
    equations: [
      'A_cables = Σ [n_i · (π · d_i² / 4)]',
      'W_total = Σ (n_i · w_i) + W_extra ≤ W_allow   (kg/m)',
      'A_req = A_cables / (η_fill / 100),   W_req = A_req / H_tray',
    ],
    variables: {
      zh: [
        'd_i / n_i / w_i：第 i 类电缆外径 (mm)、根数与单位线重 (kg/m)',
        'W_extra / W_allow：施工检修/附件附加荷载余量与桥架允许均布荷载 (kg/m)',
        'η_fill：允许填充率（动力 ≤40%，控制 ≤50%），H_tray：桥架高度 (mm)',
      ],
      en: [
        'd_i / n_i / w_i: outer diameter (mm), count, and unit weight (kg/m) of cable group i',
        'W_extra / W_allow: maintenance/hardware load allowance & allowable tray structural load (kg/m)',
        'η_fill: allowed fill ratio (power ≤40%, control ≤50%), H_tray: tray height (mm)',
      ],
    },
    standards: ['GB 50217-2018 §5.2', 'CECS 31-2006'],
    assumptions: {
      zh: '支持多规格电缆混敷截面积与均布线重叠加计算，结构承载校核计入施工检修附加荷载 W_extra。',
      en: 'Sums area and weight across mixed cable groups and checks total structural load including maintenance allowance W_extra.',
    },
  },
  'conduit-fill': {
    equations: [
      'A_total = Σ (n_i · A_i)   或   Σ (n_i · π · d_i² / 4)',
      'A_req = A_total / (η_fill / 100)',
      'Round: φ_id,req = √(4 · A_req / π),   n_conduit = ceil(A_req / A_max_std)',
    ],
    variables: {
      zh: [
        'A_i / d_i / n_i：第 i 组电线截面积 (mm²) 或外径 (mm) 与根数',
        'η_fill：允许管槽占用率，φ_id,req：所需线管有效内径 (mm)',
        'n_conduit：当单管超出最大标准管径时的分管并行根数建议',
      ],
      en: [
        'A_i / d_i / n_i: wire group cross-section (mm²) or outer diameter (mm) & count',
        'η_fill: allowed fill ratio, φ_id,req: required conduit inner ID (mm)',
        'n_conduit: parallel multi-conduit split count when exceeding largest standard conduit',
      ],
    },
    standards: ['GB 50303-2015', 'NEC Chapter 9'],
    assumptions: {
      zh: '支持 PVC 公称外径扣壁厚内径、SC 焊接钢管内径及直接内径三种口径体系，超限自动给出分管并行建议。',
      en: 'Supports PVC wall-deducted ID, steel SC ID, and direct inner ID sizing, with automatic parallel multi-conduit split guidance.',
    },
  },
  'busbar-sizing': {
    equations: [
      'I_head = I_m / 2  (中间出线)   或   I_m  (单端出线),   S_actual = W · t',
      'P_loss/m = I² · ρ / S_actual,   ΔT = P_loss/m / [h_c · 2(W + t) / 1000]',
      'I_allow = √[ΔT_limit · h_c · 2(W + t) / 1000 · S_actual / ρ]',
      'm_linear = S_actual · ρ_m / 1000   (kg/m)',
    ],
    variables: {
      zh: [
        'I_m / W × t：工作电流 (A) 与汇流条/焊带截面尺寸 (mm)',
        'h_c / ΔT：自然对流综合散热系数 (W/(m²·K)) 与稳态估算温升 (K)',
        'I_allow / m_linear：目标温升下的估算载流量 (A) 与单位米重 (kg/m)',
      ],
      en: [
        'I_m / W × t: operating current (A) & busbar dimensions (mm)',
        'h_c / ΔT: convective heat transfer coeff (W/(m²·K)) & steady-state temp rise (K)',
        'I_allow / m_linear: estimated ampacity at ΔT_limit (A) & linear mass (kg/m)',
      ],
    },
    standards: ['IEC 61215', 'GB/T 31985'],
    assumptions: {
      zh: '稳态温升按自由空气表面散热简化估算；层压封装内汇流条受 EVA/背板热阻影响，需结合热斑与湿热试验确认。',
      en: 'Steady-state ΔT uses free-air convection approximation; encapsulated busbars inside laminates require thermal validation.',
    },
  },
  'annual-generation': {
    equations: [
      'E_0 = P_dc · H_peak · PR,   E_1 = E_0 · (1 − d_1 / 100)',
      'E_y = E_0 · (1 − d_1 / 100) · (1 − d_a / 100)^(y − 1)   (y = 1..N)',
      'CF = [E_1 / (P_dc · 8760)] × 100%,   E_total = Σ E_y   (y = 1..N)',
      'T_blend = r_self · T_self + (1 − r_self) · T_export,   Rev = E_total · T_blend',
    ],
    variables: {
      zh: [
        'P_dc / H_peak / PR：直流装机容量 (kWp)、年峰值日照小时数 (h/yr) 与系统效率 PR',
        'E_0 / E_1：首年理论发电量与计入首年衰减后的第 1 年实际发电量 (kWh/yr)',
        'CF：首年容量因子 (%)，d_1 / d_a / N：首年/逐年衰减率与计算年限',
        'r_self / T_self / T_export：自发自用比例 (%)、自用电价与余电上网电价 (元/kWh)',
      ],
      en: [
        'P_dc / H_peak / PR: DC capacity (kWp), annual peak sun hours (h/yr), and Performance Ratio',
        'E_0 / E_1: Year-1 nominal energy & Year-1 net energy after first-year degradation (kWh/yr)',
        'CF: Year-1 capacity factor (%), d_1 / d_a / N: degradation rates & lifetime (yrs)',
        'r_self / T_self / T_export: self-consumption ratio (%), self-use & export tariffs',
      ],
    },
    standards: ['GB 50797-2012', 'IEC 61724-1'],
    assumptions: {
      zh: '毛发电收益按加权综合电价估算，未扣除运维成本、税金及融资折现；正式经济评价请建立全投资现金流表。',
      en: 'Gross revenue uses blended self-consumption/export tariff without O&M, taxes, or discounting; use full cash-flow models for IRR.',
    },
  },
  'degradation-table': {
    equations: [
      '复合质保模型: P(y) = P_0 · (1 − d_1/100) · (1 − d_a/100)^(y − 1)',
      '线性相加模型: P(y) = P_0 · [1 − d_1/100 − (y − 1) · d_a/100]',
      'R(y) = [P(y) / P_0] × 100%',
    ],
    variables: {
      zh: [
        'P_0 / d_1 / d_a：初始功率 (Wp)、首年衰减率 (%) 与第 2 年起年衰减率 (%/年)',
        'P(y) / R(y)：第 y 年输出功率 (Wp) 与功率保持率 (%)',
        '相对常规 PERC 基准（首年 2% + 年 0.55%）：展示 N 型/高效组件额外保持率增益',
      ],
      en: [
        'P_0 / d_1 / d_a: initial power (Wp), year-1 drop (%), and annual degradation (%/yr)',
        'P(y) / R(y): output power (Wp) and retention ratio (%) in year y',
        'Compared against conventional PERC baseline (2% + 0.55%/yr) for retention gain',
      ],
    },
    standards: ['IEC 61215', '厂家功率质保曲线'],
    assumptions: {
      zh: '支持复合递减与线性相加两种常见质保书写法，并支持逐年明细表一键导出 CSV。',
      en: 'Supports both compound and additive-linear warranty formulas, with one-click CSV export of the year-by-year schedule.',
    },
  },
  'module-power': {
    equations: [
      'A_cell = (W_cell · H_cell / 10⁶) · (f_area / 100)   (m²)',
      'P_cell = A_cell · η_cell · 1000   (W/片)',
      'P_module = P_cell · N_eq · (CTM / 100),   ΔP = P_module − P_cell · N_eq',
      'Bin_5W = floor(P_module / 5) × 5',
      'P_bifacial = P_module · (1 + G_rear / 100)   或   P_module · (1 + φ · G_irr / 1000)',
    ],
    variables: {
      zh: [
        'W_cell × H_cell / f_area：硅片外形尺寸 (mm) 与倒角有效面积系数 (%)',
        'A_cell / η_cell：单片有效受光面积 (m²) 与电池片转换效率 (%)',
        'N_eq：等效整片电池片数（如 144 半片 = 72 整片）',
        'CTM / ΔP：封装功率比 (%) 与封装功率增减值 (W)，Bin_5W：向下取整 5W 铭牌分档',
        'G_rear / φ / G_irr：背面增益 (%) 或 BNPI 双面率 (%) × 背面辐照度 (W/m²)',
      ],
      en: [
        'W_cell × H_cell / f_area: wafer dimensions (mm) & chamfer effective area factor (%)',
        'A_cell / η_cell: active cell area (m²) & cell conversion efficiency (%)',
        'N_eq: equivalent full-cell count (e.g. 144 half-cut = 72 full cells)',
        'CTM / ΔP: Cell-to-Module ratio (%) & packaging gain/loss (W), Bin_5W: 5W nameplate bin',
        'G_rear / φ / G_irr: direct rear gain (%) or BNPI bifaciality (%) × rear irradiance (W/m²)',
      ],
    },
    standards: ['IEC 60904', 'IEC TS 60904-1-2 (BNPI)', 'STC (1000 W/m², 25°C, AM1.5)'],
    assumptions: {
      zh: '支持预设库查表与自由参数模式；CTM 经验值综合反映光学增益（0BB/增透/背板反射）与电学损耗，实际分档以层压实测 IV 为准。',
      en: 'Supports both database lookup and custom cell recipes; CTM captures optical gains (0BB/ARC/backsheet) and ohmic losses — final binning requires flash-test IV.',
    },
  },
  'module-area-density': {
    equations: [
      'A_mod = (W_mod · H_mod) / 10⁶   (m²),   Packing = (A_cells / A_mod) × 100%',
      'η_mod = (P_mod / (A_mod · 1000)) × 100%,   w_area = m_mod / A_mod   (kg/m²)',
      'P_40HQ = N_40HQ · P_mod / 1000   (kWp)',
    ],
    variables: {
      zh: [
        'W_mod × H_mod / m_mod：组件外形尺寸 (mm) 与单块重量 (kg)',
        'Packing / η_mod：电池片占空比 (%) 与整板 STC 效率 (%)',
        'w_area / P_spec：单位面积重量 (kg/m²) 与比功率 (W/kg)',
        'N_40HQ / P_40HQ：40尺高柜装箱块数估算与单柜总容量 (kWp)',
      ],
      en: [
        'W_mod × H_mod / m_mod: module outer dimensions (mm) & module mass (kg)',
        'Packing / η_mod: cell packing ratio (%) & STC module efficiency (%)',
        'w_area / P_spec: areal mass (kg/m²) & specific power (W/kg)',
        'N_40HQ / P_40HQ: estimated 40\'HQ container module count & total capacity (kWp)',
      ],
    },
    standards: ['IEC 61215', 'IEC 60904'],
    assumptions: {
      zh: '40\'HQ 装箱估算基于托盘规格与组件块数参考，实际装柜量需按厂家托盘尺寸及集装箱内限高/限重核实。',
      en: '40\'HQ container estimate uses pallet count and modules/pallet; verify exact loading against manufacturer pallet specs and weight limits.',
    },
  },
  'layout-estimate': {
    equations: [
      'N_mod = floor((A_site · GCR) / A_mod),   P_dc = N_mod · P_mod / 1000',
      'P_ac = P_dc / R_dc_ac,   N_inv = ceil(P_ac / P_inv_unit),   N_tx = ceil(P_ac,act / S_tx)',
      'L_perim = 2 · (√(A_site / r) + √(A_site · r))',
    ],
    variables: {
      zh: [
        'A_site / GCR / r：场地面积 (m²)、地面覆盖率与场地长宽比',
        'P_dc / P_ac / R_dc_ac：直流装机 (kWp)、目标交流功率 (kWac) 与容配比',
        'N_inv / N_tx / L_perim：推荐逆变器台数、箱变台数与估算场地围栏周长 (m)',
      ],
      en: [
        'A_site / GCR / r: usable site area (m²), ground coverage ratio, and aspect ratio',
        'P_dc / P_ac / R_dc_ac: DC capacity (kWp), target AC power (kWac), and DC/AC ratio',
        'N_inv / N_tx / L_perim: suggested inverter & transformer counts and estimated perimeter (m)',
      ],
    },
    standards: ['GB 50797-2012', 'NB/T 10394'],
    assumptions: {
      zh: '按整体 GCR 及矩形长宽比作方案级容量、设备台数与围墙周长初估，施工图需扣除道路与不规则边角。',
      en: 'Preliminary estimate of capacity, inverter/transformer block counts, and perimeter fence; detailed design excludes roads and corners.',
    },
  },
  'array-layout-dimension': {
    equations: [
      '单矩阵: W = cols·W_mod + (cols−1)·gap,   L = rows·L_mod + (rows−1)·gap',
      '地面多排: L_proj = L_table · cos(β),   L_ground = (N_rows − 1) · pitch + L_proj',
      'A_total = W_ground · L_ground · (1 + margin / 100),   P_array = N_mod · P_mod / 1000',
    ],
    variables: {
      zh: [
        'L_mod × W_mod / gap：组件尺寸与间隙 (mm)，rows × cols：单组阵列行列数',
        'N_rows / pitch / β：地面排数、前后排中心距 (m) 与安装倾角 (°)',
        'L_proj / A_total / GCR：水平投影长度、含通道总占地 (m²) 与实际占地覆盖率 (%)',
      ],
      en: [
        'L_mod × W_mod / gap: module size & gap (mm), rows × cols: table rows & columns',
        'N_rows / pitch / β: ground array row count, row pitch (m), and tilt angle (°)',
        'L_proj / A_total / GCR: horizontal projection, total footprint (m²), and ground GCR (%)',
      ],
    },
    standards: ['GB 50797-2012'],
    assumptions: {
      zh: '支持屋面紧密矩阵与地面多排含排间距两种排布模式，自动校验排间距是否小于投影长度（前后重叠）。',
      en: 'Supports both dense matrix and multi-row ground array modes with automatic row-overlap check against horizontal projection.',
    },
  },
  'steel-weight': {
    equations: [
      'M_net = Σ (L_i · N_i · w_i)   (kg)',
      'M_gross = M_net · (1 + margin / 100),   Cost = M_gross · Price_per_kg',
      'Intensity = M_gross / P_dc   (kg/kWp)',
    ],
    variables: {
      zh: [
        'L_i / N_i / w_i：第 i 类构件（立柱/主梁/檩条/斜撑）单根长度 (m)、数量与线密度 (kg/m)',
        'margin：下料损耗与热镀锌增重余量 (%)',
        'M_gross / Intensity：含损耗总钢材重量 (kg / t) 与单位千瓦用钢量 (kg/kWp)',
      ],
      en: [
        'L_i / N_i / w_i: member length (m), quantity, and linear weight (kg/m) for item i',
        'margin: cutting waste & galvanizing allowance (%)',
        'M_gross / Intensity: gross steel mass (kg / t) and specific steel consumption (kg/kWp)',
      ],
    },
    standards: ['GB/T 706-2016', 'GB/T 6728-2017'],
    assumptions: {
      zh: '支持多构件 BOM 明细汇总估算，热镀锌加工费、高强螺栓及基础预埋件需另行计列。',
      en: 'Multi-member BOM aggregation using theoretical section weights; budget galvanizing fees, fasteners, and anchors separately.',
    },
  },
  'carbon-reduction': {
    equations: [
      'CO2_yr = E_yr · EF_grid / 1000   (t/yr),   Coal_yr = E_yr · f_coal / 1000   (tce/yr)',
      'SO2_yr = E_yr · 0.16 / 1000,   NOx_yr = E_yr · 0.15 / 1000,   Dust_yr = E_yr · 0.03 / 1000',
      'Value_yr = CO2_yr · P_carbon,   CO2_life = CO2_yr · N_years',
    ],
    variables: {
      zh: [
        'E_yr / EF_grid / f_coal：年发电量 (kWh/yr)、电网排放因子与标煤折算系数',
        'P_carbon / Value_yr：碳交易单价 (元/t CO₂) 与年碳减排资产价值 (元)',
        'SO2 / NOx / Dust：火电替代协同减少的二氧化硫、氮氧化物与烟尘排放 (kg/yr)',
      ],
      en: [
        'E_yr / EF_grid / f_coal: annual generation (kWh/yr), grid EF, and standard coal factor',
        'P_carbon / Value_yr: carbon price (CNY/t CO₂) & annual carbon credit value',
        'SO2 / NOx / Dust: co-benefit SO₂, NOₓ, and particulate displacement (kg/yr)',
      ],
    },
    standards: ['生态环境部全国电网排放因子', 'GB/T 2589-2020'],
    assumptions: {
      zh: '树木固碳按 18.3 kg CO₂/(棵·年)、SO₂/NOₓ/烟尘按煤电平均排放强度估算；正式碳资产申报需按批复方法学核算。',
      en: 'Tree offset uses ~18.3 kg CO₂/(tree·yr) and air pollutants follow average coal-power displacement intensities.',
    },
  },
  'battery-capacity': {
    equations: [
      'E_nom = (E_daily · D_autonomy / 1000) / (DoD · η_sys · f_temp)   (kWh)',
      'S = round(V_sys / V_block),   P = ceil(Ah_req / Ah_block)',
      'E_bank = S · V_block · P · Ah_block / 1000,   C_rate = (P_peak / V_sys) / C_Ah',
    ],
    variables: {
      zh: [
        'E_daily / D_autonomy / DoD / η_sys / f_temp：日用电量、自给天数、放电深度、效率与温老系数',
        'V_block / Ah_block：单个电芯或电池包规格，S × P：串联数 × 并联组数',
        'E_bank / C_rate：实际成组容量 (kWh) 与峰值放电倍率 (C)',
      ],
      en: [
        'E_daily / D_autonomy / DoD / η_sys / f_temp: daily load, autonomy days, DoD, efficiency, derating',
        'V_block / Ah_block: battery module/cell spec, S × P: series × parallel count',
        'E_bank / C_rate: installed bank energy (kWh) and peak discharge C-rate',
      ],
    },
    standards: ['IEC 61427', 'GB 50797-2012', 'IEEE 485'],
    assumptions: {
      zh: '按选定电池模块/电芯规格自动给出 S×P 成组数量、实际装机能量、估算重量及安全充放电功率校核。',
      en: 'Sizes S×P pack count, actual installed energy, weight, and safe continuous power from selected battery block specs.',
    },
  },
  'offgrid-sizing': {
    equations: [
      'P_req = (E_daily · K_margin) / (PSH · η_sys),   N_mod = ceil(P_req / P_mod)',
      'I_mppt_min = 1.25 · (P_actual / V_sys)',
      'Voc_cold = 1.15 · N_series · Voc ≤ V_mppt_max',
      'Days_rec = E_daily / (P_actual · PSH · η_sys − E_daily)',
    ],
    variables: {
      zh: [
        'E_daily / PSH / η_sys / K_margin：日负载、最不利月峰值日照、综合效率与冗余系数',
        'N_series / Voc / V_mppt_max：每串串联块数、组件 Voc 与 MPPT 控制器耐压上限 (V)',
        'Days_rec：连续阴雨亏电 1 日后依靠晴日余量回充补满所需天数',
      ],
      en: [
        'E_daily / PSH / η_sys / K_margin: daily load, worst-month PSH, efficiency, and margin',
        'N_series / Voc / V_mppt_max: series modules per string, module Voc, and MPPT max Voc (V)',
        'Days_rec: sunny recharge recovery days after one cloudy deficit day',
      ],
    },
    standards: ['IEEE 1562', 'IEC 62124'],
    assumptions: {
      zh: '同时校核组件冷态 1.15× Voc 是否超出 MPPT 控制器耐压，以及方阵每日能量盈余是否足以在合理天数内回充蓄电池。',
      en: 'Checks 1.15× cold string Voc against MPPT max voltage and estimates sunny-day battery recharge recovery time.',
    },
  },
  'roof-load-check': {
    equations: [
      'gk = (g_system + g_ballast) · 9.80665 / 1000   (kN/m²)',
      'c1 = 1.3·gk + 1.5·s_k,   c2 = 1.3·gk + 1.5·q_live,   c3 = 1.0·gk − 1.5·w_k',
      'control = max(c1, c2),   util = control / q_allow × 100%',
      'Δm_ballast = max(0, −c3) · 1000 / 9.80665   (kg/m²)',
    ],
    variables: {
      zh: [
        'g_system / g_ballast：组件+支架自重与配重折算面荷载 (kg/m²)，q_allow：屋面允许附加均布荷载 (kN/m²)',
        's_k / w_k / q_live：雪荷载标准值、风吸标准值、屋面检修活荷载 (kN/m²)',
        'c1 / c2 / c3：承载能力极限状态的基本组合（恒+雪、恒+活）与上拔（恒−风吸）组合 (kN/m²)',
      ],
      en: [
        'g_system / g_ballast: PV + racking and ballast load (kg/m²), q_allow: allowable added roof load (kN/m²)',
        's_k / w_k / q_live: snow, wind uplift and maintenance live load (kN/m²)',
        'c1 / c2 / c3: ULS combinations (dead+snow, dead+live) and uplift (dead−wind) in kN/m²',
      ],
    },
    standards: ['GB 55001-2021 §3', 'GB 50009-2012 §3/§7/§8', 'GB 50797-2012'],
    assumptions: {
      zh: '按水平投影面均布荷载做首轮屋面承载复核：只比较面荷载与允许值，不核算夹具/支座的局部集中反力、檩条与屋架局部承载力、防水层与粘结。允许荷载必须取自原结构图或鉴定报告。',
      en: 'First-pass uniform-load check on the horizontal projection. Compares distributed loads only — clamp/support point reactions, purlin and truss local capacity, waterproofing and bonding need separate checks. The allowable load must come from original drawings or an appraisal report.',
    },
  },
  'anchor-pullout': {
    equations: [
      'N_Rk,c = 7.0 · √f_cu · h_ef^1.5 / 1000 · min(1, c1/(1.5·h_ef), s/(3·h_ef))   (kN)',
      'N_Rk,s = A_s · f_uk / 1000   (kN)',
      'N_Rk = min(N_Rk,c, N_Rk,s),   N_Rd = N_Rk / 1.8,   SF = N_Rd / N',
      'h_ef,req = [ 1.8·N·1000 / (7.0·√f_cu · min(edgeF, spacingF)) ]^(2/3)   (mm)',
      'N_Rk(screw) = 3.0 · t · 0.8   (kN, 经验式)',
    ],
    variables: {
      zh: [
        'f_cu：混凝土立方体抗压强度 (MPa)，h_ef：有效锚固深度 (mm)，c1：边距 (mm)，s：锚栓间距 (mm)',
        'A_s：螺栓应力截面积 (mm²)，f_uk：钢材抗拉强度 (MPa)，N：单个锚栓设计拉力 (kN)',
        'edgeF = min(1, c1/(1.5h_ef))，spacingF = min(1, s/(3h_ef))：边距与间距折减系数',
      ],
      en: [
        'f_cu: concrete cube strength (MPa), h_ef: effective embedment (mm), c1: edge distance (mm), s: anchor spacing (mm)',
        'A_s: tensile stress area (mm²), f_uk: steel ultimate strength (MPa), N: design tension per anchor (kN)',
        'edgeF = min(1, c1/(1.5h_ef)), spacingF = min(1, s/(3h_ef)): edge and spacing reduction factors',
      ],
    },
    standards: ['GB 50797-2012', 'ETAG 001 / EOTA TR 029', 'GB 50010-2010'],
    assumptions: {
      zh: '混凝土锥体承载力按 7.0·√f_cu·h_ef^1.5 的简化式估算并乘以边距/间距折减，未计入基材开裂、群锚叠加、长期荷载与地震工况；压型钢板自攻钉为经验式，必须用厂家拉拔试验数据复核。',
      en: 'Concrete cone capacity uses the simplified 7.0·√f_cu·h_ef^1.5 expression with edge/spacing reduction; cracked concrete, group effects, sustained load and seismic cases are not covered. Screw capacity is empirical — verify with manufacturer pull-out tests.',
    },
  },
  'clamp-reaction': {
    equations: [
      'A = L · B / 10^6   (m²),   F_total = q_d · A · 1000   (N)',
      'F_point = F_total / n_clamp   (N)',
      'q_rail = q_d · (B / n_rail) / 1000   (kN/m)',
      'σ_glass = 0.5 · q_d · l_span² / t² / 10^6   (MPa)',
      'σ_clamp = F_point / (a · b)   (MPa)',
    ],
    variables: {
      zh: [
        'L / B：组件长边与短边 (mm)，q_d：设计面荷载 (Pa)，n_clamp：压块/夹具数量，n_rail：导轨根数',
        'a / b：压块接触面尺寸 (mm)，t：玻璃厚度 (mm)，l_span：板跨（夹点间距与短边取小，mm）',
        'σ_glass：玻璃最大弯曲应力，σ_clamp：压块承压应力 (MPa)',
      ],
      en: [
        'L / B: module long and short side (mm), q_d: design pressure (Pa), n_clamp: clamp count, n_rail: rail count',
        'a / b: clamp contact size (mm), t: glass thickness (mm), l_span: governing span (mm)',
        'σ_glass: peak glass bending stress, σ_clamp: clamp bearing stress (MPa)',
      ],
    },
    standards: ['GB 50009-2012 §8', 'IEC 61215', 'GB 15763.2'],
    assumptions: {
      zh: '玻璃按四边简支板、均布荷载取 0.5·q·l²/t² 的简化弯曲应力；压块按名义接触面积均分反力。未考虑风吸/风压组合、玻璃自重与边框约束、夹具滑移与螺栓预紧损失。',
      en: 'Glass stress uses the simply-supported plate simplification 0.5·q·l²/t² under uniform load; clamp reaction is spread over the nominal contact area. Load combinations, glass self-weight, frame restraint, clamp slip and bolt preload loss are not modelled.',
    },
  },
  'purlin-multispan': {
    equations: [
      'M_B = c_B · q · L²,   M_S = c_S · q · L²,   M_max = max(M_B, M_S)   (kN·m)',
      'σ = M_max · 1000 / W   (MPa)',
      'δ = c_δ · q · L_mm^4 / (E · 1000 · I · 10^4)   (mm)',
      'δ_allow = L_mm / limit,   R_edge = c_R1 · q · L,   R_mid = c_R2 · q · L   (kN)',
    ],
    variables: {
      zh: [
        'q：檩条线荷载设计值 (kN/m)，L：单跨跨度 (m)，I / W：截面惯性矩 (cm⁴) 与抵抗矩 (cm³)，E：弹性模量 (GPa)',
        'c_B / c_S / c_δ / c_R：按连续跨数（2～6 跨）取用的弯矩、挠度与支座反力系数',
        'σ_allow = 215 MPa（Q235，t ≤ 16 mm），挠度限值取 L/150～L/250',
      ],
      en: [
        'q: design line load (kN/m), L: span (m), I / W: moment of inertia (cm⁴) and section modulus (cm³), E: Young modulus (GPa)',
        'c_B / c_S / c_δ / c_R: moment, deflection and reaction coefficients for 2–6 continuous spans',
        'σ_allow = 215 MPa (Q235, t ≤ 16 mm); deflection limit L/150–L/250',
      ],
    },
    standards: ['GB 50018-2002', 'GB 50017-2017', 'GB 50797-2012'],
    assumptions: {
      zh: '按等跨连续梁查表取弯矩/挠度/反力系数，荷载为竖向均布；未做整体稳定（侧向失稳）、扭转变形、风吸上拔与檩托局部承压验算，冷弯薄壁型钢的有效截面折减也未计入。',
      en: 'Equal-span continuous beam coefficients are used with a uniform vertical load. Overall lateral-torsional stability, wind uplift, purlin-cleat local bearing and cold-formed effective-width reduction are not covered.',
    },
  },
  'short-circuit-thermal': {
    equations: [
      'S_min = I_k · √t / k   (mm²)',
      'S_eff = S · n,   util = S_min / S_eff × 100%',
      'I_k,max = k · S_eff / √t / 1000   (kA)',
      't_max = (k · S_eff / I_k)²   (s)',
    ],
    variables: {
      zh: [
        'I_k：预期短路电流 (kA)，t：保护动作时间 (s)，S：单根截面 (mm²)，n：并联根数',
        'k：热稳定系数 (A·√s/mm²)，PVC 铜 115 / 铝 76；XLPE 铜 143 / 铝 94；裸导体铜 176 / 铝 116',
        'S_min：满足热稳定所需最小截面，I_k,max / t_max：当前截面的耐流与耐时上限',
      ],
      en: [
        'I_k: prospective fault current (kA), t: clearing time (s), S: section per run (mm²), n: parallel runs',
        'k: thermal constant (A·√s/mm²) — PVC Cu 115 / Al 76; XLPE Cu 143 / Al 94; bare Cu 176 / Al 116',
        'S_min: minimum thermal section; I_k,max / t_max: withstand current and time of the selected section',
      ],
    },
    standards: ['GB 50054-2011 附录 A', 'IEC 60364-4-43 表 43.1'],
    assumptions: {
      zh: '按绝热过程计算（忽略散热），电流取对称短路电流有效值，未计入直流分量与限流型断路器的截断效应；动作时间应取保护电器的最长分断时间。',
      en: 'Adiabatic heating assumption (no heat loss) using the symmetrical rms fault current; DC component and current-limiting device let-through are ignored. Use the longest clearing time of the protective device.',
    },
  },
  'protection-coordination': {
    equations: [
      'ratio = I_n1 / I_n2 ≥ ratio_req   (熔断器 1.6、MCCB 1.5、MCB 2.0)',
      'I_trip1 = 1.6 · I_n1   (上级为熔断器，按熔断系数)',
      'I_trip1 = k_inst · I_n1   (上级为断路器，按瞬动整定倍数)',
      '电流选择性：I_trip1 ≥ I_k,local；  I_n1,req = 标准序列中 ≥ ratio_req · I_n2 的最小值',
    ],
    variables: {
      zh: [
        'I_n1 / I_n2：上级与下级额定电流 (A)，k_inst：上级瞬动整定倍数（MCCB 常见 10 In，MCB B/C/D = 3/5/10）',
        'I_k,local：下级出口处预期短路电流 (kA)，用于判断上级是否越级跳闸',
        'ratio_req：按上下级电器类型查表所需最小额定电流比',
      ],
      en: [
        'I_n1 / I_n2: upstream and downstream ratings (A), k_inst: upstream instantaneous multiple (MCCB ≈10 In, MCB B/C/D = 3/5/10)',
        'I_k,local: prospective fault current at the downstream outlet (kA), used to detect upstream override',
        'ratio_req: minimum rating ratio looked up from the device type pair',
      ],
    },
    standards: ['GB 50054-2011', 'IEC 60947-2', 'IEC 60269-1'],
    assumptions: {
      zh: '比值法只保证额定电流层面的选择性，属工程经验判据；精确配合应以厂家选择性配合表（含限流型电器与级联数据）为准。熔断器按 1.6 In 约定熔断电流判断，而非断路器的瞬动倍数。',
      en: 'The ratio method is a rule of thumb covering rating-level discrimination only. Exact coordination requires manufacturer selectivity tables (current-limiting and cascade data). Fuses are judged at the 1.6 In conventional fusing current, not a breaker instantaneous multiple.',
    },
  },
  'lightning-protection': {
    equations: [
      'r0 = √( h_eff · (2·h_r − h_eff) ),   h_eff = min(h, h_r)',
      'r_x = r0 − √( h_x · (2·h_r − h_x) )   (h_x < h_r)',
      'covered: d ≤ r_x,   margin = r_x − d',
      'h_req = h_r − √( h_r² − (d + √(h_x·(2h_r − h_x)))² )',
    ],
    variables: {
      zh: [
        'h：避雷针高度 (m)，h_x：被保护物高度 (m)，d：避雷针与被保护物的水平距离 (m)',
        'h_r：滚球半径 (m)，按防雷类别 I/II/III 取 30 / 45 / 60 m',
        'r0：地面保护半径，r_x：h_x 高度处的保护半径 (m)',
      ],
      en: [
        'h: mast height (m), h_x: protected object height (m), d: horizontal distance (m)',
        'h_r: rolling sphere radius (m) — class I/II/III = 30 / 45 / 60 m',
        'r0: ground protection radius, r_x: protection radius at h_x (m)',
      ],
    },
    standards: ['GB 50057-2010 §4.2/附录 D', 'IEC 62305-3'],
    assumptions: {
      zh: '只核算单支避雷针的直击雷保护范围；多针联合保护、避雷线、感应过电压（SPD 选型与通流容量）不在本计算内。针高超过滚球半径的部分不增加保护范围（按 h_r 截取）。',
      en: 'Covers the direct-strike protection zone of a single mast only. Multi-mast combined protection, catenary wires and inductive surge protection (SPD selection) are out of scope. Mast height above h_r does not extend the zone (clipped at h_r).',
    },
  },
  'dc-ac-ratio': {
    equations: [
      'p_peak = DC_kWp · k_peak · (1 − d_T/100)   (kW)',
      'k = AC_kW / p_peak',
      'L_clip(k) = √(1 − k²) − k · (π/2 − arcsin k),   k ≥ 1 → 0',
      'E_AC = E_DC · (1 − L_clip),   ratio_max(L) = 1 / (k_L · k_peak)',
    ],
    variables: {
      zh: [
        'DC_kWp / AC_kW：直流装机与逆变器额定容量 (kW)，k_peak：峰值出力系数（组件超配峰值/STC），d_T：高温降额 (%)',
        'k：峰值出力与 AC 容量之比，k ≥ 1 表示逆变器永不限功率',
        'L_clip：按正弦半波削顶面积计算的削峰损失比例，k_L 为给定允许损失反解得到的 k',
      ],
      en: [
        'DC_kWp / AC_kW: DC array and inverter rating (kW), k_peak: peak output factor, d_T: high-temperature derating (%)',
        'k: peak output to AC rating ratio; k ≥ 1 means no clipping',
        'L_clip: clipping loss from the clipped sine half-wave area; k_L is the k back-solved for an allowed loss',
      ],
    },
    standards: ['GB 50797-2012', 'IEC 61724-1', 'NB/T 10394'],
    assumptions: {
      zh: '按理想正弦半波出力分布计算削峰损失，未计入云遮挡、组件失配、逆变器效率曲线与电网限功率；高温降额以固定百分比近似，实际应按当地极端背板温度与组件温度系数计算。',
      en: 'Clipping loss assumes an ideal sine half-wave output profile; cloud transients, mismatch, the inverter efficiency curve and grid curtailment are ignored. Temperature derating is a fixed percentage — compute it from site cell temperature and the module temperature coefficient for design.',
    },
  },
  'pr-loss-breakdown': {
    equations: [
      'PR = [ Π(1 − l_i/100) ] · η_inv/100 · (1 − d_1/100)',
      'E_year = P_cap · h_peak · PR   (kWh)',
      'Y_specific = h_peak · PR   (kWh/kWp)',
    ],
    variables: {
      zh: [
        'l_i：各分项损失率 (%，温度、脏污、失配、直流线损、交流线损、变压器、可用率、遮挡)',
        'η_inv：逆变器效率 (%)，d_1：首年衰减 (%)，h_peak：峰值日照小时数 (h)',
        'PR：系统效率（performance ratio），按乘性串联计算，不做线性相加',
      ],
      en: [
        'l_i: individual loss rates (%, temperature, soiling, mismatch, DC/AC cabling, transformer, availability, shading)',
        'η_inv: inverter efficiency (%), d_1: first-year degradation (%), h_peak: peak sun hours (h)',
        'PR: performance ratio computed multiplicatively, not by summing losses',
      ],
    },
    standards: ['IEC 61724-1', 'GB 50797-2012'],
    assumptions: {
      zh: '各分项损失按相互独立的乘性因子串联，避免把损失线性相加造成的重复计算；分项取值应来自实测或厂家数据，遮挡与失配在严重时不可按百分比近似。',
      en: 'Loss terms are applied as independent multiplicative factors to avoid double counting. Values should come from measurement or datasheets; severe shading and mismatch are not well represented by a flat percentage.',
    },
  },
  'cashflow-irr': {
    equations: [
      'CAPEX = P · c_unit · 1000   (元)',
      'E_y = P · y_specific · (1 − d_1/100) · (1 − d_a/100)^(y−1)',
      'p_blend = r_self · p_self + (1 − r_self) · p_export,   net_y = E_y · p_blend − OM',
      'NPV = Σ net_y/(1+i)^y − CAPEX,   IRR: NPV(IRR) = 0',
      'LCOE = (CAPEX + Σ OM/(1+i)^y) / ( Σ E_y/(1+i)^y )',
    ],
    variables: {
      zh: [
        'P：装机容量 (kWp)，c_unit：单位造价 (元/W)，y_specific：首年等效满发小时 (kWh/kWp)',
        'd_1 / d_a：首年与逐年衰减率 (%)，r_self：自发自用比例 (%)，p_self / p_export：自用电价与上网电价 (元/kWh)',
        'i：折现率，OM：年运维费 (元/年)，NPV：净现值，IRR：内部收益率，LCOE：平准化度电成本',
      ],
      en: [
        'P: capacity (kWp), c_unit: unit cost (CNY/W), y_specific: first-year specific yield (kWh/kWp)',
        'd_1 / d_a: first-year and annual degradation (%), r_self: self-consumption share (%), p_self / p_export: tariffs (CNY/kWh)',
        'i: discount rate, OM: annual O&M (CNY/yr), NPV, IRR and LCOE as defined above',
      ],
    },
    standards: ['NB/T 10394', 'IEC 61724-1', 'GB/T 51368-2019'],
    assumptions: {
      zh: '逐年现金流模型：收入随衰减率递减，运维费按装机固定，不考虑贷款利息、税费、补贴退坡与组件更换大修；IRR 由二分法在现金流序列上求根，无解时返回空值。',
      en: 'Year-by-year cash flow: revenue degrades while O&M stays fixed per kWp. Debt service, taxes, subsidy step-downs and module replacement are excluded. IRR is solved by bisection on the flow series and returns null when no root exists.',
    },
  },
  'bess-economics': {
    equations: [
      'E_usable = C · DoD,   CAPEX = C · c_unit',
      'daily = E_usable · p_peak − (E_usable / η_rt) · p_valley',
      'annual = daily · n_cycles · days_per_year + P_cut · p_demand · months',
      'payback: 累计 Σ net_y ≥ CAPEX 的年份（net_y 含 2% 年衰减，与 IRR 同口径）',
      'LCOS = (CAPEX + Σ(OM + charge_cost)/(1+i)^y) / Σ(E_y/(1+i)^y)，charge_cost 为谷段充电购电成本现值',
    ],
    variables: {
      zh: [
        'C：额定容量 (kWh)，DoD：放电深度 (%)，η_rt：往返效率 (%)，n_cycles：日循环次数',
        'p_peak / p_valley：峰谷电价 (元/kWh)，P_cut / p_demand / m_demand：需量削减功率、需量电价与月数',
        'c_unit：单位容量造价 (元/kWh)，OM：年运维费，i：折现率，LCOS：平准化储能成本',
      ],
      en: [
        'C: rated capacity (kWh), DoD: depth of discharge (%), η_rt: round-trip efficiency (%), n_cycles: cycles per day',
        'p_peak / p_valley: peak and valley tariffs (CNY/kWh); P_cut / p_demand / m_demand: demand reduction, demand charge and months',
        'c_unit: unit capex (CNY/kWh), OM: annual O&M, i: discount rate, LCOS: levelised cost of storage',
      ],
    },
    standards: ['GB/T 36547-2018', 'NB/T 33015', 'IEC 62933-2-1'],
    assumptions: {
      zh: '按峰谷套利+需量削减的年收益模型，容量按每年 2% 衰减；不含电池更换、辅助用电、容量补偿与需求响应收益。循环次数超过 8000 次时提示寿命风险；每日循环所需满功率小时超过 24 h 时判为物理不可实现并警告收益高估。',
      en: 'Annual revenue model combining peak-valley arbitrage and demand-charge reduction, with 2%/yr capacity fade. Battery replacement, auxiliary consumption, capacity payments and demand-response revenue are excluded. A lifetime-risk warning appears above 8000 cycles; if full-power hours exceed 24 h/day the arbitrage is flagged as physically overstated.',
    },
  },
  'poa-irradiance': {
    equations: [
      'DHI = GHI − DNI,   A = √(DNI/GHI)（各向异性指数）',
      'Rb ≈ cos(φ − β·cosγ) / cosφ（年等效几何因子，γ 为方位偏差）',
      'E_sky = DHI · [(1−A)(1+cosβ)/2 + A·Rb]，E_horizon = DHI · A · (1−cosβ)/2 · 2·sin³(β/2)',
      'E_ground = GHI · albedo · (1−cosβ)/2,   POA = DNI·Rb + E_sky + E_horizon + E_ground',
    ],
    variables: {
      zh: [
        'GHI/DNI/DHI：水平年总/直射/散射辐射量 (kWh/m²·年)，POA：倾斜面年辐射量',
        'φ：纬度，β：倾角，γ：方位偏差（均取绝对值口径），albedo：地面反射率',
      ],
      en: [
        'GHI/DNI/DHI: annual horizontal global/direct/diffuse irradiation (kWh/m²·yr); POA: plane-of-array annual total',
        'φ: latitude, β: tilt, γ: azimuth deviation (magnitudes), albedo: ground reflectance',
      ],
    },
    standards: ['HDKR (Hay-Davies-Klucher-Reindl)', 'GB/T 51149', 'IEC 61724-1'],
    assumptions: {
      zh: '年总量口径的 HDKR 简化转置：Rb 用正午几何年等效近似，地平带亮斑按 HDKR 的 f·sin³(β/2) 项折算；适合方案阶段倾角/方位敏感性对比，精确结果须以逐时气象数据模拟为准。',
      en: 'Annual HDKR simplified transposition: Rb uses a noon-geometry annual equivalent and horizon brightening follows the HDKR f·sin³(β/2) term. Suitable for planning-stage tilt/azimuth sensitivity; use hourly weather data for production-grade results.',
    },
  },
  'inverter-sizing': {
    equations: [
      'ratio = P_DC / P_AC,   dcMargin = P_DC,max / P_DC',
      'V_string = N · Vmp,   I_MPPT = n_strings · (Isc or Imp) · (1 + bifacial%)',
      'units = ceil(P_DC / P_DC,max)',
    ],
    variables: {
      zh: [
        'P_DC / P_AC：直流装机与逆变器交流额定 (kW)，P_DC,max：最大直流输入功率',
        'N：每串组件数，Vmp/Isc/Imp：组件工作电压与电流，bifacial%：双面增益',
      ],
      en: [
        'P_DC / P_AC: DC capacity and inverter AC rating (kW); P_DC,max: max DC input power',
        'N: modules per string; Vmp/Isc/Imp: module operating voltage/currents; bifacial%: bifacial gain',
      ],
    },
    standards: ['GB/T 19964', 'IEC 62109', 'NB/T 32004'],
    assumptions: {
      zh: '组串电压按 STC Vmp 乘串数估算（未计温度系数，精确校核见「组串数量计算」）；双面增益只放大电流不放大电压；容配比超限的削峰损失须结合当地限发政策判断，不在本工具内建模。',
      en: 'String voltage uses STC Vmp × count (see String Sizing for temperature-corrected checks); bifacial gain inflates current only; clipping loss at high DC/AC must be judged against local curtailment policy and is not modelled here.',
    },
  },
  'grounding-touch-voltage': {
    equations: [
      'E_step,lim = (1000 + 6·Cs·ρs) · k_b / √ts,   E_touch,lim = (1000 + 1.5·Cs·ρs) · k_b / √ts',
      '（k_b = 0.116（50 kg）或 0.157（70 kg），IEEE 80 人体耐受电流系数；Cs 为表层折减系数）',
      'E_grad ≈ (ρ·If / (2π·re)) · (2h/D) · k_s,   E_touch ≈ 1.4 · E_grad,   GPR = If · Rg',
    ],
    variables: {
      zh: [
        'ρ / ρs：土壤电阻率与表层电阻率 (Ω·m)，If：入地故障电流 (A)，ts：故障时长 (s)',
        'D：网格间距，h：埋深，Rg：接地网电阻，GPR：地电位升，Cs/k_s：表层折减/修正系数',
      ],
      en: [
        'ρ / ρs: soil and surface resistivity (Ω·m); If: ground fault current (A); ts: fault duration (s)',
        'D: grid spacing; h: burial depth; Rg: grid resistance; GPR: ground potential rise; Cs/k_s: surface factors',
      ],
    },
    standards: ['IEEE Std 80', 'GB/T 50065', 'DL/T 621'],
    assumptions: {
      zh: '方案级简化：等效环形源估算地表电位梯度峰值，接触电压取跨步梯度的 1.4 倍；实际矩形网格导体附近梯度更高。正式设计须按规范逐格计算并以现场测试验证。',
      en: 'Planning-level simplification: an equivalent ring source estimates the surface gradient peak, touch voltage taken as 1.4× the step gradient. Real rectangular grids peak higher near conductors — final design follows the standard cell-by-cell method plus field tests.',
    },
  },
  'storage-dispatch': {
    equations: [
      'SOC(t+1) = SOC(t) + Pchg·ηchg − Pdis/ηdis（小时步进，谷充峰放规则）',
      '日净收益 = Σ峰段放电·ppeak − Σ谷段充电·pvalley，能量受容量/DoD/功率约束截断',
    ],
    variables: {
      zh: ['SOC：荷电状态，DoD：可用深度，ηchg/ηdis：充放效率，时窗：峰谷小时区间字符串'],
      en: ['SOC: state of charge; DoD: usable depth; ηchg/ηdis: charge/discharge efficiency; windows: peak/valley hour ranges'],
    },
    standards: ['GB/T 36547', 'IEC 62933'],
    assumptions: {
      zh: '规则型调度（谷充峰放）逐时仿真，未含现货预测与需量耦合；平段不动。',
      en: 'Rule-based (valley-charge/peak-discharge) hourly simulation without spot forecasting or demand coupling; flat periods idle.',
    },
  },
  'pcs-sizing': {
    equations: [
      'P要求 = E可用 / t放电，E可用 = C·DoD；台数 = ceil(P要求 / 单机额定)',
      '实际时长 = E可用 / (台数×单机额定)，过载裕度按短时过载倍数折算',
    ],
    variables: {
      zh: ['C 比率 = P要求/额定容量（1/h），并网限额为并网点合同容量'],
      en: ['C-rate = Prequired / rated capacity (1/h); grid limit = contracted connection capacity'],
    },
    standards: ['GB/T 19964（PCS 部分）', 'IEC 62109'],
    assumptions: {
      zh: '功率按可用能量/目标时长配置；并网超限须限功率或扩容，工具仅作校核提示。',
      en: 'Power sized from usable energy over target duration; grid over-limit needs curtailment or expansion — check only.',
    },
  },
  'demand-shaving': {
    equations: [
      'P削 = P峰 − P目标，E可用 = P削·t峰/(ηdis)，额定容量 = E可用/DoD',
      '棘轮下限 = P峰×棘轮比例，有效削减 = P峰 − max(P目标, 棘轮下限)，月省 = 有效削减×需量电价',
    ],
    variables: {
      zh: ['棘轮：计费需量不低于过去 11 个月最高需量的约定比例'],
      en: ['Ratchet: billed demand floored at a contracted share of the prior-11-month maximum'],
    },
    standards: ['GB/T 36547（需量管理）'],
    assumptions: {
      zh: '按恒定峰段时长口径；棘轮下限使目标过低时有效削减归零，界面显式判定。',
      en: 'Constant peak-duration basis; ratchet floor zeroes effective shaving when the target is too low — flagged in the UI.',
    },
  },
  'auxiliary-consumption': {
    equations: [
      'Paux = P待机 + PHVAC·占空比 + P空载，年自耗 = Paux×8760',
      '净往返效率 = ηchg·ηdis − 年自耗/年吞吐（折算为百分点）',
    ],
    variables: {
      zh: ['吞吐：年充+放总电量，自耗占比 = 年自耗/年吞吐'],
      en: ['Throughput: annual charge+discharge energy; aux share = annual aux / annual throughput'],
    },
    standards: ['IEC 62933'],
    assumptions: {
      zh: '空调占空比为年均近似，极端气候须按月修正；自耗按充电量分摊折算净效率。',
      en: 'HVAC duty is an annual average (correct monthly in extreme climates); aux energy allocated per charge throughput.',
    },
  },
  'backup-runtime': {
    equations: [
      '可用能量 = C·(1 − DoD下限 − 保留裕度)，时长 = 可用×ηdis / 负载',
      '反算：所需可用 = 目标时长×负载/ηdis，所需额定 = 所需可用/可用份额',
    ],
    variables: {
      zh: ['保留裕度：-discharge 结束时仍保留的 SOC 安全垫'],
      en: ['Reserve: SOC safety pad retained at end of discharge'],
    },
    standards: ['GB/T 36547'],
    assumptions: {
      zh: '恒定负载口径；实际负荷曲线须逐时积分，低温容量折减未内建。',
      en: 'Constant-load basis; integrate hourly profiles for real curves; cold capacity derating excluded.',
    },
  },
  'container-footprint': {
    equations: [
      '台数 = ceil(总容量/单柜容量)，设备区长 = 每排台数×柜长 + (台数−1)×柜距',
      '总占地 = 设备区长 × (柜宽+道路)（双排时宽度含两排柜+间距）',
    ],
    variables: {
      zh: ['柜距含防火/散热通道，道路宽为环形检修道单侧宽'],
      en: ['Gap covers fire/cooling access; road is the per-side perimeter access width'],
    },
    standards: ['GB 51048', '厂家布置手册'],
    assumptions: {
      zh: '单柜容量按典型液冷柜；不含升压舱/PCS 舱/消防占地，须另计。',
      en: 'Per-unit capacity is a typical liquid-cooled cabinet; transformer/PCS/fire land excluded and added separately.',
    },
  },
  'seismic-check': {
    equations: [
      'Geq = Σ(m_i·g)，FEk = β·αmax·κsite·Geq·(1 + 0.2ζ)（底部剪力法简化）',
      'M倾覆 = FEk · h，单锚剪力 = FEk / n锚，抗剪参考 = 0.6 × 单锚抗拔设计值',
    ],
    variables: {
      zh: ['αmax：水平地震影响系数最大值，κsite：场地类别系数，ζ：顶点附加系数，β：第一振型参与系数'],
      en: ['αmax: max horizontal seismic coefficient; κsite: site-class factor; ζ: top-mass factor; β: first-mode participation'],
    },
    standards: ['GB 50011', 'GB 50797（抗震章节）'],
    assumptions: {
      zh: '底部剪力法方案级简化：ζ=0.75、β=0.8 为支架类结构常用近似；αmax 由烈度查表后乘场地系数。精细设计须反应谱振型分解。',
      en: 'Equivalent-static simplification: ζ=0.75, β=0.8 are common racking approx.; αmax from intensity table × site factor. Final design needs modal response-spectrum analysis.',
    },
  },
  'single-diode': {
    equations: [
      'I = Iph − I0·[exp((V+I·Rs)/(n·Ns·Vt)) − 1] − (V+I·Rs)/Rsh',
      'Iph = Isc·(G/1000)·[1+α(T−25)]，Voc/Isc 工况点由铭牌温度系数与对数辐照项给出',
      '热斑：被遮子串旁路导通，Vloss = n_hit·(Vsub + Vdiode)，Ploss = Vloss·Imp',
    ],
    variables: {
      zh: ['Iph：光生电流，I0：反向饱和电流，Rs/Rsh：串/并联电阻，n：理想因子，Ns：串联片数，Vt：热电压'],
      en: ['Iph: photocurrent; I0: saturation current; Rs/Rsh: series/shunt resistance; n: ideality; Ns: series cells; Vt: thermal voltage'],
    },
    standards: ['IEC 61853', 'single-diode model (De Soto et al.)'],
    assumptions: {
      zh: '五参数由铭牌四点 + n 标定（Rs 由 MPP 方程二分、Rsh 取归一经验值），精度为方案级；热斑按旁路钳位简化，温升需热阻模型另行评估。',
      en: 'Five parameters calibrated from four nameplate points plus n (Rs bisected at MPP, Rsh normalized empirical); planning-grade accuracy. Hotspot assumes bypass clamping; rise needs a thermal-resistance model.',
    },
  },
  'screw-pile': {
    equations: [
      '扭矩法：Qu,torque = Kt · Tinstall（抗拔）',
      '叶片承压（粘土）：Qc = ΣAhelix · Nc · cu + 侧摩阻，Nc≈9；抗拔取 0.8 倍',
      '叶片承压（砂土）：Qc = ΣAhelix · (γ·H·(Nq−1)) + 侧摩阻，Nq = e^(πtanφ)·tan²(π/4+φ/2)；抗拔取 0.75 倍',
      '控制值取小：抗拔 min(扭矩法, 叶片法)，安全系数 ≥1.5 为合格（方案级）',
    ],
    variables: {
      zh: [
        'Kt：扭矩系数 (m⁻¹，粘土 10～12、砂土 7～9)，Tinstall：安装扭矩 (N·m)',
        'Ahelix：叶片净投影面积，cu：不排水抗剪强度，φ：有效内摩擦角，H：埋深',
      ],
      en: [
        'Kt: torque factor (m⁻¹, ≈10–12 clay, 7–9 sand); Tinstall: installation torque (N·m)',
        'Ahelix: net helix projected area; cu: undrained shear strength; φ: effective friction angle; H: embedment',
      ],
    },
    standards: ['ASCE helical pile manual', 'JGJ 94（类比）'],
    assumptions: {
      zh: '双轨取小：扭矩法须现场拉拔试验标定 Kt；叶片法为端承类比简化，未计群桩与蠕变。',
      en: 'Dual-track minimum: Kt must be calibrated by field pull-out tests; helix method is an end-bearing analogy without group/creep effects.',
    },
  },
  'battery-degradation': {
    equations: [
      'N(DoD) = Nref · (DoDref/DoD)^k（k：LFP≈1.7，铅酸≈1.3）',
      '寿命年限 = N(DoD) / (日循环 × 年天数)，年循环衰减 = (100−SOH_EOL)·年循环/N(DoD)',
      '年总衰减 = 循环衰减 + 日历衰减；累计吞吐 = 年循环 × 评估年限',
    ],
    variables: {
      zh: ['Nref：标称循环数，DoDref/DoD：参考/运行放电深度，SOH_EOL：寿命终止健康度'],
      en: ['Nref: rated cycles; DoDref/DoD: reference/operating depth of discharge; SOH_EOL: end-of-life state of health'],
    },
    standards: ['IEC 62620', 'GB/T 36276'],
    assumptions: {
      zh: '幂律为经验式，温度/倍率加速因子未内建；线性插值到 EOL 为保守近似，深循环与浅循环的损伤非线性由 k 捕获。',
      en: 'Power law is empirical (temperature/rate acceleration excluded); linear fade to EOL is conservative, depth non-linearity captured by k.',
    },
  },
  'dc-protection': {
    equations: [
      'Voc(Tmin) = Voc,STC·[1 + βVoc·(Tmin−25)/100]，Voc,collector = Nmod·Voc(Tmin)',
      '熔断器窗口：1.25·Isc,eff·(N−1) < In,fuse < min(组件最大串联熔断额定, 电缆 Iz)',
      'SPD：Ucpv ≥ 1.2·Voc,collector（IEC 61643-31）；隔离开关 DC-PV1+ 且 Une ≥ Voc,collector',
    ],
    variables: {
      zh: [
        'Isc,eff：含双面增益的短路电流，N：并联组串数，In,fuse：拟选熔断器额定，Iz：电缆载流量',
        'Ucpv：SPD 持续工作电压，Voc,collector：整串低温开路电压',
      ],
      en: [
        'Isc,eff: short-circuit current incl. bifacial gain; N: parallel strings; In,fuse: candidate fuse rating; Iz: cable ampacity',
        'Ucpv: SPD continuous operating voltage; Voc,collector: whole-string cold open-circuit voltage',
      ],
    },
    standards: ['IEC 62548', 'IEC 61643-31', 'GB/T 16895 / IEC 60947-3 (DC-PV)'],
    assumptions: {
      zh: '反向倒灌按 (N−1) 路健康组串折算，双面增益只放大 Isc；熔断器动作特性与 SPD 通流容量按厂家规格与当地雷等级另行选型。',
      en: 'Reverse backfeed credited to the (N−1) healthy strings; bifacial gain inflates Isc only. Fuse characteristics and SPD discharge rating follow datasheets and the local lightning level.',
    },
  },
  'inverter-curve-reactive': {
    equations: [
      '负载率 x = Pdc / Srated, η(x) 二次曲线（5% 点 η5、50% 点 η50/峰值 ηpk 标定，峰值点 xopt≈0.5）',
      'Qmax = √(Srated² − P²)，Qreq = P·tan(acos(PFtarget))，可达 PF 下限 = P/Srated',
    ],
    variables: {
      zh: ['Srated：交流额定视在功率 (kVA)，P：有功输出 (kW)，Q：无功 (kvar)，x：负载率'],
      en: ['Srated: AC rated apparent power (kVA); P: active output (kW); Q: reactive power (kvar); x: loading ratio'],
    },
    standards: ['GB/T 19964', 'IEC 62109'],
    assumptions: {
      zh: '无功能力按视在容量圆，未计电流/直流电压耦合限幅；效率曲线为三点标定的负载率二次近似，精确值以厂家效率曲线图为准。',
      en: 'Reactive capability follows the apparent-power circle without current/DC-voltage coupling limits; efficiency is a three-point loading-ratio quadratic — use the manufacturer curve for final design.',
    },
  },
  'single-axis-tracker': {
    equations: [
      'θideal = atan2(sinAz·cosAlt, sinAlt) + 转轴倾角修正（水平南北轴简化式）',
      '回溯：θbt = acos(min(1, pitch/(chord·sinAlt)))；实际角 = clamp(θideal, ±θbt, ±55° 机械限位)',
      '瞬时增益 = cosθ跟踪 / cosθ固定30° − 1（直射几何口径）',
    ],
    variables: {
      zh: ['Alt/Az：太阳高度角/方位角，chord：组件弦长，pitch：排距，θbt：回溯约束角'],
      en: ['Alt/Az: solar altitude/azimuth; chord: row width; pitch: tracker pitch; θbt: backtracking limit angle'],
    },
    standards: ['GB 50797（跟踪章节）'],
    assumptions: {
      zh: '水平单轴简化几何；回溯只在低太阳角清晨/傍晚起作用；增益为瞬时直射几何值，年增益须经逐时模拟按散射占比折减；停机角与阈值以厂家手册为准。',
      en: 'Horizontal single-axis simplified geometry; backtracking acts only at low morning/evening sun; gain is instantaneous beam geometry — annual gain must be derated by diffuse share via hourly simulation; stow angle/threshold per manufacturer manual.',
    },
  },
  'hourly-simulation': {
    equations: [
      '逐时：太阳位置 → Erbs 分解（Kt→Kd）→ HDKR 转置（+背面各向同性视因子）→ IAM',
      'Tcell = Tamb(t) + POA/(25 + 6.84·WS)（Faiman），Tamb(t) = T̄amb + A·sin(2π(d−105)/365)·sign(φ)',
      'Pdc = Pdc,stc·(POAeff/1000)·[1+γ(Tcell−25)]·(1−Lsoil)(1−Lavail)，Pdc ≤ 1.15·Pac（逆变器过载上限近似）',
      'ηinv(x) 负载率二次曲线（x=Pdc/Pac，峰值点 xopt=0.5，5% 负载点 ηmin 插值）；Pac = min(Pdc·η, 出口限额)',
      '自发自用率 = Σmin(Pac(t), Pload(t)) / ΣPac(t)，负荷形状因子按年用电量归一',
    ],
    variables: {
      zh: [
        'GHI/DNI：年总量标定值，Kt：晴空指数，Kd：散射比（Erbs），POAeff：含 IAM 与背面增益的有效辐照',
        'Pac：逆变器交流额定，出口限额：并网点最大送出功率，Lsoil/Lavail：污损与可用率损耗',
      ],
      en: [
        'GHI/DNI: annual calibration totals; Kt: clearness index; Kd: diffuse fraction (Erbs); POAeff: effective irradiance incl. IAM and rear gain',
        'Pac: inverter AC rating; export limit: max grid injection; Lsoil/Lavail: soiling and availability losses',
      ],
    },
    standards: ['IEC 61724-1', 'HDKR', 'Faiman (2008)'],
    assumptions: {
      zh: '代表日合成年：12 代表日逐时形状归一到输入年 GHI，确定性 P50 口径（不建模年际变异与云瞬变）；气温正弦季节合成、风速恒定；逆变器效率曲线为负载率二次近似。',
      en: 'Representative-day synthesis year: hourly shapes normalized to the input annual GHI, deterministic P50 (no interannual variability or cloud transients); sinusoidal seasonal temperature, constant wind; inverter efficiency as a loading-ratio quadratic.',
    },
  },
  'module-operating': {
    equations: [
      'Faiman: Tcell = Tamb + POA/(U0 + U1·WS)',
      'NOCT: Tcell = Tamb + POA·(NOCT − 20)/800',
      'Sandia（开架近似）: Tcell = Tamb + POA·[0.022 + 0.03·ΔT·exp(−0.12·WS)]',
      'P = Pmp·(POA/1000)·[1 + γ·(Tcell − 25)]·IAM·η_low,   IAM = 1 − b0·(1/cosθ − 1)（ASHRAE）',
    ],
    variables: {
      zh: [
        'Tamb：环境温度 (°C)，POA：倾斜面瞬时辐照 (W/m²)，WS：风速 (m/s)',
        'U0/U1：Faiman 系数（开架约 25 / 6.84），NOCT：标称工作温度，ΔT：Sandia 温差系数',
        'γ：功率温度系数 (%/°C，负值)，b0：ASHRAE IAM 系数，θ：入射角，η_low：低辐照综合效率因子',
      ],
      en: [
        'Tamb: ambient temperature (°C); POA: instantaneous plane-of-array irradiance (W/m²); WS: wind speed (m/s)',
        'U0/U1: Faiman coefficients (open-rack ≈25 / 6.84); NOCT: nominal operating cell temperature; ΔT: Sandia coefficient',
        'γ: power temperature coefficient (%/°C, negative); b0: ASHRAE IAM coefficient; θ: incidence angle; η_low: low-light factor',
      ],
    },
    standards: ['Faiman (2008)', 'IEC 60904 / NOCT', 'Sandia PV performance model'],
    assumptions: {
      zh: '三模型均为稳态经验式：Faiman 含风速修正最适合开架地面电站；NOCT 为无风标定线性式；Sandia 此处用开架玻璃/聚合物背板的简化指数式。IAM 用 ASHRAE 一参数式，玻璃盖板无镀膜取 b0=0.05。',
      en: 'All three are steady-state empirical models: Faiman (wind-corrected) suits open-rack ground plants; NOCT is the still-air linear form; Sandia here uses the simplified open-rack exponential. IAM uses the one-parameter ASHRAE form (b0=0.05 for uncoated glass).',
    },
  },
  'foundation-volume': {
    equations: [
      '阶梯基础：V = L_b·W_b·H_b + L_s·W_s·H_s',
      '桩灌芯：V = π·(d/2)²·L,   配重块：V = L·W·H',
      'V_total = V · n · (1 + waste%),   m = V · ρ_concrete',
    ],
    variables: {
      zh: [
        'L_b/W_b/H_b：底板长宽高，L_s/W_s/H_s：台阶长宽高 (m)，d/L：桩灌芯直径与深度 (m)',
        'n：基础数量，waste%：施工损耗率，ρ_concrete：混凝土密度（默认 2400 kg/m³）',
      ],
      en: [
        'L_b/W_b/H_b: base slab L/W/H; L_s/W_s/H_s: step block L/W/H (m); d/L: pile grout diameter/depth (m)',
        'n: footing count; waste%: construction allowance; ρ_concrete: density (default 2400 kg/m³)',
      ],
    },
    standards: ['GB 50007', 'GB 50204', 'JGJ 94'],
    assumptions: {
      zh: '矩形/圆柱几何体积叠加，未扣杯口、垫层与钢筋体积；损耗率覆盖泵送与超灌。施工图阶段须按结构详图逐基核算。',
      en: 'Pure rectangular/cylindrical geometry without socket, blinding or rebar deductions; waste covers pumping and over-pour. Construction-stage quantities must be taken off structural drawings per footing.',
    },
  },
};

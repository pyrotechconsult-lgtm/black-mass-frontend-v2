// Live plant flowsheet.  Values follow the shared time cursor.
import { S, at } from './state.js';
import { fmt, sig, chem } from './util.js';

const box = (id, x, y, w, hh, title, lines = [], cls = '') => `<g class="unit ${cls}" data-u="${id}" tabindex="0" role="button" aria-label="${title}: show details"><rect class="box" x="${x}" y="${y}" width="${w}" height="${hh}" rx="4" style="fill:var(--panel);stroke:var(--steel)" stroke-width="1.500"/><text class="t1" x="${x + 9}" y="${y + 20}" font-size="16">${title}</text>${lines.map((l, i) => `<text x="${x + 9}" y="${y + 40 + i * 18}" font-size="15">${l}</text>`).join('')}</g>`;
const pipe = (d, c, w = 4, dash = '') => `<path d="${d}" fill="none" style="stroke:var(${c})" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ''} marker-end="url(#a${c.replace(/-/g, '')})"/>`;
const val = (x, y, t, a = 'start') => `<text class="t1" x="${x}" y="${y}" text-anchor="${a}" font-size="15">${t}</text>`;

export function flowsheet() {
  const r = at(); const d = S.data; const c = d.resolved; const g = d.summary.gas_train; const k = d.summary.kpi; const e = d.summary.economics; const hrs = c.duration_h; const st = d.summary.streams; const ph = (v) => fmt(v / hrs, 1); const w = d.summary.products;
  const cols = ['--ink2', '--slag', '--s1', '--s3', '--s5', '--s2', '--gas', '--s7', '--steel', '--s8', '--alloy'];
  const up = 'opacity=".72"';
  const lvM = Math.min(r.z_metal / c.height_m, 0.5) * 190; const lvS = Math.min(r.z_slag / c.height_m, 0.5) * 190; const bot = 560;
  return `<svg viewBox="0 0 1500 900" role="img" aria-label="Plant flowsheet from pretreated batteries to alloy, lithium product and cleaned gas">
<defs>${cols.map((q) => `<marker id="a${q.replace(/-/g, '')}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3.200" markerHeight="3.200" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(${q})"/></marker>`).join('')}</defs>
<g ${up}><rect x="14" y="14" width="1472" height="96" rx="6" style="fill:var(--panel2)"/><text x="28" y="34" font-size="15">Upstream pretreatment, outside the model boundary</text>
${[['End-of-life batteries', 'NMC, NCA, LCO'], ['Discharge and dismantling', 'casing, cables, plastics out'], ['Pyrolysis', 'electrolyte and binder vapour out'], ['Shredding and sieving', 'coarse Fe, Cu, Al out'], ['Black mass release', 'assay, moisture, certificate']].map((t, i) => `<rect x="${28 + i * 290}" y="44" width="232" height="54" rx="4" style="fill:var(--panel);stroke:var(--line)"/><text class="t1" x="${38 + i * 290}" y="66" font-size="16">${t[0]}</text><text x="${38 + i * 290}" y="85" font-size="15">${t[1]}</text>${i < 4 ? pipe(`M${260 + i * 290},71H${310 + i * 290}`, '--ink2', 3) : ''}`).join('')}</g>
${pipe('M1300,98V126H110V146', '--ink2')}
${box('bm', 28, 150, 178, 100, 'Black mass silo', [`${fmt(r.feed_kg_h, 0)} kg/h dry`, `${fmt(c.moisture_pct, 1)} % moisture`, c.pelletised ? 'pelletised' : 'powder'])}
${box('flux', 28, 256, 178, 82, 'Flux bin', [`${fmt(r.flux_kg_h, 0)} kg/h`, `CaO ${fmt(c.flux_cao_pct, 0)}, SiO₂ ${fmt(c.flux_sio2_pct, 0)} %`])}
${box('carbon', 28, 346, 178, 82, 'Reductant and collector', [`C ${fmt(r.carbon_kg_h, 1)} kg/h`, `CuO ${fmt(c.cuo_kg_h, 0)} kg/h`])}
${pipe('M198,194H244V292H262', '--ink2')}${pipe('M198,292H262', '--ink2')}${pipe('M198,382H244V300H262', '--ink2')}
${box('feeder', 266, 256, 146, 82, 'Weigh feeders', [`lag ${fmt(c.feed_delay_s, 0)} s`, `total ${fmt(r.feed_kg_h + r.flux_kg_h + r.carbon_kg_h, 0)} kg/h`])}
${pipe('M404,292H462V356H500', '--ink2')}
${box('power', 266, 146, 178, 100, c.furnace_type === 'dc_arc' ? 'Transformer, rectifier' : 'Furnace transformer', [`${fmt(r.power_kw, 0)} kW active`, `${fmt(r.arc_v, 0)} V, ${fmt(r.arc_ka, 1)} kA`, `loss ${fmt(r.q_el_loss, 0)} kW`])}
${pipe('M436,190H608V260', '--s1', 5)}
${box('o2', 266, 350, 146, 82, 'Oxygen and nitrogen', [`O₂ ${fmt(r.o2_nm3_h, 0)} Nm³/h`, `N₂ ${fmt(c.n2_nm3_h, 0)} Nm³/h`])}
${pipe('M404,400H446V420H500', '--s1')}
<g class="unit" data-u="furnace" tabindex="0" role="button" aria-label="Smelting furnace: show details">
<path class="box" d="M500,330Q608,268 716,330V575Q716,600 690,600H526Q500,600 500,575Z" style="fill:var(--brick);stroke:var(--ink2)" stroke-width="3"/><path d="M522,340Q608,290 694,340V${bot}Q694,578 676,578H540Q522,578 522,${bot}Z" style="fill:#33424c"/>
<rect x="522" y="${bot + 8 - lvM}" width="172" height="${lvM + 10}" rx="5" style="fill:var(--alloy)"/><rect x="522" y="${bot + 8 - lvM - lvS}" width="172" height="${lvS}" style="fill:var(--slag)"/><rect x="598" y="250" width="20" height="${Math.max(bot - 274 - lvM - lvS, 60)}" rx="2" style="fill:#1a242b"/><path d="M602,${bot - 22 - lvM - lvS}L596,${bot + 8 - lvM - lvS}H620L614,${bot - 22 - lvM - lvS}Z" fill="#fff3c4"/>
<text x="608" y="${bot + 4 - lvM - lvS / 2}" text-anchor="middle" font-size="15" style="fill:#2a1500;font-weight:600">${lvS > 12 ? `slag ${fmt(r.T_slag, 0)} °C` : ''}</text><text x="608" y="${bot + 14 - lvM / 2}" text-anchor="middle" font-size="15" style="fill:#14202a;font-weight:600">${lvM > 10 ? `alloy ${fmt(r.T_metal, 0)} °C` : ''}</text>
<text class="t1" x="608" y="624" text-anchor="middle" font-size="17">Smelting furnace</text><text x="608" y="642" text-anchor="middle" font-size="15">${fmt(c.diameter_m, 2)} m bath, ${fmt(r.sec, 0)} kWh/t dry</text></g>
${pipe('M690,322V280H760', '--steel', 7)}${val(700, 236, `${fmt(r.gas_nm3_h, 0)} Nm³/h`, 'end')}${val(700, 254, `${fmt(r.T_gas, 0)} °C`, 'end')}
${box('pcc', 766, 240, 160, 100, 'Post-combustion', [`CO ${fmt(r.CO, 1)} % dry`, `heat ${fmt(g.chem_kwh / hrs, 0)} kW`, `air ${ph(g.air_kg)} kg/h`])}
${pipe('M926,284H964', '--steel', 6)}
${box('quench', 968, 240, 136, 100, 'Quench tower', ['to about 180 °C', `water ${ph(g.clean_gas.H2O || 0)} kg/h`, 'vapour out'])}
${pipe('M1098,284H1136', '--steel', 6)}
${box('bag', 1140, 240, 156, 100, 'Baghouse with lime', [`dust ${fmt(k.dust_kg / hrs, 1)} kg/h`, `lime ${ph(g.lime_kg)} kg/h`, `HF out ${sig((g.clean_gas.HF || 0) / hrs * 1000, 2)} g/h`])}
${pipe('M1290,284H1330', '--steel', 6)}
${box('stack', 1334, 240, 156, 100, 'Fan and stack', [`${ph(g.clean_dry_nm3)} Nm³/h dry`, `CO₂ ${ph(g.direct_co2_kg)} kg/h`, `solids ${sig(Object.values(g.emitted).reduce((a, b) => a + b, 0) / hrs, 2)} kg/h`])}
${pipe('M1215,340V392', '--s5')}
${box('dust', 1140, 396, 156, 82, 'Li-bearing dust', [`Li ${ph(g.li_collected)} kg/h`, `route ${['dust', 'both'].includes(c.route) ? 'in service' : 'off'}`])}
${pipe('M716,560H770', '--alloy', 7)}
${box('ladle', 776, 516, 156, 100, 'Alloy ladle', [`tapped ${fmt(r.alloy_tapped, 0)} kg`, `Ni ${fmt(r.m_Ni, 1)} Co ${fmt(r.m_Co, 1)}`, `Cu ${fmt(r.m_Cu, 1)} Fe ${fmt(r.m_Fe, 1)} %`])}
${pipe('M926,560H964', '--alloy', 6)}
${box('gran', 968, 516, 136, 82, 'Granulation', ['water-atomised', 'shot to refinery'])}
${pipe('M1098,552H1136', '--s3', 5)}
${box('refine', 1140, 508, 156, 100, 'Alloy refining', ['leach, SX, crystallise', `value ₹${fmt((e.revenue) / 1e5 / hrs, 2)} lakh/h`])}
${pipe('M1290,552H1330', '--s3', 5)}
${box('metals', 1334, 508, 156, 100, 'Ni, Co, Cu products', [`Ni ${ph(d.summary.quantities.alloy_el.Ni)} kg/h`, `Co ${ph(d.summary.quantities.alloy_el.Co)} kg/h`, `Cu ${ph(d.summary.quantities.alloy_el.Cu)} kg/h`])}
${pipe('M500,520H464V712H470', '--slag', 7)}
${box('pot', 476, 672, 160, 100, 'Slag pot, cooling', [`tapped ${fmt(r.slag_tapped, 0)} kg`, `Li₂O ${fmt(r.s_Li2O, 1)} MnO ${fmt(r.s_MnO, 1)} %`, `R index ${fmt(r.R_index, 2)}`])}
${pipe('M636,716H674', '--slag', 6)}
${box('mill', 678, 672, 142, 82, 'Crush, mill, magnet', ['minus 100 µm', 'metal prills returned'])}
${pipe('M818,712H856', '--slag', 5)}
${box('leach', 860, 672, 172, 100, 'Slag leaching', ['dry digestion, H₂SO₄', `yield ${fmt(90, 0)} % (assumed)`, `route ${['slag', 'both'].includes(c.route) ? 'in service' : 'off'}`])}
${pipe('M1028,716H1066', '--s5', 5)}
${box('purify', 1070, 672, 156, 100, 'Purification', ['Al, Mn, Si removal', `yield ${fmt(85, 0)} % (assumed)`])}
${pipe('M1220,716H1330', '--s5', 5)}${pipe('M1296,437H1315V700H1330', '--s5', 3, '7 5')}
${box('li', 1334, 672, 156, 100, 'Lithium product', [`Li ${ph(e.li_saleable_kg)} kg/h`, `as Li₂CO₃ ${ph(e.lce_equivalent_kg)} kg/h`, 'equivalent only'])}
${pipe('M940,772V812', '--ink2', 3)}${box('residue', 860, 816, 172, 64, 'Leach residue', ['to site-approved outlet'])}
${box('water', 266, 446, 178, 82, 'Cooling circuit', [`${fmt(r.q_side + r.q_hearth + r.q_roof + r.q_open, 0)} kW removed`, `shell ${fmt(r.T_shell, 0)} °C`])}
${pipe('M436,484H500', '--s1', 3, '6 4')}
<g class="unit" data-u="control" tabindex="0" role="button" aria-label="Supervisory twin: show details"><rect class="box" x="28" y="816" width="608" height="62" rx="4" style="fill:var(--panel);stroke:var(--accent)" stroke-width="2" stroke-dasharray="7 4"/><text class="t1" x="40" y="838" font-size="14">Supervisory twin, read only: estimate, reconcile, forecast, optimise</text><text x="40" y="859" font-size="15">Advice ${d.advice.status.toLowerCase()}. Plant regulators, interlocks and safety functions stay independent.</text></g>
<text x="1484" y="892" text-anchor="end" font-size="15">Shown at ${fmt(r.t_h, 2)} h. Downstream figures are campaign averages. Synthetic, uncalibrated.</text></svg>`;
}

const wt = (o, n = 9) => Object.entries(o || {}).slice(0, n).map(([a, b]) => [chem(a), `${sig(b, 3)} %`]);
export function unitDetail(u) {
  const r = at(); const d = S.data; const c = d.resolved; const s = d.summary; const g = s.gas_train; const hrs = c.duration_h; const kg = (v) => `${fmt(v, 1)} kg`; const D = {
    bm: ['Black mass feed', [['Profile', S.caps?.profiles[c.profile]?.label || c.profile], ['Dry rate', `${fmt(r.feed_kg_h, 0)} kg/h`], ['Campaign total', kg(s.streams.feed.kg)], ...Object.entries(c.assay).map(([a, b]) => [a, `${sig(b, 3)} %`])]],
    flux: ['Flux', [['Rate', `${fmt(r.flux_kg_h, 0)} kg/h`], ['Total', kg(s.streams.flux.kg)], ...wt(s.streams.flux.wt)]],
    carbon: ['Reductant and collector', [['Added carbon', kg(s.streams.carbon.kg)], ['Electrode carbon', kg(s.streams.electrode.kg)], ['Copper oxide', `${fmt(c.cuo_kg_h, 0)} kg/h`]]],
    feeder: ['Weigh feeders', [['Transport lag', `${fmt(c.feed_delay_s, 0)} s`], ['Mechanical dust', `${fmt(r.dust_kg_h, 2)} kg/h`]]],
    power: ['Power supply', [['Active power', `${fmt(r.power_kw, 0)} kW`], ['Voltage, indicative', `${fmt(r.arc_v, 0)} V`], ['Current, indicative', `${fmt(r.arc_ka, 2)} kA`], ['Energy so far', `${fmt(r.kwh_cum, 0)} kWh`], ['Specific energy', `${fmt(r.sec, 0)} kWh/t`]]],
    o2: ['Oxygen and nitrogen', [['Lance O₂ now', `${fmt(r.o2_nm3_h, 1)} Nm³/h`], ['Set-point', `${fmt(c.o2_nm3_h, 1)} Nm³/h${c.o2_auto ? ' (carbon balance)' : ''}`], ['Char on bath', `${fmt(r.m_char, 1)} kg`], ['Air ingress', `${fmt(c.air_ingress_nm3_h, 0)} Nm³/h`]]],
    furnace: ['Smelting furnace', [['Slag temperature', `${fmt(r.T_slag, 1)} °C`], ['Alloy temperature', `${fmt(r.T_metal, 1)} °C`], ['Slag superheat', `${fmt(r.superheat, 0)} K`], ['Alloy superheat', `${fmt(r.superheat_alloy, 0)} K`], ['Slag depth', `${fmt(r.z_slag * 1000, 0)} mm`], ['Alloy depth', `${fmt(r.z_metal * 1000, 0)} mm`], ['Unmelted charge', `${fmt(r.m_bed, 0)} kg`], ['log pO₂ (Co/CoO)', fmt(r.log_pO2, 2)], ['Lining left', `${fmt(r.lining_mm, 1)} mm`]]],
    pcc: ['Raw gas and post-combustion', [['CO', `${fmt(r.CO, 1)} % dry`], ['CO₂', `${fmt(r.CO2, 1)} % dry`], ['H₂', `${fmt(r.H2, 2)} % dry`], ['N₂', `${fmt(r.N2, 1)} % dry`], ['H₂O', `${fmt(r.H2O_wet, 2)} % wet`], ['Chemical heat', `${fmt(g.chem_kwh, 0)} kWh`]]],
    quench: ['Quench', [['Water vapour out', kg(g.clean_gas.H2O || 0)], ['Lithium vapour in', `${fmt(r.Li_vap_kg_h, 3)} kg/h`]]],
    bag: ['Baghouse', [['Collected', kg(s.kpi.dust_kg)], ['Duct deposits', kg(Object.values(g.duct).reduce((a, b) => a + b, 0))], ['HF in raw gas', kg(g.hf_raw_kg)], ['CaF₂ formed', kg(g.caf2_kg)], ['Unused lime', kg(g.unused_lime_kg)]]],
    stack: ['Cleaned gas', Object.entries(g.clean_gas).map(([a, b]) => [chem(a), kg(b)])], dust: ['Dust composition', wt(s.products.dust.wt, 12)],
    ladle: ['Tapped alloy, campaign mean', [['Mass', kg(s.products.alloy.kg)], ...wt(s.products.alloy.wt)]], gran: ['Granulation', [['Alloy tapped', kg(s.products.alloy.kg)], ['Alloy phases', s.limitations.some((x) => x.includes('immiscible')) ? 'two liquids plausible' : 'single liquid']]],
    refine: ['Alloy refining', [['Yields and payables', 'scenario inputs'], ['Payable value', `₹ ${fmt(s.economics.revenue, 0)}`]]], metals: ['Contained metal', ['Ni', 'Co', 'Cu'].map((x) => [x, kg(s.quantities.alloy_el[x])])],
    pot: ['Tapped slag, campaign mean', [['Mass', kg(s.products.slag.kg)], ...wt(s.products.slag.wt, 12)]], mill: ['Slag milling', [['Metal prills in slag', `${fmt(r.s_drop, 2)} %`]]], leach: ['Slag leaching', [['Lithium in slag', kg(s.quantities.li_slag)], ['Published leaching', 'near 100 % after 30 min, H₂SO₄']]],
    purify: ['Purification', [['Published Si dissolution', '50 % direct, 5 % by dry digestion']]], li: ['Lithium product', [['Saleable lithium', kg(s.economics.li_saleable_kg)], ['Li₂CO₃ equivalent', kg(s.economics.lce_equivalent_kg)], ['Share of input Li', `${fmt(s.kpi.li_saleable_pct, 1)} %`]]],
    residue: ['Leach residue', [['Basis', 'not modelled']]], water: ['Cooling', [['Sidewall', `${fmt(r.q_side, 0)} kW`], ['Hearth', `${fmt(r.q_hearth, 0)} kW`], ['Roof and upper wall', `${fmt(r.q_roof, 0)} kW`], ['Openings and ports', `${fmt(r.q_open, 0)} kW`]]], control: ['Supervisory twin', [['Status', d.advice.status], ['Plant writes', 'none']]],
  }; const q = D[u] || ['Unit', []];
  return `<header><h2>${q[0]}</h2></header><dl class="kv wide">${q[1].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
}

const fs = require('node:fs');
const path = require('node:path');
const { read, instrument, eigenSymmetric } = require('./v5-optics.cjs');

const dir = path.join(__dirname,'../../results/v5-coupling-optimization');
const load = name => JSON.parse(fs.readFileSync(path.join(dir, name + '.json'), 'utf8'));
const [original, revision] = process.argv.slice(2);
const cases = [original, revision].map(name => {
  const summary = load(name + '-summary');
  const model = load(name.replace(/^rcwa-/, '').replace(/-m\d+$/, '') + '-proposal');
  const analysis = load(name + '-analysis');
  const { matrix, inverse, analyzers, condition2, unpolarizedSelectedPower } = analysis.instrument;
  const covariance = inverse.slice(1).map(row => inverse.slice(1).map(col =>
    row.reduce((sum, value, k) => sum + value * col[k] * matrix[k][0], 0)));
  const worstNoiseVariance = eigenSymmetric(covariance).at(-1);
  return { name, summary, model, analysis, condition2, unpolarizedSelectedPower,
    worstNoiseVariance, minDiattenuation: Math.min(...analyzers.map(a => a.diattenuation)) };
});
const [base, change] = cases;
for (const key of ['halfOrder', 'basisShape', 'factorization', 'periodNm', 'layerSolver']) {
  if (base.summary[key] !== change.summary[key]) throw Error(`Unmatched ${key}`);
}
if (base.summary.normalFrame.spacingNm !== change.summary.normalFrame.spacingNm) throw Error('Unmatched auxiliary grid');
const geo = load('c5-bias-xp05-yp10-geometry-checks');
const pct = n => (100 * n).toFixed(2) + '%';
const mean = (a, b) => (a + b) / 2;
const average = (r, key) => mean(r.analysis.budgets[0][key], r.analysis.budgets[1][key]);
const row = (label, fmt) => `| ${label} | ${fmt(base)} | ${fmt(change)} |`;
const gates = fs.readdirSync(dir).filter(name => /^convergence-c(5|25)-/.test(name));
const comparisons = gates.map(file => load(file.slice(0, -5)));
const details = gates.map(file => {
  const { coarse, fine, passed, metrics } = load(file.slice(0, -5));
  return `- ${coarse} → ${fine} · ${passed ? 'ผ่าน' : 'ยังไม่ผ่าน'} · กำลังแสงช่องเป้าหมายต่าง ${metrics.selectedPowerDifferencePercentagePoints.toFixed(2)} จุดเปอร์เซ็นต์ · ค่า Q/U/V ของช่องต่างสูงสุด ${metrics.maximumNormalizedAnalyzerComponentDifference.toFixed(4)}`;
});
const powerChange = 100 * (change.unpolarizedSelectedPower - base.unpolarizedSelectedPower);
const noiseChange = 100 * (change.worstNoiseVariance / base.worstNoiseVariance - 1);
const suppressesZero = average(change, 'zero') < average(base, 'zero');
const hasOpenCheck = comparisons.some(check => !check.passed);
const comparisonText = `ที่ความละเอียดในตาราง แบบปรับเปลี่ยนกำลังแสงเข้าช่องเป้าหมาย ${powerChange >= 0 ? '+' : ''}${powerChange.toFixed(2)} จุดเปอร์เซ็นต์ และเปลี่ยนความแปรปรวนจาก shot noise ${noiseChange >= 0 ? '+' : ''}${noiseChange.toFixed(1)}%`;
const report = `# MPG V5 · ผลจำลองแบบเดิมและแบบปรับขนาดเสา

เป้าหมายคือแยกภาพออกเป็นสี่ช่องเพื่อคำนวณ I, Q, U, V ที่ 460.7 นาโนเมตร โดยใช้หลักการของ [SIMPol](https://doi.org/10.1126/sciadv.aee8035)

แบบทดสอบนี้เพิ่มมิติแกนหลักของเสาจากแบบเดิม 5 และ 10 นาโนเมตรตามลำดับ ไฟล์รูปทรงระบุขนาดและมุมครบ 144 ต้น ระยะเสา 300 นาโนเมตร ความสูง 600 นาโนเมตร ระยะห่างระหว่างเสาอย่างน้อย ${geo.minimumPolygonGapNm.toFixed(1)} นาโนเมตรหลังปัดพิกัด GDS

## สมดุลกำลังแสงและการตอบสนองโพลาไรเซชัน

ใช้ RCWA แบบเวกเตอร์กับเสาทั้ง 144 ต้นพร้อมกัน เปรียบเทียบที่ชุดฮาร์มอนิก ${base.summary.basisShape} M=${base.summary.halfOrder} จำนวน ${base.summary.harmonicCount} โหมดเชิงพื้นที่ และกริดช่วย ${base.summary.normalFrame.spacingNm} นาโนเมตร ตัวเลขกำลังแสงในตารางเป็นค่าเฉลี่ยจากแสง X และ Y ซึ่งเท่ากับการป้อนแสงไม่มีโพลาไรเซชัน

| ตัววัด | แบบเดิม | แบบปรับ |
|---|---:|---:|
${row('แสงเข้าช่องเป้าหมายสี่ช่อง', r => pct(r.unpolarizedSelectedPower))}
${row('แสงผ่านตรงกลาง', r => pct(average(r, 'zero')))}
${row('แสงผ่านไปช่องอื่น', r => pct(average(r, 'otherTransmission')))}
${row('แสงสะท้อน', r => pct(average(r, 'reflection')))}
${row('กำลังแสงรวมที่คำนวณได้', r => pct(average(r, 'closure')))}
${row('Condition number ของเมทริกซ์ Stokes (ต่ำกว่าดีกว่า)', r => r.condition2.toFixed(3))}
${row('Diattenuation ต่ำสุดของสี่ช่อง', r => r.minDiattenuation.toFixed(4))}
${row('ความแปรปรวนจาก shot noise ในทิศโพลาไรเซชันที่แย่ที่สุด (ต่ำกว่าดีกว่า)', r => r.worstNoiseVariance.toFixed(3))}

${comparisonText} ตัววัด shot noise ใช้แสงไม่มีโพลาไรเซชันและสมมติว่าช่องวัดสอบเทียบสมบูรณ์

${powerChange < 0 && noiseChange < 0 && suppressesZero ? 'แบบปรับเหมาะเป็นตัวเลือกทดลองเมื่อต้องการลดแสงตรงกลางและเพิ่มความสม่ำเสมอของการอ่านโพลาไรเซชัน แบบเดิมเก็บแสงเข้าช่องวัดได้มากกว่า ผลนี้ช่วยเลือกแบบตามปัญหาของเครื่องมือที่ต้องการแก้' : 'ใช้กำลังในช่องเป้าหมาย กำลังผ่านตรงกลาง และความแปรปรวนของโพลาไรเซชันร่วมกันในการเลือกแบบทดลอง'}

เมทริกซ์สร้างจากสนาม X และ Y และตรวจซ้ำกับการแก้สมการสำหรับแสงแนว 45° และวงกลม ผลตรวจนี้ยืนยันการคำนวณภายในโมเดล ความแม่นยำของเครื่องมือจริงต้องอาศัยการสอบเทียบ ระบบนี้จำลองการตกกระทบตั้งฉากและหน่วยลายซ้ำบนฐานซิลิกากึ่งอนันต์

## การตรวจความละเอียด

${details.join('\n')}

${hasOpenCheck ? 'ยังมีการตรวจความละเอียดที่ให้ผลต่างเกินเกณฑ์คัดกรอง จึงใช้ตัวเลขก่อน–หลังประกอบการเลือกแบบทดลอง' : 'เกณฑ์คัดกรองเชิงตัวเลขประเมินจากความแตกต่างระหว่างรอบคำนวณที่ระบุในรายการ'}

ใน COMSOL แบบเดิม รอบ mesh 160/80 นาโนเมตรให้กำลังช่องเป้าหมายเฉลี่ย 62.18% เทียบกำลังขาเข้าที่ตั้งไว้ และสมดุลพลังงานดิบประมาณ 95.3% ผล COMSOL จึงใช้ประกอบการวินิจฉัยความคลาดเคลื่อนของ mesh และ PML ส่วนตัวเลขก่อน–หลังด้านบนมาจาก RCWA ซึ่งใช้ขอบเขตแบบคลื่นออกในตัวกลางครึ่งปริภูมิ ผลทั้งหมดอยู่ในระดับต้นแบบจำลอง
`;
fs.writeFileSync(path.join(dir, 'START-HERE-TH-V5.md'), report);
fs.writeFileSync(path.join(dir, 'v5-matched-comparison.json'), JSON.stringify(cases.map(r => ({
  name: r.name, condition2: r.condition2, selected: r.unpolarizedSelectedPower,
  worstNoiseVariance: r.worstNoiseVariance, minDiattenuation: r.minDiattenuation,
  matrix: r.analysis.instrument.matrix, meanTransmission: average(r, 'transmission'),
  meanReflection: average(r, 'reflection'), meanZero: average(r, 'zero')
})), null, 2));

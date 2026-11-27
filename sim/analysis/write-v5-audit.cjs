const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname,'../../results/v5-coupling-optimization');
const M = Number(process.argv[2] || 37);
const read = name => JSON.parse(fs.readFileSync(path.join(dir, name + '.json'), 'utf8'));
const audit = read(`v5-detailed-audit-m${M}`);
const [base, v5] = audit.cases.slice(-2);
const pct = value => (100 * value).toFixed(3) + '%';
const row = (label, f) => `| ${label} | ${f(base)} | ${f(v5)} |`;
const names = ['baseline-p300', 'bias-xp05-yp10'];
const prior = [...new Set(audit.cases.map(c => Number(c.name.match(/-m(\d+)$/)[1])))].sort((a, b) => a - b).at(-2);
const ranges = audit.polarizationRanges.at(-1).ranges;
const noise = audit.polarizationRanges.at(-1).weakPolarizationShotNoise;
const pp = n => (100 * n).toFixed(3);
const interval = r => `${pp(r.minimum)} ถึง ${pp(r.maximum)}`;
const convergence = names.map(name => read(`convergence-c5-${name}-m${prior}-to-c5-${name}-m${M}`));
const check = index => convergence[index].passed ? 'ผ่าน' : 'ยังไม่ผ่าน';
const drift = (obj, key) => obj.metrics[key].toFixed(4);
const orders = ['(0,+1)', '(+1,0)', '(0,−1)', '(−1,0)'];
const instrumentTable = c => c.matrix.map((r, i) => `| ${orders[i]} | ${r.map(value => value.toFixed(6)).join(' | ')} |`).join('\n');

// Trend over every harmonic order present in the audit, not only the last pair.
const levels = [...new Set(audit.cases.map(c => Number(c.name.match(/-m(\d+)$/)[1])))].sort((a, b) => a - b);
const caseAt = (name, m) => audit.cases.find(c => c.name === `rcwa-c5-${name}-m${m}`);
const noiseAt = m => audit.polarizationRanges.find(p => p.original.endsWith(`-m${m}`)).weakPolarizationShotNoise;
const falseAt = (name, m) => audit.calibrationChecks.find(c => c.fine === `rcwa-c5-${name}-m${m}`);
const trend = levels.map(m => {
  const a = caseAt(names[0], m), b = caseAt(names[1], m), n = noiseAt(m);
  return { m, harmonics: a.harmonicCount, condBase: a.condition, condV5: b.condition, gap: a.condition - b.condition,
    selBase: a.averages.selectedFour, selV5: b.averages.selectedFour, ratio: n.ratioRange };
});
const trendTable = trend.map(t => `| ${t.m} | ${t.harmonics.toLocaleString('en-US')} | ${t.condBase.toFixed(3)} | ${t.condV5.toFixed(3)} | ${t.gap.toFixed(3)} | ${t.ratio[0].toFixed(3)}–${t.ratio[1].toFixed(3)} | ${pp(t.selV5 - t.selBase)} |`).join('\n');
const falseTable = names.map((name, i) => `| ${i ? 'V5' : 'แบบเดิม'} | ${levels.slice(1).map((m, j) => `M=${levels[j]}→${m}: ${pct(falseAt(name, m).maxFalsePolarizationComponent)}`).join(' · ')} |`).join('\n');
const gaps = trend.map(t => t.gap), ratiosHigh = trend.map(t => t.ratio[1]);
const gapShrinking = gaps.every((g, i) => i === 0 || g < gaps[i - 1]);
const ratioRising = ratiosHigh.every((r, i) => i === 0 || r > ratiosHigh[i - 1]);
const last = trend.at(-1), first = trend[0];
const selDrift = Math.max(...convergence.map(c => c.metrics.selectedPowerDifferencePercentagePoints));
const advantage = 100 * (1 - last.ratio[0]);
const v5NoiseDrift = 100 * convergence[1].metrics.worstShotNoiseVarianceRelativeDifference;
const quvMargin = 0.02 - convergence[1].metrics.maximumNormalizedAnalyzerComponentDifference;
const aspect = 600 / audit.geometry.minimumPolygonGapNm;
const closureExcess = Math.max(base.averages.closure, v5.averages.closure) - 1;
const straddles = last.ratio[0] < 1 && last.ratio[1] >= 1;
const gapStep = gaps.length > 2 ? [gaps.at(-3) - gaps.at(-2), gaps.at(-2) - gaps.at(-1)] : null;
const condAdvantage = 100 * last.gap / last.condBase;
const selRange = [Math.min(...trend.map(t => t.selV5 - t.selBase)), Math.max(...trend.map(t => t.selV5 - t.selBase))];
const falseSeries = names.map(name => levels.slice(1).map(m => falseAt(name, m).maxFalsePolarizationComponent));
const falseDropped = falseSeries.every(s => s.length > 1 && s.at(-1) < s.at(-2));
const falseLastMax = Math.max(...falseSeries.map(s => s.at(-1)));
const bothPassed = convergence.every(c => c.passed);

const report = `# ตรวจละเอียด metasurface V5

เปรียบเทียบแบบเดิมกับ V5 ที่ 460.7 นาโนเมตร แสงตกตั้งฉาก และแบบจำลองหน่วยลายซ้ำ TiO₂ บนซิลิกา ใช้ความละเอียดเดียวกันทั้งสองแบบ รอบละเอียดสุดในรายงานใช้ M=${M} หรือ ${base.harmonicCount.toLocaleString('en-US')} ฮาร์มอนิกเชิงพื้นที่

ขอบเขตของแบบจำลอง: หน่วยลายซ้ำ ${audit.geometry.periodNm / 1000} ไมโครเมตรแบบคาบไม่สิ้นสุด ความยาวคลื่นเดียว แสงตกตั้งฉาก ตัวกลางด้านนอกหนาไม่สิ้นสุด ไม่ได้จำลองอาร์เรย์จริงขนาด ${audit.geometry.activeArraySideUm} ไมโครเมตร (${audit.geometry.totalArrayPillars.toLocaleString('en-US')} ต้น) ช่วงคลื่น มุมตกกระทบ หรือความคลาดเคลื่อนจากการผลิต

## ข้อสรุป

- **ประสิทธิภาพ:** V5 ส่งแสงไม่มีโพลาไรเซชันเข้าสี่ช่องเป้าหมายน้อยกว่าแบบเดิม ${pp(base.averages.selectedFour - v5.averages.selectedFour)} จุดเปอร์เซ็นต์ที่ M=${M} ส่วนต่างนี้ใหญ่กว่าการเปลี่ยนจากระดับฮาร์มอนิก (ไม่เกิน ${selDrift.toFixed(2)} จุดเปอร์เซ็นต์) มาก จึงถือว่าเชื่อได้
- **Condition number และ shot noise:** ส่วนต่าง condition number (เดิม − V5) หดจาก ${first.gap.toFixed(3)} ที่ M=${first.m} เหลือ ${last.gap.toFixed(3)} ที่ M=${last.m}${gapStep ? ` โดยขั้นสุดท้ายหดเพียง ${gapStep[1].toFixed(3)} เทียบกับ ${gapStep[0].toFixed(3)} ในขั้นก่อน` : ''} อัตราส่วน shot noise V5/แบบเดิมขยับจาก ${first.ratio[0].toFixed(2)}–${first.ratio[1].toFixed(2)} เป็น ${last.ratio[0].toFixed(2)}–${last.ratio[1].toFixed(2)} ${straddles
    ? `ช่วงที่ M=${M} คร่อม 1 แปลว่า V5 ดีกว่าเล็กน้อยในบางทิศของโพลาไรเซชันและแย่กว่าในบางทิศ ด้าน shot noise จึงถือว่าเสมอกัน`
    : advantage > v5NoiseDrift
      ? `ข้อได้เปรียบด้าน noise ที่ M=${M} (ไม่เกิน ${advantage.toFixed(1)}%) ใหญ่กว่าการเปลี่ยนของ V5 ระหว่าง M=${prior} กับ M=${M} (${v5NoiseDrift.toFixed(2)}%)`
      : `ข้อได้เปรียบด้าน noise ที่ M=${M} (ไม่เกิน ${advantage.toFixed(1)}%) ไม่ใหญ่กว่าการเปลี่ยนของ V5 ระหว่าง M=${prior} กับ M=${M} (${v5NoiseDrift.toFixed(2)}%) จึงยังสรุปไม่ได้`} การตรวจ M=${prior} → M=${M} ${bothPassed ? 'ผ่านเกณฑ์คัดกรองทุกข้อทั้งสองแบบ' : 'ยังไม่ผ่านเกณฑ์คัดกรองทุกข้อ'}
- **ภาพรวม:** ${straddles
    ? `V5 เสียแสงเข้าช่องเป้าหมาย ${pp(-last.selV5 + last.selBase)} จุดเปอร์เซ็นต์ แลกกับ condition number ที่ต่ำกว่าราว ${condAdvantage.toFixed(1)}% และ shot noise ที่เสมอกันเมื่อแสงขาเข้าเท่ากัน ในแบบจำลองนี้จึงไม่เห็นข้อดีของ V5 ที่ชดเชยแสงที่เสียไปได้ แบบเดิมคุ้มกว่า ถ้าต้องการยืนยันเพิ่ม ให้รัน M=${M + 4} หรือเปลี่ยนกริดเสริมด้วยโหมด \`auxiliary-grid\``
    : `ตอนนี้ยืนยันได้ว่า V5 เสียแสงมากกว่า ข้อดีด้านการอ่านโพลาไรเซชันยังต้องยืนยัน ก่อนเลือก V5 ควรรัน M ที่สูงขึ้น (เช่น ${M + 4} และ ${M + 8}) หรือเปลี่ยนกริดเสริมด้วยโหมด \`auxiliary-grid\``}

## รูปทรง

เทียบ CSV กับพิกัดมุมของรูปหลายเหลี่ยมใน GDS ครบ ${audit.gdsPolygonsComparedToSource} ต้น พิกัดตรงกับแบบหลังปัดบนกริด GDS 0.1 นาโนเมตร ระยะเสา 300 นาโนเมตร เสาสูง 600 นาโนเมตร ระยะห่างต่ำสุด ${audit.geometry.minimumPolygonGapNm.toFixed(2)} นาโนเมตร การเพิ่ม 5 และ 10 นาโนเมตรอ้างอิงแกนของเสาเดิม บางตำแหน่งสลับชื่อด้านยาวกับด้านสั้นและหมุนแกนอ้างอิง 90° เพื่อเก็บรูปทรงเดียวกัน

ช่องว่างต่ำสุด ${audit.geometry.minimumPolygonGapNm.toFixed(1)} นาโนเมตรกับเสาสูง 600 นาโนเมตรคิดเป็นอัตราส่วนความสูงต่อช่องว่างประมาณ ${aspect.toFixed(1)}:1 ที่เสาคู่ ${audit.geometry.closestPair.join(' และ ')} รายงานนี้ไม่ได้ตรวจว่ากระบวนการผลิต TiO₂ ที่จะใช้ทำได้ที่อัตราส่วนนี้

## แสงไปที่ไหน

| กำลังแสงเทียบขาเข้า · แสงไม่มีโพลาไรเซชัน | แบบเดิม | V5 |
|---|---:|---:|
${row('ผ่านเข้าช่องเป้าหมาย 4 ช่องในแก้ว', c => pct(c.averages.selectedFour))}
${row('ผ่านตรงกลาง (0,0)', c => pct(c.averages.zero))}
${row('ผ่านไปอันดับอื่นนอก 5 ช่องข้างต้น', c => pct(c.averages.otherTransmission))}
${row('สะท้อนกลับด้านขาเข้า', c => pct(c.averages.reflection))}
${row('กำลังรวมที่คำนวณได้', c => pct(c.averages.closure))}
${row('ความคลาดสมดุลพลังงานสูงสุดในสี่แหล่งกำเนิด', c => pct(c.maxEnergyResidual))}

แบบจำลองไม่มีการดูดกลืน กำลังรวมที่เกิน 100% (สูงสุด ${(100 * closureExcess).toFixed(2)} จุดเปอร์เซ็นต์) จึงเป็นความคลาดเชิงตัวเลขทั้งหมด ความต่างของแต่ละช่องที่เล็กระดับเดียวกัน เช่น ช่องตรงกลางที่เปลี่ยน ${pp(v5.averages.zero - base.averages.zero)} จุดเปอร์เซ็นต์ จึงยังแยกจากความคลาดนี้ไม่ได้ชัด

คำนวณขอบเขตความต่าง V5 ลบแบบเดิมสำหรับโพลาไรเซชันขาเข้าทุกสถานะที่โมเดลรองรับ โดยใช้ Q² + U² + V² ≤ I² กำลังช่องเป้าหมายเปลี่ยน ${interval(ranges.selectedFour)} จุดเปอร์เซ็นต์ ช่องตรงกลางเปลี่ยน ${interval(ranges.zero)} จุดเปอร์เซ็นต์ และอันดับผ่านอื่นเปลี่ยน ${interval(ranges.otherTransmission)} จุดเปอร์เซ็นต์ ขอบเขตนี้มาจากเมทริกซ์ของผลจำลองที่ M=${M}

ตัวเลขอันดับอื่นในแก้วบอกการกระจายกำลังในเกรตติง ส่วนปริมาณแสงที่จะไปถึงเซนเซอร์ขึ้นกับฐานแก้ว รูรับแสง และชุดเลนส์ ผมคำนวณการหักเหและฟลักซ์ที่ผิวซิลิกา–อากาศเรียบแบบผ่านครั้งเดียวเพิ่มเติม เพื่อประเมินผลของผิวหลังโดยยังไม่มีผลสะท้อนย้อนหลายรอบ

| การประมาณที่ผิวหลัง | แบบเดิม | V5 |
|---|---:|---:|
${row('ช่องเป้าหมายทั้งสี่ออกสู่อากาศ', c => pct(c.directAirFour))}
${row('ช่องผ่านอื่นนอกสี่ช่องและช่องตรงกลางออกสู่อากาศ', c => pct(c.directAirOther))}
${row('ช่องในแก้วที่เกินมุมวิกฤติ เทียบแสงขาเข้า', c => pct(c.outsideEscapeCone))}

## เมทริกซ์และการลู่เข้า

สร้างเมทริกซ์อีกครั้งจากกำลังแสงของการจำลอง Y, X, +45° และวงกลมโดยตรง ผลตรงกับการสร้างเมทริกซ์จากสนามเชิงซ้อน X/Y ภายใน ${Math.max(base.maxMatrixDiff, v5.maxMatrixDiff).toExponential(2)} ตรวจจำนวนโหมด ผลรวมกำลังกับ MATLAB และความเป็นไปได้ทางกายภาพของแต่ละแถวแล้ว การตรวจนี้ยืนยันความสอดคล้องภายในแบบจำลอง

| การตรวจ M=${prior} → M=${M} | แบบเดิม | V5 |
|---|---:|---:|
| แสงเข้าสี่ช่องเปลี่ยน (จุดเปอร์เซ็นต์) | ${drift(convergence[0],'selectedPowerDifferencePercentagePoints')} | ${drift(convergence[1],'selectedPowerDifferencePercentagePoints')} |
| Q/U/V ของตัววิเคราะห์เปลี่ยนสูงสุด | ${drift(convergence[0],'maximumNormalizedAnalyzerComponentDifference')} | ${drift(convergence[1],'maximumNormalizedAnalyzerComponentDifference')} |
| ความแปรปรวน shot noise ของ I/Q/U/V (ไม่หาร I, แสงไม่มีโพลาไรเซชัน) เปลี่ยนระหว่างสองรอบ | ${pct(convergence[0].metrics.worstShotNoiseVarianceRelativeDifference)} | ${pct(convergence[1].metrics.worstShotNoiseVarianceRelativeDifference)} |
| ผลตามเกณฑ์คัดกรองเชิงตัวเลข | ${check(0)} | ${check(1)} |

${convergence[1].passed ? '' : `V5 ไม่ผ่านเกณฑ์ความแปรปรวน shot noise ที่ 5% `}${quvMargin < 0.002 ? `ค่า Q/U/V ของตัววิเคราะห์ใน V5 ผ่านเกณฑ์ 0.02 โดยเหลือระยะเพียง ${quvMargin.toFixed(4)}` : ''}

### แนวโน้มตามระดับฮาร์มอนิก

| M | ฮาร์มอนิก | Condition แบบเดิม | Condition V5 | ส่วนต่าง (เดิม − V5) | อัตราส่วน shot noise V5/เดิม | แสงสี่ช่อง V5 − เดิม (จุดเปอร์เซ็นต์) |
|---:|---:|---:|---:|---:|---:|---:|
${trendTable}

ส่วนต่างของแสงเข้าสี่ช่องอยู่ระหว่าง ${pp(selRange[0])} ถึง ${pp(selRange[1])} จุดเปอร์เซ็นต์ทุกระดับ ${gapShrinking && ratioRising ? 'ส่วนต่าง condition number หดและอัตราส่วน shot noise เพิ่มเข้าหา 1 ในทุกขั้น ข้อได้เปรียบของ V5 ที่เห็นใน M ต่ำจึงส่วนใหญ่เป็นผลจากความละเอียดของการคำนวณ' : 'ส่วนต่าง condition number และอัตราส่วน shot noise ไม่ได้เปลี่ยนทิศเดียวกันทุกขั้น ดูตัวเลขรายขั้นในตาราง'}

ค่า Q/U/V หลอกเมื่อใช้เมทริกซ์ของรอบหยาบกว่าอ่านแสงไม่มีโพลาไรเซชันจากรอบที่ละเอียดถัดไป:

| แบบ | ค่าหลอกสูงสุด |
|---|---|
${falseTable}

${falseDropped ? `ขั้นล่าสุดลดลงเหลือไม่เกิน ${pct(falseLastMax)} ในทั้งสองแบบ เป็นสัญญาณแรกว่าเริ่มลู่เข้า แต่มีเพียงขั้นเดียว จึงยังไม่ควรใช้เป็นค่าความคลาดสุดท้าย` : 'ค่านี้ไม่ลดลงเมื่อเพิ่ม M จึงยังใช้เป็นค่าความคลาดที่ลู่เข้าแล้วไม่ได้'} ตัวเลขนี้แสดงความไวต่อการเลือกระดับฮาร์มอนิก ความแม่นยำบนเครื่องจริงยังต้องสอบเทียบและทดสอบผลของวัสดุ ช่วงคลื่น มุมตกกระทบ และผิวหลังจริง


ตรวจ shot noise แบบ Poisson เพิ่มโดยสุ่มตัวอย่างทิศบนทรงกลมโพลาไรเซชันที่ระดับ 0%, 1%, 3% และ 5% รวม ${noise.checkedStates.toLocaleString('en-US')} จุดคำนวณ ที่จำนวนโฟตอนขาเข้าเท่ากัน อัตราส่วนความแปรปรวนในทิศที่แย่ที่สุดของ V5 ต่อแบบเดิมอยู่ระหว่าง ${noise.ratioRange[0].toFixed(3)} ถึง ${noise.ratioRange[1].toFixed(3)} ค่า 1 คือเสมอกัน การทดสอบนี้ใช้ความแปรปรวนของ Q/I, U/I และ V/I ซึ่งต่างจากปริมาณในตารางการลู่เข้าด้านบนที่ไม่หารด้วย I และถือว่าทุกช่องสอบเทียบสมบูรณ์และมีเพียง shot noise ดูแนวโน้มของอัตราส่วนนี้ตาม M ในตารางด้านบน

### ค่าสัมประสิทธิ์ของ V5 สำหรับอ่านกำลังทั้งสี่ช่อง

ตัวเลขแต่ละแถวคูณกับ I, Q, U, V แล้วบวกกันเพื่อหากำลังของช่องนั้น โดยให้ I=1 เมื่อกำลังขาเข้าเป็นหนึ่งหน่วย ใช้นิยาม V=2 Im(conj(Ex) Ey) ค่าต่อไปนี้เป็นผลในซิลิกา

| อันดับ | สัมประสิทธิ์ I | สัมประสิทธิ์ Q | สัมประสิทธิ์ U | สัมประสิทธิ์ V |
|---|---:|---:|---:|---:|
${instrumentTable(v5)}

Condition number ที่ M=${M} ของแบบเดิม ${base.condition.toFixed(3)} และ V5 ${v5.condition.toFixed(3)} ค่าน้อยกว่าชี้ว่าเมทริกซ์กลับไวต่อการรบกวนโดยรวมน้อยลง แต่ส่วนต่างนี้ยังขึ้นกับ M ตามตารางแนวโน้ม เกณฑ์ที่ใช้ในการตรวจรอบติดกันกำหนดให้กำลังช่องเป้าหมายเปลี่ยนไม่เกิน 2 จุดเปอร์เซ็นต์ สัมประสิทธิ์ Q/U/V ที่หารด้วยสัมประสิทธิ์ I เปลี่ยนไม่เกิน 0.02 และ condition number กับความแปรปรวน shot noise เปลี่ยนไม่เกิน 5% พร้อมเกณฑ์สมดุลพลังงานและการย้อนคำนวณ Stokes ตามไฟล์ผลตรวจ เกณฑ์เหล่านี้ใช้คัดกรองผลจำลองสำหรับเลือกแบบทดลอง

สำหรับการใช้งานในกล้องจริง ตัวอย่างจาก [งาน SIMPol](https://arxiv.org/html/2506.06245v1) แยกการทดสอบตัวเกรตติงออกจากการสอบเทียบเมื่อติดตั้งเข้าชุดกล้องและกล้องโทรทรรศน์ การเปรียบเทียบในรายงานนี้อยู่ที่ระดับตัวเกรตติง
`;
fs.writeFileSync(path.join(__dirname, '../../docs', 'V5-AUDIT-TH.md'), report.replace(/\n{3,}/g, '\n\n'));

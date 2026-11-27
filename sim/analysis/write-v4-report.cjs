const fs=require('fs'),path=require('path'),dir=path.join(__dirname,'../../results/v4-full-wave');
const read=n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8')),v=read('validation-v4.json'),pm=read('pml-mixed-check-analysis.json'),pc=read('pml-control-analysis.json');
let full=null;if(fs.existsSync(path.join(dir,'full-vs-local-comparison.json')))full=read('full-vs-local-comparison.json');
const pct=x=>(100*x).toFixed(2)+'%',pp=x=>(100*x).toFixed(3)+' จุดเปอร์เซ็นต์';
const fullText=full?`ผลแก้สนามทั้งลายรอบแรก
  แสงขาเข้าเชิงเส้นแนวตั้ง: Stokes [1,-1,0,0]
  รวมลำหลักสี่ทิศ: วิธีรายเสา ${pct(full.localSelectedPower)}; FEM/PML ทั้งลาย ${pct(full.fullPilotSelectedPower)}
  ช่องศูนย์: วิธีรายเสา ${pct(full.localZeroPower)}; FEM/PML ทั้งลาย ${pct(full.fullPilotZeroPower)}
  ผลรวมทุกโหมดส่งผ่านที่แพร่ได้ในแก้ว: ${pct(full.fullPilotModalTransmission)}
  ยังไม่ใช่ค่าเฉลี่ยของทุกโพลาไรเซชัน และยังไม่ได้ตรวจ convergence ของทั้งลาย
  ผลรายลำ:
${full.comparison.map(x=>'    ['+x.physicalOrder.join(',')+'] รายเสา '+pct(x.localApproximationPower)+'; ทั้งลาย '+pct(x.fullQuadraticPilotPower)).join('\n')}
`:`ผลทั้งลาย: การคำนวณยังไม่เสร็จ จึงยังไม่มีผลทั้งลายที่ยืนยันแล้ว
`;
const text=`MPG V4 — ตรวจสนามร่วมกันของแบบ V3
วันที่ 26 พฤศจิกายน 2026

ประเด็นหลัก
แบบ V3 เป็นจุดตั้งต้นที่ระบุขนาดและมุมครบ144เสา แต่ผลประมาณ77%จากการรวมคำตอบรายเสายังใช้รับรองอุปกรณ์จริงไม่ได้
งานรอบนี้ตรวจผลของการวางเสาต่างขนาดร่วมกัน ด้วย Maxwell FEM โดยเก็บแบบเรขาคณิต V3 เป็นฐานเปรียบเทียบ
ยังไม่อนุมัติลายสำหรับส่งผลิต และยังไม่ยืนยันความแม่นยำของระบบวัด Stokes

ผลชุดควบคุม
ปูลายเสา225x90x600nm จำนวน2x2 บนระยะ300nm
กรณีนี้มีสมมาตรเทียบกับการปูเสาเดี่ยว จึงใช้ตรวจ normalization, แกนโพลาไรเซชัน และระนาบอ้างอิง
  แอมพลิจูดเชิงซ้อนของลำศูนย์ต่างจากตารางรายเสา: ${v.control.amplitudeError.toFixed(6)}
  ผลรวมสะท้อนและส่งผ่าน: ${v.control.energySum.toFixed(10)}
  ความใกล้กันของชุดควบคุมสนับสนุนว่าการเปลี่ยนขนาดเซลล์จำลองไม่ได้ทำให้ค่าขาด normalization โดยตัวมันเอง

ผลชุดผสมที่ต่างกันมาก
เลือกย่าน2x2ที่มีขนาดและมุมต่างกันมากจากแบบจริง: เสา122,123,134,135
นำย่านนี้มาปูลายซ้ำ2x2เพื่อทดสอบปฏิสัมพันธ์ เป็นโครงสร้างทดสอบอีกแบบหนึ่ง ไม่ใช่ทั้งลาย12x12
  กำลังช่องศูนย์ที่คำนวณจากค่าเฉลี่ย local Jones: ${pct(v.mixedPatch.localZeroPower)}
  กำลังช่องศูนย์จาก FEM องค์ประกอบลำดับสองและmeshละเอียดกว่า: ${pct(v.mixedPatch.fineFEMZeroPower)}
  ต่างกัน ${pp(v.mixedPatch.zeroPowerDifference)}
  เปลี่ยนmeshจากระดับ4เป็น3แล้ว กำลังช่องศูนย์เปลี่ยน ${pp(v.mixedPatch.meshChangeAbsolutePower)}
  R+Tของmeshละเอียด: ${v.mixedPatch.fineEnergySum.toFixed(10)}
ผลนี้เป็นหลักฐานว่าการใช้เพียงค่ารายเสามีข้อจำกัดรุนแรงสำหรับย่านทดสอบนี้
ยังไม่สามารถย้ายค่า21%ไปกล่าวว่าเป็นแสงหลงของแผ่น144เสาทั้งแผ่นได้

ตรวจด้วยวิธีขอบเขตอีกแบบ
สร้าง PML บน/ล่างและใช้แผ่นกระแสไฟฟ้าสม่ำเสมอเป็นแหล่งกำเนิดคลื่นระนาบ
  ชุดเสาเหมือนกัน: modal powerจากPML ${pct(pc.zeroOrderPower)} ต่างจากวิธีport ${pp(pc.controlPortComparison.absoluteDifference)}
  ชุดผสม: กำลังช่องศูนย์จากPML ${pct(pm.zeroOrderPower)} เทียบกับport ${pct(v.mixedPatch.fineFEMZeroPower)}
  กำลังส่งผ่านรวมชุดผสมต่างกันระหว่างวิธี ${pp(v.mixedPatch.pmlVsPortTotalTransmissionDifference)}
ทั้งสองวิธีแสดงความต่างจากแบบรายเสาไปในทิศทางเดียวกัน แต่ความต่างระหว่างวิธียังต้องนับเป็นข้อจำกัดเชิงตัวเลข

${fullText}
แบบคำนวณทั้งลาย
  รูปทรง: TiO2 144เสา บนSiO2; ลายซ้ำ3.60um; ระยะ300nm; ความสูง600nm
  nTiO2=2.483, nSiO2=1.4642, k=0 ตามสมมติฐานเริ่มต้น
  ความยาวคลื่น460.7nm ตกกระทบตั้งฉาก
  ด้านข้างเป็นperiodic continuity; ขอบตรงข้ามใช้meshที่คัดลอกให้ตรงกัน
  PMLบนและล่างหนา600nm มีพื้นที่กั้นจากชั้นเสาและระนาบวัด
  current sheetอยู่z=1100nm; ระนาบวัดอยู่z=-600nm
  กำเนิดคลื่นลงล่างด้วย Js_y=-2/Zair A/m ซึ่งให้แอมพลิจูดขาเข้า1V/mในอากาศตามแบบจำลอง
  ใช้quadratic electric-field elements; mesh boundsโดยรวม${full?full.meshBoundsNm.global:'ยังไม่สรุป'}nm และในTiO2 ${full?full.meshBoundsNm.tio2:'ยังไม่สรุป'}nm
  จำนวนตัวแปร${full?full.degreesOfFreedom.toLocaleString('en-US'):'ยังไม่สรุป'}ตัว
  Outputเป็นแก้วกึ่งอนันต์ ไม่มีbackside air interface/coating ไม่มีขอบพื้นที่จริงขนาด1mm
  ยังไม่กวาดความยาวคลื่น มุมตกกระทบ วัสดุจริง หรือความคลาดเคลื่อนการผลิต

การหากำลังแต่ละลำ
แยกสนาม Ex,Ey บนระนาบวัดเป็นFourier modes และใช้impedance/มุมของคลื่นในแก้วหากำลังTE/TM
ใช้แอมพลิจูดขาเข้า1V/mเป็น normalization โดยไม่ได้ปรับผลทั้งลายให้เข้ากับผลชุดควบคุม
เก็บraw fluxที่คำนวณจากอนุพันธ์สนามไว้เป็นdiagnosticด้วย
บนmeshหยาบ raw derivative fluxต่างจากmodal sumอย่างเห็นได้ชัด จึงไม่ใช้ค่านั้นรับรองenergy balanceของโมเดลทั้งลาย
การตรวจmeshและPML convergenceของทั้งลายยังจำเป็น แม้ชุดควบคุมจะใกล้กัน
สำหรับtime convention exp(+i omega t) ทิศคลื่นขวาง+kมีspatial phase exp(-i k dot r)
จึงกลับเครื่องหมายorderของnegative-kernel Fourierในแบบlocalเก่าเมื่อนำมาเทียบกับphysical ordersของPML

เหตุผลที่เปลี่ยนวิธีแก้สนาม
เริ่มจากperiodic portsครบทุกลำที่แพร่ได้ สร้างmeshทั้งลายและประกอบสมการได้
การจัดการช่องเลี้ยวเบนจำนวนมากใช้RAMสูงจนพื้นที่ว่างต่ำกว่า1GB จึงหยุดรอบนั้นก่อนเครื่องค้าง
เปลี่ยนเป็นPML/current-sheetซึ่งไม่มีตัวแปรportทั่วโลกจำนวนมาก แล้วตรวจด้วยชุดควบคุมก่อนใช้ทั้งลาย
รอบPMLที่mesh140/70nmมี2,886,078ตัวแปร ใช้การสลับข้อมูลกับดิสก์หนักและถูกหยุดก่อนให้ผลเฉลย
รอบที่รายงานผลทั้งลายใช้meshหยาบกว่าตามขนาดที่ระบุด้านบน ต้องตรวจconvergenceต่อก่อนสรุปประสิทธิภาพ
การหยุดรอบportไม่ใช่ผลสรุปว่าแบบทางแสงใช้ไม่ได้

สิ่งที่ผลนี้บอกเกี่ยวกับการออกแบบ
p<lambda/nจำกัดช่องการเลี้ยวเบนระดับpitchที่แพร่ได้ สนามและการกระเจิงซ้ำยังเชื่อมเสาเข้าด้วยกันได้
ผลชุดผสมแสดงว่าการจับคู่phiX,phiYของเสาเดี่ยวและหมุนthetaเป็นเพียงการสร้างแบบเริ่มต้น
การปรับแบบรอบต่อไปควรใช้ผลสนามร่วมกันเป็นobjective หรือใช้แบบจำลองที่ผ่านการตรวจneighbor couplingแล้ว
ไม่ควรปรับCADทั้งลายจากผลpatch2x2เพียงชุดเดียว เพราะการปูลาย2x2สร้างเพื่อนบ้านที่ต่างจากลายจริง

สิ่งที่ยังต้องทำเพื่อวัด I,Q,U,V
ต้องมีการตอบสนองต่อฐานขาเข้าXและYทั้งสองแกนพร้อมเฟสสัมพัทธ์ จึงสร้างJones matrixของแต่ละลำได้ครบ
ด้วยความเป็นเชิงเส้นของMaxwell สนามเชิงซ้อนจากฐานสองแกนเพียงพอสำหรับคำนวณอินพุตเชิงเส้น45องศาและวงกลม
ไม่ควรเดาว่าสัมประสิทธิ์ข้ามแกนเท่ากันจากรูปแบบlocalเดิม เพราะการตอบสนองnonlocalอาจต่างออกไป
หลังได้Jonesครบ ต้องตรวจinstrument matrix,conditioning,diattenuationและcross-talk และตรวจเทียบอย่างน้อยหกสถานะ
การผลิตจริงยังต้องสอบเทียบinstrument matrixของชิ้นงานจริง รวมfield dependenceและการลงทะเบียนภาพสี่ช่อง

ไฟล์หลัก
  full-vs-local-comparison.json — เปรียบเทียบลำหลักบนgeometryเดียวกัน ถ้าการแก้ทั้งลายเสร็จแล้ว
  ${full?full.solverCase:'pml-full-y-rough'}-solved.mph — ผลสนามทั้งลายรอบแรก ถ้าการแก้เสร็จแล้ว
  ${full?full.solverCase:'pml-full-y-rough'}-results.csv — สนามFourierเชิงซ้อนทุกลำส่งผ่านที่แพร่ได้
  ${full?full.solverCase:'pml-full-y-rough'}-analysis.json — กำลังจากFourier modes
  patch-comparison.json — การเปรียบเทียบรายเสากับpatchผสม
  patch-2x2-finer-S-solved.mph — ผลpatchด้วยmeshละเอียดกว่า
  control-comparison.json — ชุดเสาเหมือนกัน
  validation-v4.json — ผลตรวจตัวเลขและปฏิสัมพันธ์ภาพประกอบ
  ${full?full.solverCase:'pml-full-y-rough'}-input.csv / config.txt / source.java — บันทึกinputของรอบทั้งลาย
ลายขนาดเสาและมุมอ้างอิง V3 อยู่ในv3-fem-300nm/final-pillar-dimensions.csv
`;
fs.writeFileSync(path.join(dir,'START-HERE-TH-V4.txt'),text);console.log('Wrote V4 report; full simulation available: '+Boolean(full));

const fs=require('fs'),path=require('path'),dir=path.join(__dirname,'../../results/v3-fem-300nm');
const r=JSON.parse(fs.readFileSync(path.join(dir,'finalized-result.json'),'utf8')),v=JSON.parse(fs.readFileSync(path.join(dir,'validation-report.json'),'utf8'));
const counts={};r.sites.forEach(s=>{const k=s.dxNm+' × '+s.dyNm;counts[k]=(counts[k]||0)+1;});
const sizes=Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([size,count])=>'  '+size+' nm : '+count+' ตำแหน่ง').join('\n');
const text=`MPG metasurface V3 — รายงานแบบผู้สมัครและผลคำนวณ
วันที่ 26 พฤศจิกายน 2026

สถานะ
ออกแบบรูปทรงจริงครบ 144 ตำแหน่ง เลือกขนาดจากตาราง FEM ที่จำลองใหม่ด้วย COMSOL 6.4
สร้าง CAD/GDS และโมเดล COMSOL ทั้งลายแล้ว แต่ยังไม่ได้แก้สมการ Maxwell ของทั้ง supercell
ผลประสิทธิภาพของทั้งแผ่นเป็น local-periodic Fourier surrogate ไม่ใช่ผลวัดหรือ full-supercell simulation
ยังไม่อนุมัติแบบสำหรับส่งผลิต

สิ่งที่แผ่นนี้ทำ
แยกแสงเป็นสี่ diffraction orders: (0,+1), (+1,0), (0,-1), (-1,0)
แต่ละช่องเป็นตัววิเคราะห์โพลาไรเซชันคนละสถานะ ใช้ความเข้มทั้งสี่ช่องร่วมกันเพื่อคำนวณ I,Q,U,V
ออกแบบให้สถานะวิเคราะห์ใกล้ชุด tetrahedron บน Poincare sphere จึงรับข้อมูลครบทั้งเชิงเส้นและวงกลม
เมทริกซ์คำนวณอยู่ใน finalized-result.json เป็นค่าจากแบบจำลอง ต้องสอบเทียบเมทริกซ์ของอุปกรณ์จริงใหม่

แบบที่เลือก
  ความยาวคลื่น: 460.7 nm
  เสา: TiO2 หน้าตัดสี่เหลี่ยม สูงเท่ากัน 600 nm
  ฐาน: SiO2; แบบ FEM ใช้ขอบเขตส่งออกเป็นแก้วกึ่งอนันต์
  ดัชนีที่สมมติ: nTiO2=2.483, nSiO2=1.4642, k=0 ทั้งคู่
  ไม่ใช่ค่าที่วัดจากฟิล์มที่จะผลิต และยังไม่รวม dispersion/absorption จริง
  ระยะศูนย์กลางเสา: 300 nm ทั้ง x,y
  ลายซ้ำ: 12 × 12 เสา ขนาด 3.60 × 3.60 um
  ด้านยาวของหน้าตัด: ${r.geometry.dxRangeNm.join('–')} nm
  ด้านสั้นของหน้าตัด: ${r.geometry.dyRangeNm.join('–')} nm
  มุมแกน: กำหนดรายตำแหน่งเป็นองศาจากแกน +x ทวนเข็มนาฬิกาในระนาบ x-y
  เสาสี่เหลี่ยมจัตุรัสกำหนดมุมเป็น 0 เพื่อลดรูปทรงซ้ำซ้อน
  ระยะห่างขอบรูปหลายเหลี่ยมต่ำสุดหลังปัดพิกัด CAD: ${r.geometry.periodicNeighborMinimumPolygonGapNm.toFixed(2)} nm
  ตรวจรอยต่อขอบ supercell เมื่อปูลายซ้ำแล้ว ไม่มีเสาชนกัน
  ฐานข้อมูลพิกัด GDS: 0.1 nm; เป็นความละเอียดตัวเลข ไม่ใช่ความแม่นยำการผลิต

ขนาดหน้าตัดที่ใช้ทั้งเก้าแบบ
${sizes}
ผลรวม 144 ตำแหน่ง แต่ละตำแหน่งต่างกันที่ชนิดเสาและมุม ไม่ได้ใช้ขนาดเดียวทั้งแผ่น

พื้นที่ใช้งานใน GDS
  ปูลาย 276 × 276 supercells เป็นสี่เหลี่ยมจัตุรัสด้านละ 993.6 um
  จำนวนเสารวม ${r.geometry.totalPillars.toLocaleString('en-US')} เสา
  ไฟล์เก็บแบบ hierarchical array จึงไม่ต้องเขียนรูปหลายเหลี่ยมนับล้านซ้ำกัน
  GDS layer 1 / datatype 0: footprint เสา TiO2; ไม่รวม alignment marks, dose correction, proximity correction, dicing lanes หรือ mask bias
  ยังต้องออกแบบ backside coating และเลือกความหนาฐานจริงร่วมกับกระบวนการผลิต/แบบจำลองแสง

เหตุผลที่เปลี่ยนจากระยะ 360 เป็น 300 nm
สำหรับเสาที่เหมือนกันเรียงซ้ำ ถ้าระยะ p มากกว่า lambda/n ของแก้ว จะมี diffraction order ระดับ pitch ที่เดินทางในแก้วได้
ที่ lambda=460.7 nm และ n=1.4642 ได้ lambda/n ประมาณ ${(460.7/1.4642).toFixed(2)} nm
360 nm อยู่เหนือค่านี้; 300 nm อยู่ต่ำกว่า จึงปิดลำเพิ่มเติมระดับ pitch ในแก้วสำหรับการตกกระทบตั้งฉาก
กรณีเอียงต้องตรวจใหม่ และ diffraction orders ของลายใหญ่ 3.60 um ยังเกิดได้ตามที่ต้องการ
แบบ V2 ใช้ตารางของผู้วิจัยที่ 460.2 nm, p360 nm, เสาสูง600 nm, ฐานหนา300 um
ตารางนั้นมีประโยชน์เป็นจุดเริ่ม แต่ไม่ควรนำไปใช้รับรองเงื่อนไขของ V3 ที่ต่างกัน

วิธีสร้างแบบ V3
1. จำลองเสาเดี่ยวที่เรียงซ้ำบนตาราง p300 nm ด้วย COMSOL ที่460.7 nm
2. กวาด dx,dy จาก90ถึง225 nm ทีละ15 nm จำกัดเส้นทแยงมุมไม่เกิน260 nm ได้77ขนาด
3. เก็บ S21 เชิงซ้อน, กำลังสะท้อนและส่งผ่าน; ตรวจ R+T และตรวจว่า |S21|^2 เท่ากับ Ttotal
4. ตรวจแกนโพลาไรเซชันด้วยการใส่ Ey โดยตรง พบผลเทียบกับ S polarization ได้โดยต่างเพียงเฟสร่วม pi
5. ใช้สมมาตรของตารางสี่เหลี่ยม: การตอบสนองแกน x ของ(dx,dy) มาจากการตอบสนองแกน y ของ(dy,dx)
6. กรองขนาดที่แอมพลิจูดของทั้งสองแกนอย่างน้อย0.7 เหลือ${r.usableLibraryPairs}คู่ขนาดก่อนรวมสมมาตร
7. จับคู่กับแผนที่เฟสเริ่มต้น แล้วปรับชนิดเสาและมุมโดยตรงตามการแยกโพลาไรเซชันสี่ช่อง
8. รวมรูปทรงที่เท่ากันเมื่อสลับแกน/หมุน90องศา เหลือเก้าขนาด
นี่เป็นการค้นหาแบบผู้สมัคร ไม่ได้พิสูจน์ว่าเป็น global optimum

ผลคาดการณ์ของทั้งลาย — ยังเป็นแบบประมาณ
  กำลังรวมสี่ช่องสำหรับแสงไม่มีโพลาไรเซชัน: ${(100*r.metrics.selectedOrderSumSurrogate).toFixed(2)}% ของขาเข้า ตาม normalization ของแบบจำลอง
  กำลังช่องศูนย์: ${(100*r.metrics.zeroOrderSurrogate).toFixed(4)}%
  Diattenuation ของสี่ช่อง: ${r.metrics.analyzers.map(a=>a.diattenuation.toFixed(6)).join(', ')}
  ตัวเลขเหล่านี้ไม่ได้รวมผล coupling ระหว่างเสาต่างขนาด, ผิวด้านหลังฐาน, finite aperture หรือ optics อื่น
  ไม่ใช่การรับรองประสิทธิภาพจริง 77% และ diattenuation ไม่ใช่ความแม่นยำการวัด Stokes
  ช่องหลักในอากาศหลังออกจากผิวราบตามสมการ grating: ${r.diffraction.firstOrderAfterIdealPlanarExitToAirDeg.toFixed(3)}องศา
  ถ้าใช้เลนส์f10mm ระยะจากจุดกึ่งกลางถึงแต่ละช่องประมาณ${r.diffraction.offsetMmFor10mmLensInAir.toFixed(3)}mm
  สองบรรทัดหลังเป็นเรขาคณิต ยังไม่รวมการจำลอง backside interface และการสร้างภาพ

ผล FEM ที่ตรวจจริง
  จำลองครบ77ขนาด ไม่ใช่แค่สร้างรายการให้ไปจำลองภายหลัง
  ความคลาดเคลื่อน R+T จาก1 สูงสุด: ${r.energyConservationMaxError.toExponential(3)}
  |S21|^2 เทียบกับ Ttotal ต่างสูงสุด: ${r.zeroOrderVsTotalPowerMaxError.toExponential(3)}
  ค่านี้บอกความสอดคล้องเชิงตัวเลข ไม่ได้พิสูจน์ว่า mesh ละเอียดเพียงพอทุกขนาดหรือวัสดุตรงของจริง
  ตรวจเสา195×90nm ที่มุม0,22.5,45องศาด้วย mesh อีกระดับหนึ่ง
  กำลังส่งผ่าน FEM ต่างจากการหมุน local Jones matrix สูงสุด${(100*Math.max(...v.simulationChecks.rotation.map(x=>x.absoluteTransmissionDifference))).toFixed(3)}จุดเปอร์เซ็นต์
  Co-polar complex amplitude ต่างสูงสุด${Math.max(...v.simulationChecks.rotation.map(x=>x.absoluteCoPolarAmplitudeDifference)).toFixed(4)}ในหน่วย normalization ของ S21
  จึงยังต้องตรวจรูปทรงอื่นและ coupling ทั้ง supercell การดูเฉพาะกำลังรวมที่ใกล้กันยังไม่พอสำหรับงานโพลาไรเซชัน
  ที่มุม0 กำลังส่งผ่านระหว่าง mesh สองระดับต่างประมาณ0.0037จุดเปอร์เซ็นต์ในตัวอย่างนี้

การตรวจ CAD และโปรแกรม
  ตรวจเพื่อนบ้านและรอยต่อปูลายซ้ำโดยคำนวณระยะขอบรูปหลายเหลี่ยม
  อ่านโครงสร้าง GDS กลับ:144 boundaries,1 array,276×276,หน่วยฐาน0.1nm
  COMSOLสร้างได้144 TiO2 domains,1 silica domain และ1 air domain โดยแยกวัสดุครบ
  ตรวจการคำนวณจาก Jones เทียบ Stokes และเมทริกซ์ผกผัน400สถานะ เป็นเพียง algebra self-consistency
  ตรวจการเปลี่ยนเสาที่เลือก144ตำแหน่งในภาพประกอบที่ความกว้าง320และ736pxด้วยโปรแกรม ไม่ได้อ้างว่าตรวจภาพผ่านเบราว์เซอร์

ขั้นที่ยังต้องทำก่อนเรียกว่าแบบพร้อมผลิต
  A. Full-supercell electromagnetic solve ที่460.7nm รวมทุกช่องที่แพร่ได้ทั้งสองด้าน
     ในไฟล์ .mph เตรียมgeometry/material/PeriodicStructureไว้แล้ว ต้องเพิ่ม/ตรวจdiffraction-order portsและmeshก่อนรัน
     โมเดลทั้งลายยังไม่มีผลเฉลย จึงไม่สามารถใช้ตัวเลข77%เป็นข้อสรุปจากไฟล์นี้ได้
  B. ตรวจ mesh/mode convergence, โพลาไรเซชันอย่างน้อยหกสถานะ และ coupling ระหว่างเพื่อนบ้านจริง
  C. ตรวจมุมตกกระทบและช่วงสเปกตรัมตามbandpassของเครื่องมือดาราศาสตร์
  D. วัดn,kของฟิล์มที่จะใช้ ตรวจด้านข้างเสา taper และความสูง/ความกว้าง/etch bias
  E. รวมความหนาฐานและbackside coatingจริงในแบบจำลอง
  F. หลังผลิตต้องวัด instrument matrix จริง รวม field dependence, การลงทะเบียนภาพสี่ช่อง และแสงหลง
ค่าทดสอบความไว±5nmของV2ไม่สามารถย้ายมาอ้างเป็นผลความทนทานของV3ได้
งานนี้ยังไม่ได้จำลอง±5nmของV3ครบทุกเสา และยังไม่รับรองความแม่นยำสำหรับสัญญาณดาราศาสตร์ที่อ่อนมาก

ไฟล์หลัก
  final-pillar-dimensions.csv — พิกัด ขนาด ความสูง มุมแกนครบ144ตำแหน่ง
  MPG-V3-RESEARCH-NOT-FAB-RELEASE.gds — ลายCADรวมarray993.6um
  final-supercell-layout.svg — footprintของหนึ่งsupercell
  supercell-144-pillars-UNSOLVED.mph — geometryและperiodic physicsทั้งลาย ยังไม่solve
  rotation-45deg-solved.mph — ผลสนามของเสาซ้ำหนึ่งแบบที่หมุน45องศา
  fresh-library-S.csv — ข้อมูลFEMดิบทั้ง77ขนาด
  finalized-result.json — ข้อมูลแบบ เมทริกซ์ และข้อจำกัด
  validation-report.json — ผลตรวจgeometry,simulation,algebraและinteraction

แนวทางอ่านไฟล์
  เริ่มที่รายงานนี้ แล้วเปิดCSVและGDS/.mphคู่กัน
  พิกัดในCSVเป็นnm;row0อยู่ด้านล่างตามแกน+yที่ชี้ขึ้น;คอลัมน์dxNm/dyNmอ้างอิงแกนของตัวเสาก่อนหมุน
  การจำลองเสาหนึ่งแบบไม่เท่ากับการจำลองแผ่นที่ผสมเสาต่างขนาดกัน
  การนำไปใช้ในระบบดาราศาสตร์ต้องระบุpupil,field angle,bandpassและความแม่นยำเป้าหมายก่อนทดสอบระบบ

ข้อมูลอ้างอิง
  แนวคิด polarization grating และตารางเดิม: https://github.com/noahrbn/Polarization-Grating-Design
  พารามิเตอร์วัสดุเริ่มต้น: https://raw.githubusercontent.com/noahrbn/Polarization-Grating-Design/master/Pillar%20libraries/TiO2%20Library%20RCWA/library_full_2020_07_20_20modes_460p2nm.txt
  งานSIMPol: https://arxiv.org/abs/2506.06245 และ DOI10.1126/sciadv.aee8035
  ตารางV3สร้างใหม่ในงานนี้ ไม่ใช่ข้อมูล77ขนาดที่ดาวน์โหลดจากผู้วิจัย
  ไม่ได้นำลายเสาSIMPolต้นฉบับมาคัดลอก แบบนี้เป็นแบบผู้สมัครที่ออกแบบแยกต่างหาก
`;
fs.writeFileSync(path.join(dir,'START-HERE-TH.txt'),text);
console.log('Wrote Thai design and validation report: '+text.length+' characters.');

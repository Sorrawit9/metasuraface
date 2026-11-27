// Geometry starting point only. Dimensions are NOT fitted to the phase targets.
const fs=require('fs'),path=require('path'),assert=require('assert');
const dir=path.join(__dirname,'../../results/v1-seed'),d=JSON.parse(fs.readFileSync(path.join(dir,'design-result.json'),'utf8'));
const p=357.5,L=200,W=100,h=600,period=4290;
assert.equal(d.phaseMap.length,144);
let csv='site,column,row,x_nm,y_nm,theta_deg,target_phi_x_rad,target_phi_y_rad,seed_L_nm,seed_W_nm,seed_h_nm,phase_matched\n';
let rects='';
d.phaseMap.forEach((v,i)=>{
 const theta=((v.axisAngleRad*180/Math.PI)%180+180)%180,x=v.xUm*1000,y=v.yUm*1000;
 csv += [i+1,v.column,v.row,x,y,theta,v.phaseXRad,v.phaseYRad,L,W,h,false].join(',')+'\n';
 rects+=`<rect x="${x-L/2}" y="${y-W/2}" width="${L}" height="${W}" transform="rotate(${theta} ${x} ${y})"/>\n`;
 assert(Math.hypot(L,W)+20<p);
});
fs.writeFileSync(path.join(dir,'geometry-seed-NOT-PHASE-MATCHED.csv'),csv);
fs.writeFileSync(path.join(__dirname,'../../figures/geometry-seed-NOT-PHASE-MATCHED.svg'),`<svg xmlns="http://www.w3.org/2000/svg" width="4.29um" height="4.29um" viewBox="0 0 ${period} ${period}"><title>Geometry seed only: NOT phase matched or fabrication validated</title><g fill="black">${rects}</g></svg>`);
let sweep='case,L_nm,W_nm,h_nm,pitch_nm,wavelength_nm,tx_re,tx_im,ty_re,ty_im\n',n=0;
for(const height of [500,600,700])for(let a=70;a<=230;a+=10)for(let b=70;b<=230;b+=10){
 assert(Math.hypot(a,b)+20<p);
 sweep += [++n,a,b,height,p,460.7,'','','',''].join(',')+'\n';
}
fs.writeFileSync(path.join(dir,'pillar-library-sweep-UNSOLVED.csv'),sweep);
fs.writeFileSync(path.join(dir,'metasurface-geometry-spec.txt'),`MPG metasurface preliminary geometry specification
Purpose: four-channel full-Stokes analyzer at 460.7 nm; NOT a focusing lens.
Proposed materials: TiO2 pillars, fused-silica substrate, air superstrate.
Material optical constants must be measured or sourced for the actual deposited film.
Square grid pitch: 357.5 nm. Supercell: 12 x 12 = 144 pillars, 4290 x 4290 nm.
Local eigenaxis convention: theta is the angle from +x of the axis carrying target phaseX, independent of whether its dimension is longer.
Geometry seed: rectangular cross section L=200 nm, W=100 nm; h=600 nm. This is an arbitrary initial geometry, NOT fitted to the target phases.
Each position and orientation follows phase-map.csv. Optimized phiX and phiY remain targets, NOT achieved by these seed dimensions.
Height sweep: 500, 600, 700 nm. Dimension sweep: L and W independently 70..230 nm in 10 nm increments. ${n} unsolved cases.
The design must select ONE common height after comparing phase coverage, transmission and fabrication constraints.
Conservative in-plane bounding-circle clearance of all sweep cases exceeds 20 nm; fabrication feasibility is not established.
Required solver: 3D Maxwell frequency-domain FEM/FDTD or converged RCWA. Single-pillar periodic cells are only a local approximation.
Excite orthogonal linear inputs; collect complex transmitted Jones coefficients with a common reference plane and power normalization.
Include all propagating reflected/transmitted orders in energy balance. Pitch can support substrate diffraction; do not assume zero order is the only propagating channel.
Fit the full complex Jones matrices to the desired per-site matrices. Simple phase matching neglecting amplitudes is insufficient.
Check orientation dependence by rotated-pillar simulations; exact rotational covariance is not guaranteed on a square lattice.
Then simulate the COMPLETE 4.29 um supercell with periodic lateral boundaries, substrate/air ports or PML, and all desired diffraction orders.
Verify energy conservation, Fourier-order convergence, mesh convergence, four-channel analyzer vectors and matrix conditioning.
Previous 84.6 percent is the ideal phase-only model, NOT a prediction for this seed geometry.
No electromagnetic simulation has been run for this geometry.
`);
console.log(JSON.stringify({pillars:144,unsolvedSweepCases:n,seedClearanceNm:p-Math.hypot(L,W),worstSweepClearanceNm:p-Math.hypot(230,230)}));

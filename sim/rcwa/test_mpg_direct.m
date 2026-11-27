function test_mpg_direct
here=[fileparts(mfilename('fullpath')) '/'];root=[here '../../results/'];maxNumCompThreads(4);
p=struct('xNm',150,'yNm',150,'dxNm',195,'dyNm',90,'thetaDeg',33);
m=struct('supercellNm',300,'sites',p,'factorization','normal','normalSolver','pcg','normalTolerance',1e-9,'normalMaxIterations',1500);
a=mpg_rcwa(m,3);m.layerSolver='direct';b=mpg_rcwa(m,3);assert(strcmp(b.layerSolver,'direct'));
for field={'tx','ty','rx','ry'},assert(max(abs(a.(field{1})-b.(field{1})),[],'all')<1e-10);end
s=jsondecode(fileread([root 'v3-fem-300nm/finalized-result.json']));m=struct('supercellNm',900,'sites',s.sites(1:9));for k=1:9,m.sites(k).xNm=(mod(k-1,3)+.5)*300;m.sites(k).yNm=(floor((k-1)/3)+.5)*300;end
a=mpg_rcwa(m,3);m.layerSolver='direct';b=mpg_rcwa(m,3);assert(strcmp(b.layerSolver,'direct'));
for field={'tx','ty','rx','ry'},assert(max(abs(a.(field{1})-b.(field{1})),[],'all')<1e-10);end
disp('PASS_DIRECT_BOUNDARY: four RHS complex fields match original S-matrix for rotated unitcell and mixed nine-pillar grating');
end

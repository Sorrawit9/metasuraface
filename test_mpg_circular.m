function test_mpg_circular
maxNumCompThreads(4);p=struct('xNm',300,'yNm',300,'dxNm',600,'dyNm',600,'thetaDeg',0);m=struct('supercellNm',600,'sites',p,'basisShape','circular','layerSolver','direct');
a=mpg_rcwa(m,3);b=mpg_rcwa(m,3,2.483);assert(a.harmonicCount==29);assert(all(a.mx.^2+a.my.^2<=9));assert(nnz(a.mx==0&a.my==0)==1);
for field={'tx','ty','rx','ry'},assert(max(abs(a.(field{1})-b.(field{1})),[],'all')<1e-10);end
assert(max(abs(a.T+a.R-1))<1e-10);disp('PASS_CIRCULAR_BASIS: exact uniform-film Fourier convolution, mode indexing, four RHS and energy');
end

function test_mpg_rcwa
% Analytic planar references before any patterned-device result is accepted.
empty=struct('supercellNm',600,'sites',[]);
ns=1.4642; lam=460.7; h=600;
for ni=[1,1.4642,2.483]
 out=mpg_rcwa(empty,0,ni);
 r01=(1-ni)/(1+ni);r12=(ni-ns)/(ni+ns);t01=2/(1+ni);t12=2*ni/(ni+ns);
 phase=exp(-1i*2*pi*ni*h/lam);tt=t01*t12*phase/(1+r01*r12*phase^2);rr=(r01+r12*phase^2)/(1+r01*r12*phase^2);
 assert(max(abs(out.T-ns*abs(tt)^2))<1e-10);
 assert(max(abs(out.R-abs(rr)^2))<1e-10);
 assert(max(abs(out.T+out.R-1))<1e-10);
 assert(abs(out.tx(1,1)-tt)<1e-10 && abs(out.ty(1,2)-tt)<1e-10);
 assert(abs(out.tx(1,2))+abs(out.ty(1,1))<1e-10);
end
disp('PASS_RCWA_PLANAR_REFERENCES: air, silica, TiO2 slabs; complex phase and energy');
end

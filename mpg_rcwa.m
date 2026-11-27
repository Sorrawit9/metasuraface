function out=mpg_rcwa(model,M,uniformIndex)
% Independently implemented classical vector Fourier-modal / scattering method.
% Formulation reference: R. Rumpf, EMPossible RCWA lectures 7a/7b (2019).
% Exact analytic Fourier coefficients of rotated rectangles; no spatial raster.
% Basic Laurent factorization: harmonic convergence is REQUIRED for a device.
% Time exp(+i*w*t), lateral fields exp(-i*G.r), depth directed into substrate.
started=tic; lambda=460.7; ns=1.4642; height=600; period=model.supercellNm;
[mx,my]=ndgrid(-M:M,-M:M); mx=mx(:);my=my(:);basisShape='square';if isfield(model,'basisShape'),basisShape=model.basisShape;end;if strcmp(basisShape,'circular'),keep=mx.^2+my.^2<=M^2;mx=mx(keep);my=my(keep);end;N=numel(mx);I=speye(N);II=speye(2*N);
kx=mx*lambda/period;ky=my*lambda/period;Kx=spdiags(kx,0,N,N);Ky=spdiags(ky,0,N,N);
if nargin>=3
 E=(uniformIndex^2)*eye(N);
else
 [gx,gy]=ndgrid(-2*M:2*M,-2*M:2*M);coef=double(gx==0 & gy==0);
 for j=1:numel(model.sites)
  p=model.sites(j);a=p.thetaDeg*pi/180;u=(gx*cos(a)+gy*sin(a))*p.dxNm/period;v=(-gx*sin(a)+gy*cos(a))*p.dyNm/period;
  coef=coef+(2.483^2-1)*(p.dxNm*p.dyNm/period^2)*sincV(u).*sincV(v).*exp(2i*pi*(gx*p.xNm+gy*p.yNm)/period);
 end
 dm=mx-mx.';dn=my-my.';idx=sub2ind(size(coef),dm+2*M+1,dn+2*M+1);E=coef(idx);
 assert(norm(E-E','fro')<1e-9*norm(E,'fro'),'Non-Hermitian real-material convolution');
end
clear dm dn idx coef gx gy u v
invE=E\eye(N);
P=[Kx*invE*Ky, I-Kx*invE*Kx; Ky*invE*Ky-I, -Ky*invE*Kx];
factorization='laurent';frameMeta=struct();
if nargin<3 && isfield(model,'factorization') && strcmp(model.factorization,'normal')
 [Nxx,Nxy,frameMeta]=mpg_normal_projection(model,mx,my);Nyy=eye(N)-Nxx;eta=((2.483^2+1)*eye(N)-E)/(2.483^2);delta=E-eta\eye(N);
 exx=E-delta*Nxx;eyy=E-delta*Nyy;exy=-delta*Nxy;eyx=exy;Q=[Kx*Ky+eyx,eyy-Kx*Kx;Ky*Ky-exx,-Ky*Kx-exy];factorization='normal';clear Nxx Nxy Nyy eta delta exx eyy exy eyx
else
 Q=[Kx*Ky, E-Kx*Kx; Ky*Ky-E, -Ky*Kx];
end
omega=full(P*Q);clear P invE E
fprintf('RCWA_EIG_START M=%d size=%d elapsed=%.1fs\n',M,2*N,toc(started));
[W,eigenvalues]=eig(omega,'vector');clear omega
root=sqrt(eigenvalues);clear eigenvalues
flip=real(root)<0 | (abs(real(root))<1e-8*max(1,abs(root)) & imag(root)<0);root(flip)=-root(flip);
assert(all(real(root)>-1e-7),'Growing evanescent eigenmode branch');
V=(Q*W)./root.';clear Q
kz0=conj(sqrt(complex(1-kx.^2-ky.^2)));kzs=conj(sqrt(complex(ns^2-kx.^2-ky.^2)));
Q0=[Kx*Ky, I-Kx*Kx; Ky*Ky-I, -Ky*Kx];
Qs=[Kx*Ky, ns^2*I-Kx*Kx; Ky*Ky-ns^2*I, -Ky*Kx];
V0=Q0*spdiags(1./(1i*[kz0;kz0]),0,2*N,2*N);Vs=Qs*spdiags(1./(1i*[kzs;kzs]),0,2*N,2*N);clear Q0 Qs
inc=zeros(2*N,4);zero=find(mx==0 & my==0);inc(zero,1)=1;inc(N+zero,2)=1;inc(zero,3)=1/sqrt(2);inc(N+zero,3)=1/sqrt(2);inc(zero,4)=1/sqrt(2);inc(N+zero,4)=1i/sqrt(2);
layerSolver='scattering';if isfield(model,'layerSolver'),layerSolver=model.layerSolver;end
solveInfo=struct();
expv=exp(-root*(2*pi/lambda)*height);clear root
if strcmp(layerSolver,'direct')
 % Bounded modal fields: E(z)=W(exp(-L*z)*a+exp(-L*(d-z))*b).
 % Enforce E/H at both interfaces; no growing exponentials or full S-matrix.
 U=Vs*W;bottomMinus=V-U;U=U+V;lastwarn('');Rb=U\bottomMinus;[warningBottom,warningIdBottom]=lastwarn;probes=unique(round(linspace(1,2*N,min(8,2*N))));probeResidual=norm(U*Rb(:,probes)-bottomMinus(:,probes),'fro')/(norm(U,'fro')*norm(Rb(:,probes),'fro')+norm(bottomMinus(:,probes),'fro'));clear U bottomMinus
 U=V0*W;topMinus=U-V;U=U+V;clear V
 propagation=(expv.*Rb).*expv.';boundary=U+topMinus*propagation;clear U topMinus propagation
 rhs=2*V0*inc;lastwarn('');a=boundary\rhs;[warningTop,warningIdTop]=lastwarn;sourceResidual=norm(boundary*a-rhs,'fro')/(norm(boundary,'fro')*norm(a,'fro')+norm(rhs,'fro'));clear boundary rhs
 assert(probeResidual<1e-9 && sourceResidual<1e-9,'Direct modal solve backward error too large');solveInfo=struct('bottomProbeRelativeBackwardError',probeResidual,'sourceRelativeBackwardError',sourceResidual,'bottomWarning',warningBottom,'bottomWarningId',warningIdBottom,'sourceWarning',warningTop,'sourceWarningId',warningIdTop);
 b=Rb*(expv.*a);clear Rb
 trans=W*(expv.*a+b);refl=W*(a+expv.*b)-inc;clear W a b
else
WA=W\II;VB=V\V0;clear W V
A=WA+VB;B=WA-VB;clear WA VB
X=spdiags(expv,0,2*N,2*N);
BA=B/A;XA=X*BA*X;den=A-XA*B;
SL11=den\(XA*A-B);SL12=den\(X*(A-BA*B));clear den XA BA A B X
% Substrate connection in the common air reference. All are 2x2 mode blocks.
ratio=V0\Vs;As=II+ratio;Bs=II-ratio;rs=Bs/As;ts=2*(As\II);clear ratio V0 Vs As Bs
forward=(II-SL11*rs)\(SL12*inc);
trans=ts*forward;refl=SL11*inc+SL12*(rs*forward);clear SL11 SL12 forward rs ts
end
tx=trans(1:N,:);ty=trans(N+1:end,:);rx=refl(1:N,:);ry=refl(N+1:end,:);
tz=-(kx.*tx+ky.*ty)./kzs;rz=-(kx.*rx+ky.*ry)./kz0;
Tp=real(kzs).*(abs(tx).^2+abs(ty).^2+abs(tz).^2);Rp=real(kz0).*(abs(rx).^2+abs(ry).^2+abs(rz).^2);
selected=abs(mx)+abs(my)==1;
out=struct('halfOrder',M,'basisShape',basisShape,'periodNm',period,'harmonicCount',N,'matrixSize',2*N,'factorization',factorization,'layerSolver',layerSolver,'solveInfo',solveInfo,'frame',frameMeta,'lambdaNm',lambda,'mx',mx,'my',my,'tx',tx,'ty',ty,'rx',rx,'ry',ry,'TperMode',Tp,'RperMode',Rp,'T',sum(Tp,1),'R',sum(Rp,1),'selectedFour',sum(Tp(selected,:),1),'zero',Tp(zero,:),'runtimeSeconds',toc(started));
fprintf('RCWA_DONE M=%d elapsed=%.1fs T=[%.6f %.6f] R=[%.6f %.6f] selected=[%.6f %.6f]\n',M,out.runtimeSeconds,out.T(1:2),out.R(1:2),out.selectedFour(1:2));
end
function y=sincV(x)
y=ones(size(x));nz=abs(x)>1e-14;y(nz)=sin(pi*x(nz))./(pi*x(nz));
end

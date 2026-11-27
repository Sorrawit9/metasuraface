function [Cxx,Cxy,meta]=mpg_normal_projection(model,mx,my)
% Independent harmonic extension of boundary normals, periodic in x/y.
% Normal-vector Fourier factorization: Schuster et al., OE16,17295 (2008).
% Geometry remains analytic; this grid represents only the auxiliary frame.
persistent cacheKey cacheXX cacheXY cacheMeta
period=model.supercellNm;stepTarget=5;if isfield(model,'normalGridStepNm'),stepTarget=model.normalGridStepNm;end;ng=max(128,2*ceil(period/(2*stepTarget)));solver='jacobi';if isfield(model,'normalSolver'),solver=model.normalSolver;end;tolerance=1e-7;if isfield(model,'normalTolerance'),tolerance=model.normalTolerance;end;maxIterations=1600;if isfield(model,'normalMaxIterations'),maxIterations=model.normalMaxIterations;end;key=jsonencode(struct('period',period,'ng',ng,'solver',solver,'tolerance',tolerance,'maxIterations',maxIterations,'sites',model.sites));
if isempty(cacheKey)||~strcmp(cacheKey,key)
 step=period/ng;axis=((0:ng-1)+.5)*step;pin=false(ng);bx=zeros(ng);by=zeros(ng);
 for j=1:numel(model.sites)
  s=model.sites(j);rad=hypot(s.dxNm,s.dyNm)/2+2*step;ix=find(abs(axis-s.xNm)<rad);iy=find(abs(axis-s.yNm)<rad);[X,Y]=ndgrid(axis(ix)-s.xNm,axis(iy)-s.yNm);a=s.thetaDeg*pi/180;u=cos(a)*X+sin(a)*Y;v=-sin(a)*X+cos(a)*Y;
  du=abs(u)-s.dxNm/2;dv=abs(v)-s.dyNm/2;qu=max(du,0).*sign(u);qv=max(dv,0).*sign(v);len=hypot(qu,qv);distance=len+min(max(du,dv),0);nu=zeros(size(u));nv=nu;outside=len>1e-12;nu(outside)=qu(outside)./len(outside);nv(outside)=qv(outside)./len(outside);inside=~outside;useX=inside & du>=dv;useY=inside & ~useX;nu(useX)=sign(u(useX));nv(useY)=sign(v(useY));
  mask=abs(distance)<.8*step;px=cos(a)*nu-sin(a)*nv;py=sin(a)*nu+cos(a)*nv;sub=pin(ix,iy);sub(mask)=true;pin(ix,iy)=sub;sub=bx(ix,iy);sub(mask)=px(mask);bx(ix,iy)=sub;sub=by(ix,iy);sub(mask)=py(mask);by(ix,iy)=sub;
 end
 vx=bx;vy=by;res=Inf;iterations=0;solveMeta=struct('solver','jacobi');
 if strcmp(solver,'pcg')
  [vx,vy,solveMeta]=mpg_harmonic_frame(pin,bx,by,tolerance,maxIterations);res=[];iterations=max(solveMeta.iterations);
 else
 for k=1:maxIterations
  nx=.25*(circshift(vx,1,1)+circshift(vx,-1,1)+circshift(vx,1,2)+circshift(vx,-1,2));ny=.25*(circshift(vy,1,1)+circshift(vy,-1,1)+circshift(vy,1,2)+circshift(vy,-1,2));nx(pin)=bx(pin);ny(pin)=by(pin);
  if mod(k,100)==0,res=max(max(abs(nx-vx),[],'all'),max(abs(ny-vy),[],'all'));end
  vx=nx;vy=ny;iterations=k;if res<tolerance,break;end
 end
 end
 len=hypot(vx,vy);small=len<1e-13;vx(~small)=vx(~small)./len(~small);vy(~small)=vy(~small)./len(~small);vx(small)=1;vy(small)=0;
 cacheXX=ifft2(vx.^2);cacheXY=ifft2(vx.*vy);cacheKey=key;cacheMeta=struct('normalGrid',ng,'spacingNm',step,'harmonicExtensionIterations',iterations,'lastUpdateNorm',res,'frameSolve',solveMeta,'nearZeroFrameSamples',nnz(small),'pinnedBoundarySamples',nnz(pin));
end
dm=mx-mx.';dn=my-my.';ix=mod(dm,ng)+1;iy=mod(dn,ng)+1;index=sub2ind([ng,ng],ix,iy);phase=exp(1i*pi*(dm+dn)/ng);Cxx=cacheXX(index).*phase;Cxy=cacheXY(index).*phase;meta=cacheMeta;
assert(norm(Cxx-Cxx','fro')<1e-9*max(1,norm(Cxx,'fro')),'Normal frame Fourier Hermiticity');
end

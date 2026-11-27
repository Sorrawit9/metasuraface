function test_mpg_harmonic_frame
ng=32;pin=false(ng);pin([1,17],:)=true;bx=zeros(ng);bx(1,:)=1;bx(17,:)=-1;by=2*bx;
[vx,vy,meta]=mpg_harmonic_frame(pin,bx,by,1e-10,1000);
u=[1-2*(0:15)/16,-1+2*(0:15)/16].';expected=repmat(u,1,ng);
assert(max(abs(vx-expected),[],'all')<1e-8);assert(max(abs(vy-2*expected),[],'all')<1e-8);
assert(all(meta.flags==0)&&max(meta.relativeResidual)<1e-10);
ng=8;pin=false(ng);pin(sub2ind([ng,ng],[2,5,7,3],[3,7,2,6]))=true;bx=zeros(ng);by=bx;bx(pin)=[1,.3,-.4,.6];by(pin)=[-.2,.5,.7,-.1];
[vx,vy,meta]=mpg_harmonic_frame(pin,bx,by,1e-11,1000);t=spdiags([-ones(ng,1),2*ones(ng,1),-ones(ng,1)],-1:1,ng,ng);t(1,end)=-1;t(end,1)=-1;L=kron(speye(ng),t)+kron(t,speye(ng));free=~pin(:);
for pair={bx,by},known=pair{1};expected=known(:);expected(free)=-(L(free,free)\(L(free,pin(:))*known(pin)));if isequal(known,bx),actual=vx;else,actual=vy;end;assert(max(abs(actual(:)-expected))<1e-9);end
disp('PASS_FRAME_PCG: periodic discrete harmonic manufactured solution and both Dirichlet components');
disp('PASS_FRAME_PCG_2D: irregular pin mask and independent components match assembled direct solve');
end

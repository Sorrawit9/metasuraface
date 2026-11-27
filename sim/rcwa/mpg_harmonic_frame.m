function [vx,vy,meta]=mpg_harmonic_frame(pin,bx,by,tolerance,maxIterations)
% Exact Dirichlet elimination; periodic five-point Laplacian on free samples.
ng=size(pin,1);assert(size(pin,2)==ng && any(pin,'all'));free=~pin;diagonal=4*double(free)+double(pin);op=@(v)maskedL(v,ng,free,pin);pre=@(v)v./diagonal(:);fields={bx,by};solutions=cell(1,2);flags=zeros(1,2);relative=zeros(1,2);iters=zeros(1,2);explicit=zeros(1,2);
for c=1:2
 b=fields{c};rhs=free.*(circshift(b,1,1)+circshift(b,-1,1)+circshift(b,1,2)+circshift(b,-1,2));
 [u,flags(c),relative(c),iters(c)]=pcg(op,rhs(:),tolerance,maxIterations,pre);explicit(c)=norm(op(u)-rhs(:))/max(norm(rhs(:)),realmin);
 assert(flags(c)==0 && explicit(c)<=1.1*tolerance,'Auxiliary normal frame PCG did not converge');solutions{c}=free.*reshape(u,ng,ng)+b;
end
vx=solutions{1};vy=solutions{2};meta=struct('solver','pcg','flags',flags,'relativeResidual',relative,'explicitRelativeResidual',explicit,'iterations',iters,'tolerance',tolerance,'maximumIterations',maxIterations);
end
function result=maskedL(vector,ng,free,pin)
v=reshape(vector,ng,ng);w=free.*v;lap=4*w-circshift(w,1,1)-circshift(w,-1,1)-circshift(w,1,2)-circshift(w,-1,2);r=free.*lap+pin.*v;result=r(:);
end

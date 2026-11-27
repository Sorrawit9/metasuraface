function run_rcwa_v5
here=[fileparts(mfilename('fullpath')) '/'];root=[here '../../results/'];dir=[root 'v5-coupling-optimization/'];
maxNumCompThreads(8);job=jsondecode(fileread([dir 'rcwa-job.json']));
for c=1:numel(job.cases)
 spec=job.cases(c);model=jsondecode(fileread([root spec.model]));
 for M=job.halfOrders(:).'
  name=sprintf('rcwa-%s-m%d',spec.name,M);inputSignature=signature(model,M,here);if isfile([dir name '-summary.json']),previous=jsondecode(fileread([dir name '-summary.json']));assert(isfield(previous,'inputSignature')&&strcmp(previous.inputSignature,inputSignature),'Existing result signature differs or is legacy; use a new case label');fprintf('RCWA_ALREADY_SAVED %s\n',name);continue;end
  out=mpg_rcwa(model,M);allowedClosure=1e-7;if strcmp(out.factorization,'normal'),allowedClosure=.02;end;assert(max(abs(out.T+out.R-1))<allowedClosure,'RCWA energy consistency failed');
  save([dir name '-fields.mat'],'out');
  for s=0:3
   columns=[2,1,3,4];column=columns(s+1);ax=[0,1,1/sqrt(2),1/sqrt(2)];ay=[1,0,1/sqrt(2),1i/sqrt(2)];file=fopen([dir name '-s' num2str(s) '.csv'],'w');assert(file>0);cleanup=onCleanup(@()fclose(file));
   fprintf(file,'quantity,real,imag\n');fprintf(file,'basis,%d,0\n',s);put(file,'sourceIncidentEx',ax(s+1));put(file,'sourceIncidentEy',ay(s+1));
   for j=1:numel(out.mx)
    m=out.mx(j);n=out.my(j);
    if (m^2+n^2)<(1.4642*model.supercellNm/460.7)^2
     put(file,sprintf('T_%d_%d_Ex',m,n),out.tx(j,column));put(file,sprintf('T_%d_%d_Ey',m,n),out.ty(j,column));
    end
    if (m^2+n^2)<(model.supercellNm/460.7)^2
     ex=out.rx(j,column);ey=out.ry(j,column);if m==0&&n==0,ex=ex+ax(s+1);ey=ey+ay(s+1);end
     put(file,sprintf('S_%d_%d_Ex',m,n),ex);put(file,sprintf('S_%d_%d_Ey',m,n),ey);
    end
   end
   clear cleanup
  end
  summary=struct('name',name,'method','Vector RCWA with exact rectangle Fourier geometry; requires harmonic and auxiliary-frame convergence','factorization',out.factorization,'normalFrame',out.frame,'halfOrder',M,'harmonicCount',out.harmonicCount,'matrixSize',out.matrixSize,'periodNm',model.supercellNm,'inputOrder',{{'X','Y','D45','Cplus'}},'transmission',out.T,'reflection',out.R,'energyClosure',out.T+out.R,'selectedFour',out.selectedFour,'unpolarizedSelected',mean(out.selectedFour(1:2)),'zero',out.zero,'runtimeSeconds',out.runtimeSeconds,'lateralConvention','exp(-i G.r), positive Fourier coefficient kernel; time exp(+i omega t)','phaseReference','Unit input at pillar top, output at pillar/substrate interface. Channel powers and Stokes analyzers are reference-phase invariant.','limitation','Energy closure is an algebra/solver consistency test, not a harmonic-convergence or fabricated-device proof. Four source right-hand sides are solved together using the same Maxwell operator.');
  summary.basisShape=out.basisShape;summary.layerSolver=out.layerSolver;summary.modalSolve=out.solveInfo;summary.inputSignature=inputSignature;f=fopen([dir name '-summary.json'],'w');fprintf(f,'%s',jsonencode(summary,PrettyPrint=true));fclose(f);
 end
end
end
function put(file,label,z)
fprintf(file,'%s,%.17g,%.17g\n',label,real(z),imag(z));
end
function result=signature(model,M,solverDir)
text=[jsonencode(model),'|M=',num2str(M),'|',fileread([solverDir 'mpg_rcwa.m']),'|',fileread([solverDir 'mpg_normal_projection.m']),'|',fileread([solverDir 'mpg_harmonic_frame.m']),'|',fileread([solverDir 'run_rcwa_v5.m'])];md=java.security.MessageDigest.getInstance('SHA-256');md.update(unicode2native(text,'UTF-8'));result=lower(reshape(dec2hex(typecast(md.digest(),'uint8'),2).',1,[]));
end

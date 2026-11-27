function check_rcwa_unitcell
here=[fileparts(mfilename('fullpath')) '/'];root=[here '../../results/'];dir=[root 'v5-coupling-optimization/'];maxNumCompThreads(4);
site=struct('xNm',150,'yNm',150,'dxNm',225,'dyNm',90,'thetaDeg',0);model=struct('supercellNm',300,'sites',site);rows=readmatrix([root 'v3-fem-300nm/fresh-library-S.csv'],'NumHeaderLines',1);
y=rows(rows(:,1)==225 & rows(:,2)==90,:);x=rows(rows(:,1)==90 & rows(:,2)==225,:);expectedT=[x(9),y(9)];expectedS=[x(10)+1i*x(11),y(10)+1i*y(11)];results=struct([]);
for M=[3,5,7,9]
 r=mpg_rcwa(model,M);j=find(r.mx==0 & r.my==0);E=[r.tx(j,1),r.ty(j,2)];mappedS=-sqrt(1.4642)*E*exp(-1i*2*pi/460.7*(500+1.4642*600));
 trial=struct('halfOrder',M,'transmission',r.T(1:2),'referenceFEMTransmission',expectedT,'maximumPowerDifference',max(abs(r.T(1:2)-expectedT)),'complexPhaseDifferenceMagnitude',abs(mappedS-expectedS),'maximumComplexDifference',max(abs(mappedS-expectedS)));if isempty(results),results=trial;else,results(end+1)=trial;end %#ok<AGROW>
 fprintf('UNIT_CELL M=%d maxPowerError=%.6g maxComplexError=%.6g\n',M,results(end).maximumPowerDifference,results(end).maximumComplexDifference);
end
f=fopen([dir 'rcwa-unitcell-crosscheck.json'],'w');fprintf(f,'%s',jsonencode(results,PrettyPrint=true));fclose(f);
end

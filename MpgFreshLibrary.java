import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgFreshLibrary {
 public static Model run()throws Exception{
  String folder="C:/Users/User/Downloads/mpg-design/";Path out=Path.of(folder+"v3-fem-300nm");Files.createDirectories(out);
  Model m=ModelUtil.load("FreshLibrary",folder+"v2-library-fit/unit-cell-solved.mph");
  m.label("Fresh FEM pillar library at 460.7 nm, pitch 300 nm, semi-infinite silica");
  m.param().set("p","300[nm]");m.study("std1").feature("wave").set("plist","460.7[nm]");
  m.component("comp1").physics("ewfd").feature("ps1").set("LinearPol","S");
  // Remove obsolete diffraction-order ports after changing pitch below the substrate cutoff.
  for(String port:m.component("comp1").physics("ewfd").feature("ps1").feature().tags()){
   if(port.startsWith("pport"))for(String child:m.component("comp1").physics("ewfd").feature("ps1").feature(port).feature().tags()){
    String type=m.component("comp1").physics("ewfd").feature("ps1").feature(port).feature(child).getType();
    if(type.equals("DiffractionOrder"))m.component("comp1").physics("ewfd").feature("ps1").feature(port).feature().remove(child);
   }
  }
  m.result().numerical().create("complexS","EvalGlobal");m.result().numerical("complexS").set("expr",new String[]{"ewfd.S21"});
  Path file=out.resolve("fresh-library-S.csv");
  String header="dx_nm,dy_nm,pitch_nm,height_nm,wavelength_nm,n_tio2,n_silica,Rtotal,Ttotal,S21_re,S21_im,energy_sum\n";
  if(!Files.exists(file))Files.writeString(file,header);
  Set<String> completed=new HashSet<>();for(String line:Files.readAllLines(file)){String[] cols=line.split(",");if(cols.length>1)completed.add(cols[0]+","+cols[1]);}
  int done=0;
  for(int dx=90;dx<=225;dx+=15)for(int dy=90;dy<=225;dy+=15){
   if(Math.hypot(dx,dy)>260.00001)continue;if(completed.contains(dx+","+dy)){done++;continue;}
   m.param().set("dx",dx+"[nm]");m.param().set("dy",dy+"[nm]");m.component("comp1").geom("geom1").run();
   m.mesh().clearMeshes();m.component("comp1").mesh("mesh1").autoMeshSize(4);m.component("comp1").mesh("mesh1").run();m.study("std1").run();
   double[][] power=m.result().numerical("gev1").getReal();double re=m.result().numerical("complexS").getReal()[0][0],im=m.result().numerical("complexS").getImag()[0][0];
   double r=power[0][0],t=power[1][0],energy=power[2][0];
   if(Math.abs(energy-1)>1e-3)throw new RuntimeException("Energy check failed at "+dx+","+dy+": "+energy);
   if(Math.abs(re*re+im*im-t)>1e-3)throw new RuntimeException("Zero-order power does not equal total transmission at "+dx+","+dy+": "+(re*re+im*im)+" vs "+t);
   String line=dx+","+dy+",300,600,460.7,2.483,1.4642,"+r+","+t+","+re+","+im+","+energy+"\n";
   Files.writeString(file,line,StandardOpenOption.APPEND);done++;System.out.println("FRESH_LIBRARY_COMPLETED="+done+" CASE="+dx+","+dy+" T="+t);
  }
  m.save(out.resolve("fresh-library-last-case.mph").toString());System.out.println("FRESH_LIBRARY_FINISHED="+done);return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

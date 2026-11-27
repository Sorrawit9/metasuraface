import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
public class MpgUnitReferenceV5 {
 public static Model run()throws Exception{
  String root="C:/Users/User/Downloads/mpg-design/",out=root+"v5-coupling-optimization/";Model m=ModelUtil.load("UnitReferenceV5",root+"v3-fem-300nm/fresh-library-last-case.mph");m.study("std1").feature("wave").set("plist","460.7[nm]");m.component("comp1").physics("ewfd").feature("ps1").set("LinearPol","S");
  StringBuilder csv=new StringBuilder("dx_nm,dy_nm,mesh_level,R,T,S21_re,S21_im\n");
  for(int[] shape:new int[][]{{225,90},{90,225}})for(int level:new int[]{2,1}){
   m.param().set("dx",shape[0]+"[nm]");m.param().set("dy",shape[1]+"[nm]");m.component("comp1").geom("geom1").run();m.mesh().clearMeshes();m.component("comp1").mesh("mesh1").autoMeshSize(level);m.component("comp1").mesh("mesh1").run();m.study("std1").run();double[][] pow=m.result().numerical("gev1").getReal();double re=m.result().numerical("complexS").getReal()[0][0],im=m.result().numerical("complexS").getImag()[0][0];csv.append(shape[0]).append(',').append(shape[1]).append(',').append(level).append(',').append(pow[0][0]).append(',').append(pow[1][0]).append(',').append(re).append(',').append(im).append('\n');Files.writeString(Path.of(out+"unit-reference-finer.csv"),csv.toString());System.out.println("UNIT_REFERENCE="+shape[0]+","+shape[1]+" level="+level+" T="+pow[1][0]);
  }
  m.save(out+"unit-reference-finer-last.mph");return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

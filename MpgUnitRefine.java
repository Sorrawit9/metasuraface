import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgUnitRefine {
 public static Model run()throws Exception{
  String dir="C:/Users/User/Downloads/mpg-design/v2-library-fit/";
  Model m=ModelUtil.load("MpgRefined",dir+"unit-cell-solved.mph");
  StringBuilder text=new StringBuilder("Independent repeated-pillar check. Semi-infinite silica exit, constant indices. NOT full metasurface validation.\n");
  for(int level:new int[]{3,2}){
   m.mesh().clearMeshes();m.component("comp1").mesh("mesh1").autoMeshSize(level);m.component("comp1").mesh("mesh1").run();m.study("std1").run();
   double[][] p=m.result().numerical("gev1").getReal();text.append("Mesh setting ").append(level).append(": ").append(Arrays.deepToString(p)).append("\n");System.out.println("MESH_"+level+"_POWERS="+Arrays.deepToString(p));
   Files.writeString(Path.of(dir+"unit-cell-mesh-convergence.txt"),text.toString());
  }
  m.save(dir+"unit-cell-fine-S-solved.mph");
  System.out.println("POLARIZATION_OPTIONS="+Arrays.toString(m.component("comp1").physics("ewfd").feature("ps1").getAllowedPropertyValues("Polarization")));
  System.out.println("LINEAR_POL_OPTIONS="+Arrays.toString(m.component("comp1").physics("ewfd").feature("ps1").getAllowedPropertyValues("LinearPol")));
  m.component("comp1").physics("ewfd").feature("ps1").set("LinearPol","P");m.study("std1").run();
  text.append("Mesh setting 2, P polarization: ").append(Arrays.deepToString(m.result().numerical("gev1").getReal())).append("\n");
  try{m.result().numerical().create("sparam","EvalGlobal");m.result().numerical("sparam").set("expr",new String[]{"ewfd.S21"});text.append("S21 real ").append(Arrays.deepToString(m.result().numerical("sparam").getReal())).append(" imaginary ").append(Arrays.deepToString(m.result().numerical("sparam").getImag())).append("\n");}catch(Exception e){text.append("S21 expression unavailable: ").append(e.getMessage()).append("\n");}
  Files.writeString(Path.of(dir+"unit-cell-mesh-convergence.txt"),text.toString());m.save(dir+"unit-cell-fine-P-solved.mph");return m;
 }
 public static void main(String[] args)throws Exception {run();}
}

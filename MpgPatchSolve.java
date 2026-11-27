import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgPatchSolve {
 public static Model run()throws Exception{
  String dir="C:/Users/User/Downloads/mpg-design/v4-full-wave/";Model m=ModelUtil.load("PatchSolve",dir+"supercell-4-pillars-UNSOLVED.mph");
  m.label("Mixed four-pillar periodic benchmark, quadratic FEM, not the full device");
  m.component("comp1").physics("ewfd").feature("ps1").set("DiffractionOrderSpecification","FromCurrentParameters");m.component("comp1").physics("ewfd").feature("ps1").runCommand("addDiffractionOrders");
  m.component("comp1").mesh("mesh1").autoMeshSize(4);m.component("comp1").mesh("mesh1").run();m.study("std1").createAutoSequences("all");
  m.sol("sol1").feature("s1").feature("d1").set("linsolver","pardiso");m.sol("sol1").feature("s1").feature("d1").set("ooc","on");m.sol("sol1").feature("s1").feature("d1").set("oocmemory",4000);m.sol("sol1").feature("s1").feature("fc1").set("linsolver","d1");
  m.sol("sol1").runAll();m.save(dir+"patch-2x2-quadratic-S-solved.mph");
  m.result().numerical().create("gev","EvalGlobal");m.result().numerical("gev").set("expr",new String[]{"ewfd.Rtotal","ewfd.Ttotal","ewfd.Rtotal+ewfd.Ttotal","ewfd.Torder_0_0","ewfd.Torder_0_0_orth","ewfd.S21"});
  String report="Expressions Rtotal,Ttotal,R+T,T00_co,T00_orth,S21.\nReal="+Arrays.deepToString(m.result().numerical("gev").getReal())+"\nImag="+Arrays.deepToString(m.result().numerical("gev").getImag());
  Files.writeString(Path.of(dir+"patch-2x2-quadratic-S-results.txt"),report);System.out.println(report);return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

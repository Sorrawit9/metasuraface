import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgPatchRefine {
 public static Model run()throws Exception{
  String dir="C:/Users/User/Downloads/mpg-design/v4-full-wave/";Model m=ModelUtil.load("PatchRefine",dir+"patch-2x2-quadratic-S-solved.mph");
  m.mesh().clearMeshes();m.component("comp1").mesh("mesh1").autoMeshSize(3);m.component("comp1").mesh("mesh1").run();m.sol("sol1").runAll();m.save(dir+"patch-2x2-finer-S-solved.mph");
  m.result().numerical().create("refineEval","EvalGlobal");m.result().numerical("refineEval").set("expr",new String[]{"ewfd.Rtotal","ewfd.Ttotal","ewfd.Rtotal+ewfd.Ttotal","ewfd.Torder_0_0","ewfd.Torder_0_0_orth","ewfd.S21"});
  String report="Same mixed four-pillar benchmark, quadratic FEM mesh setting3.\nReal="+Arrays.deepToString(m.result().numerical("refineEval").getReal())+"\nImag="+Arrays.deepToString(m.result().numerical("refineEval").getImag());Files.writeString(Path.of(dir+"patch-2x2-finer-S-results.txt"),report);System.out.println(report);return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

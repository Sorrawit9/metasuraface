import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgPatchControl {
 public static Model run()throws Exception{
  String dir="C:/Users/User/Downloads/mpg-design/v4-full-wave/";Model m=ModelUtil.load("PatchControl",dir+"patch-2x2-quadratic-S-solved.mph");
  for(int i=1;i<=4;i++){
   double x=((i-1)%2+.5)*300,y=((i-1)/2+.5)*300;
   m.component("comp1").geom("geom1").feature("pillar"+i).set("size",new double[]{225,90,600});m.component("comp1").geom("geom1").feature("pillar"+i).set("pos",new double[]{x-112.5,y-45,0});m.component("comp1").geom("geom1").feature("rot"+i).set("rot",0);
  }
  m.component("comp1").geom("geom1").run();m.mesh().clearMeshes();m.component("comp1").mesh("mesh1").autoMeshSize(4);m.component("comp1").mesh("mesh1").run();m.sol("sol1").runAll();
  m.save(dir+"patch-identical-control-solved.mph");
  m.result().numerical().create("gev","EvalGlobal");m.result().numerical("gev").set("expr",new String[]{"ewfd.Rtotal","ewfd.Ttotal","ewfd.Rtotal+ewfd.Ttotal","ewfd.Torder_0_0","ewfd.Torder_0_0_orth","ewfd.S21"});
  String report="225x90nm pillars, theta0, 2x2 repeat of a 300nm lattice.\nReal="+Arrays.deepToString(m.result().numerical("gev").getReal())+"\nImag="+Arrays.deepToString(m.result().numerical("gev").getImag());Files.writeString(Path.of(dir+"patch-identical-control-results.txt"),report);System.out.println(report);return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

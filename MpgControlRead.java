import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgControlRead {
 public static Model run()throws Exception{
  String dir="C:/Users/User/Downloads/mpg-design/v4-full-wave/";Model m=ModelUtil.load("ControlRead",dir+"patch-identical-control-solved.mph");
  m.result().numerical().create("gev","EvalGlobal");m.result().numerical("gev").set("expr",new String[]{"ewfd.Rtotal","ewfd.Ttotal","ewfd.Rtotal+ewfd.Ttotal","ewfd.Torder_0_0","ewfd.Torder_0_0_orth","ewfd.S21"});
  String report="225x90nm pillars, theta0, 2x2 repeat of a 300nm lattice.\nReal="+Arrays.deepToString(m.result().numerical("gev").getReal())+"\nImag="+Arrays.deepToString(m.result().numerical("gev").getImag());Files.writeString(Path.of(dir+"patch-identical-control-results.txt"),report);System.out.println(report);return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

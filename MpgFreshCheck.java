import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgFreshCheck {
 public static Model run()throws Exception {
  String dir="C:/Users/User/Downloads/mpg-design/";Model m=ModelUtil.load("FreshCheck",dir+"v2-library-fit/unit-cell-solved.mph");
  m.param().set("p","300[nm]");m.param().set("dx","90[nm]");m.param().set("dy","105[nm]");m.study("std1").feature("wave").set("plist","460.7[nm]");
  for(String p:m.component("comp1").physics("ewfd").feature("ps1").feature().tags())if(p.startsWith("pport"))for(String c:m.component("comp1").physics("ewfd").feature("ps1").feature(p).feature().tags())if(m.component("comp1").physics("ewfd").feature("ps1").feature(p).feature(c).getType().equals("DiffractionOrder"))m.component("comp1").physics("ewfd").feature("ps1").feature(p).feature().remove(c);
  System.out.println("INPUT_TYPE="+m.component("comp1").physics("ewfd").feature("ps1").getString("InputType"));
  m.component("comp1").physics("ewfd").feature("ps1").set("Polarization","UserDefined");m.component("comp1").physics("ewfd").feature("ps1").set("Eampl",new String[]{"0","1","0"});
  m.component("comp1").geom("geom1").run();m.mesh().clearMeshes();m.component("comp1").mesh("mesh1").run();m.study("std1").run();
  m.result().numerical().create("sg","EvalGlobal");m.result().numerical("sg").set("expr",new String[]{"ewfd.S21","ewfd.Ttotal"});
  String result="User-defined Ey, dx90 dy105 p300 lambda460.7. Real "+Arrays.deepToString(m.result().numerical("sg").getReal())+" imaginary "+Arrays.deepToString(m.result().numerical("sg").getImag());Files.writeString(Path.of(dir+"v3-fem-300nm/global-y-check.txt"),result);System.out.println(result);return m;
 }
 public static void main(String[] args)throws Exception {run();}
}

import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgPatchIterative {
 public static Model run()throws Exception{
  String dir="C:/Users/User/Downloads/mpg-design/v4-full-wave/";Model m=ModelUtil.load("PatchIterative",dir+"pml-mixed-check-solved.mph");
  System.out.println("MG_TYPE="+m.sol("sol1").feature("s1").feature("i1").feature("mg1").getString("prefun"));System.out.println("MG_GENERATION="+m.sol("sol1").feature("s1").feature("i1").feature("mg1").getString("mcasegen"));
  m.sol("sol1").feature("s1").feature("i1").set("linsolver","gmres");m.sol("sol1").feature("s1").feature("i1").set("itrestart",30);m.sol("sol1").feature("s1").feature("i1").set("maxlinit",500);m.sol("sol1").feature("s1").feature("i1").feature("mg1").active(true);m.sol("sol1").feature("s1").feature("fc1").set("linsolver","i1");m.sol("sol1").feature("s1").set("stol",1e-6);
  m.sol("sol1").runAll();m.result().numerical().create("iterEval","EvalGlobal");m.result().numerical("iterEval").set("expr",new String[]{"comp1.intOut(comp1.ewfd.Ex)/Pxy^2","comp1.intOut(comp1.ewfd.Ey)/Pxy^2"});
  String text="Real="+Arrays.deepToString(m.result().numerical("iterEval").getReal())+"\nImag="+Arrays.deepToString(m.result().numerical("iterEval").getImag());Files.writeString(Path.of(dir+"patch-iterative-check.txt"),text);System.out.println(text);m.save(dir+"patch-iterative-solved.mph");return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

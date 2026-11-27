import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgFullSolve {
 public static Model run()throws Exception{
  String dir="C:/Users/User/Downloads/mpg-design/v4-full-wave/";Model m=ModelUtil.load("FullSolve",dir+"full-pilot-meshed-UNSOLVED.mph");
  m.sol("sol1").feature("s1").feature("d1").set("linsolver","pardiso");
  m.sol("sol1").feature("s1").feature("d1").set("ooc","on");
  m.sol("sol1").feature("s1").feature("d1").set("oocmemory",6000);
  m.sol("sol1").feature("s1").feature("d1").set("usetotmemory",.3);
  m.sol("sol1").feature("s1").feature("d1").set("minicmemory",1024);
  m.sol("sol1").feature("s1").feature("fc1").set("linsolver","d1");
  m.save(dir+"full-pilot-S-configured.mph");
  System.out.println("START_FULL_MATCHED_MESH_SOLVE_PARDISO_OUT_OF_CORE");
  m.sol("sol1").runAll();
  m.save(dir+"full-pilot-S-solved.mph");
  m.result().numerical().create("fullEval","EvalGlobal");
  StringBuilder text=new StringBuilder("expression,real,imaginary,status\n");
  String[] expressions={"ewfd.Rtotal","ewfd.Ttotal","ewfd.Rtotal+ewfd.Ttotal","ewfd.S21","ewfd.Torder_0_0","ewfd.Torder_0_0_orth","ewfd.Torder_0_1","ewfd.Torder_0_1_ip","ewfd.Torder_0_1_op","ewfd.Torder_1_0","ewfd.Torder_1_0_ip","ewfd.Torder_1_0_op","ewfd.Torder_0_n1","ewfd.Torder_0_n1_ip","ewfd.Torder_0_n1_op","ewfd.Torder_n1_0","ewfd.Torder_n1_0_ip","ewfd.Torder_n1_0_op"};
  for(String expr:expressions){try{m.result().numerical("fullEval").set("expr",new String[]{expr});double re=m.result().numerical("fullEval").getReal()[0][0],im=m.result().numerical("fullEval").getImag()[0][0];text.append(expr).append(',').append(re).append(',').append(im).append(",OK\n");System.out.println("FULL_RESULT="+expr+":"+re+","+im);}catch(Exception e){text.append(expr).append(",,,UNAVAILABLE\n");}}
  Files.writeString(Path.of(dir+"full-pilot-S-results.csv"),text.toString());return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

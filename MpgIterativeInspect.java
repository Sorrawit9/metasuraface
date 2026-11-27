import com.comsol.model.*;
import com.comsol.model.util.*;
import java.util.*;
public class MpgIterativeInspect {
 public static Model run()throws Exception{
  Model m=ModelUtil.load("IterativeInspect","C:/Users/User/Downloads/mpg-design/v4-full-wave/pml-full-y-coarse-configured.mph");
  for(String tag:m.sol("sol1").feature("s1").feature().tags())if(tag.equals("i1")){
   System.out.println("ITERATIVE_CHILDREN="+Arrays.toString(m.sol("sol1").feature("s1").feature(tag).feature().tags()));
   for(String c:m.sol("sol1").feature("s1").feature(tag).feature().tags()){System.out.println("PRECOND="+c+":"+m.sol("sol1").feature("s1").feature(tag).feature(c).getType());System.out.println("PRECOND_PROPERTIES="+Arrays.toString(m.sol("sol1").feature("s1").feature(tag).feature(c).properties()));for(String c2:m.sol("sol1").feature("s1").feature(tag).feature(c).feature().tags())System.out.println("SUB_PRECOND="+c2+":"+m.sol("sol1").feature("s1").feature(tag).feature(c).feature(c2).getType());}
  }
  return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

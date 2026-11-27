import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgFullInspect {
 public static Model run()throws Exception{
  String dir="C:/Users/User/Downloads/mpg-design/v4-full-wave/";Model m=ModelUtil.load("FullInspect",dir+"full-pilot-meshed-UNSOLVED.mph");
  m.sol("sol1").runFromTo("st1","v1");System.out.println("FULL_MODEL_SIZE="+Arrays.toString(m.sol("sol1").getSize()));
  for(String tag:m.sol("sol1").feature().tags()){
   System.out.println("SOLVER="+tag+":"+m.sol("sol1").feature(tag).getType());
   for(String child:m.sol("sol1").feature(tag).feature().tags()){
    System.out.println("CHILD="+child+":"+m.sol("sol1").feature(tag).feature(child).getType());
    for(String key:m.sol("sol1").feature(tag).feature(child).properties())if(key.toLowerCase().matches(".*(memory|ooc|pardiso|solver|lufactor).*") ){
     try{System.out.println("PROP="+child+":"+key+"="+m.sol("sol1").feature(tag).feature(child).getString(key)+" OPTIONS="+Arrays.toString(m.sol("sol1").feature(tag).feature(child).getAllowedPropertyValues(key)));}catch(Exception e){System.out.println("PROP_ARRAY="+key);}
    }
   }
  }
  Files.writeString(Path.of(dir+"full-model-size.txt"),Arrays.toString(m.sol("sol1").getSize()));m.save(dir+"full-pilot-compiled-UNSOLVED.mph");return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgRoughSolve {
 public static Model run()throws Exception{
  String dir="C:/Users/User/Downloads/mpg-design/v4-full-wave/",name="pml-full-y-rough";Model m=ModelUtil.load("RoughSolve",dir+name+"-configured.mph");
  m.sol("sol1").feature("s1").feature("d1").set("ooc","on");m.sol("sol1").feature("s1").feature("d1").set("oocmemory",1500);m.sol("sol1").feature("s1").feature("d1").set("usetotmemory",.1);m.sol("sol1").feature("s1").feature("fc1").set("linsolver","d1");
  m.sol("sol1").runAll();m.save(dir+name+"-solved.mph");Files.writeString(Path.of(dir+name+"-size.txt"),Arrays.toString(m.sol("sol1").getSize()));
  m.result().numerical().create("out","EvalGlobal");ArrayList<String> labels=new ArrayList<>(),exprs=new ArrayList<>();labels.add("rawFluxT");exprs.add("-comp1.intOut(comp1.ewfd.Poavz)/Pincident");double radius=1.4642*3600/460.7;int limit=(int)Math.ceil(radius);
  for(int mx=-limit;mx<=limit;mx++)for(int ny=-limit;ny<=limit;ny++)if(mx*mx+ny*ny<radius*radius)for(String component:new String[]{"Ex","Ey"}){labels.add("F_"+mx+"_"+ny+"_"+component);exprs.add("comp1.intOut(comp1.ewfd."+component+"*exp(2*pi*i*("+mx+"*x/Pxy+"+ny+"*y/Pxy)))/Pxy^2");}
  m.result().numerical("out").set("expr",exprs.toArray(new String[0]));double[][] re=m.result().numerical("out").getReal(),im=m.result().numerical("out").getImag();StringBuilder csv=new StringBuilder("quantity,real,imag\n");for(int i=0;i<labels.size();i++)csv.append(labels.get(i)).append(',').append(re[i][0]).append(',').append(im[i][0]).append('\n');Files.writeString(Path.of(dir+name+"-results.csv"),csv.toString());System.out.println("ROUGH_FULL_RESULT_SAVED: "+Arrays.toString(m.sol("sol1").getSize()));return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

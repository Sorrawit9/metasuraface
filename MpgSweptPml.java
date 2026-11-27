import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgSweptPml {
 static void box(Model m,String tag,int dim,String xmin,String xmax,String ymin,String ymax,String zmin,String zmax){
  m.component("comp1").selection().create(tag,"Box");m.component("comp1").selection(tag).set("entitydim",dim);m.component("comp1").selection(tag).set("condition","inside");String[] k={"xmin","xmax","ymin","ymax","zmin","zmax"},v={xmin,xmax,ymin,ymax,zmin,zmax};for(int i=0;i<6;i++)m.component("comp1").selection(tag).set(k[i],v[i]);
 }
 public static Model run()throws Exception{
  String root="C:/Users/User/Downloads/mpg-design/",out=root+"v5-coupling-optimization/";Properties p=new Properties();try(var reader=Files.newBufferedReader(Path.of(out+"mesh-job.properties"))){p.load(reader);}String name=p.getProperty("name");Model m=ModelUtil.load("Swept",root+p.getProperty("model"));
  for(String t:m.component("comp1").mesh("mesh1").feature().tags())if(!t.equals("size")&&!t.equals("tiSize"))m.component("comp1").mesh("mesh1").feature().remove(t);
  m.component("comp1").mesh("mesh1").feature("size").set("hmax",p.getProperty("global","160")+"[nm]");m.component("comp1").mesh("mesh1").feature("tiSize").set("hmax",p.getProperty("ti","80")+"[nm]");
  for(String axis:new String[]{"x","y"})for(String side:new String[]{"m","p"}){
   String tag="phys"+axis+side,val=side.equals("m")?"0[nm]":"Pxy";
   box(m,tag,2,axis.equals("x")?val+"-0.1[nm]":"-1[nm]",axis.equals("x")?val+"+0.1[nm]":"Pxy+1[nm]",axis.equals("y")?val+"-0.1[nm]":"-1[nm]",axis.equals("y")?val+"+0.1[nm]":"Pxy+1[nm]","-900.1[nm]","1500.1[nm]");
  }
  box(m,"topInner",2,"-1[nm]","Pxy+1[nm]","-1[nm]","Pxy+1[nm]","1499.9[nm]","1500.1[nm]");box(m,"botInner",2,"-1[nm]","Pxy+1[nm]","-1[nm]","Pxy+1[nm]","-900.1[nm]","-899.9[nm]");
  int[] a=m.component("comp1").selection("physxm").entities(),b=m.component("comp1").selection("physym").entities(),both=new int[a.length+b.length];System.arraycopy(a,0,both,0,a.length);System.arraycopy(b,0,both,a.length,b.length);
  m.component("comp1").mesh("mesh1").create("physWalls","FreeTri");m.component("comp1").mesh("mesh1").feature("physWalls").selection().geom("geom1",2);m.component("comp1").mesh("mesh1").feature("physWalls").selection().set(both);
  for(String axis:new String[]{"x","y"}){String tag="physCopy"+axis;m.component("comp1").mesh("mesh1").create(tag,"CopyFace");m.component("comp1").mesh("mesh1").feature(tag).selection("source").named("phys"+axis+"m");m.component("comp1").mesh("mesh1").feature(tag).selection("destination").named("phys"+axis+"p");}
  Set<Integer> pml=new HashSet<>();for(String t:new String[]{"pmlTop","pmlBot"})for(int d:m.component("comp1").selection(t).entities())pml.add(d);ArrayList<Integer> physical=new ArrayList<>();for(int d=1;d<=m.component("comp1").geom("geom1").getNDomains();d++)if(!pml.contains(d))physical.add(d);
  m.component("comp1").mesh("mesh1").create("physTet","FreeTet");m.component("comp1").mesh("mesh1").feature("physTet").selection().geom("geom1",3);m.component("comp1").mesh("mesh1").feature("physTet").selection().set(physical.stream().mapToInt(i->i).toArray());
  for(String side:new String[]{"Top","Bot"}){String tag="sweep"+side;m.component("comp1").mesh("mesh1").create(tag,"Sweep");m.component("comp1").mesh("mesh1").feature(tag).selection().named("pml"+side);m.component("comp1").mesh("mesh1").feature(tag).selection("sourceface").named(side.equals("Top")?"topInner":"botInner");m.component("comp1").mesh("mesh1").feature(tag).set("element","prism");m.component("comp1").mesh("mesh1").feature(tag).create("layers","Distribution");m.component("comp1").mesh("mesh1").feature(tag).feature("layers").set("numelem",Integer.parseInt(p.getProperty("layers","8")));}
  m.component("comp1").mesh("mesh1").run();m.save(out+name+"-configured.mph");m.sol("sol1").runFromTo("st1","v1");Files.writeString(Path.of(out+name+"-size.txt"),Arrays.toString(m.sol("sol1").getSize()));
  System.out.println("SWEPT_PML_CONFIGURED="+name+" DOF="+Arrays.toString(m.sol("sol1").getSize()));for(String tag:new String[]{"pmlTop","pmlBot"})System.out.println(tag+" stretching="+m.component("comp1").coordSystem(tag).getString("stretchingType")+" factor="+m.component("comp1").coordSystem(tag).getString("PMLfactor"));return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

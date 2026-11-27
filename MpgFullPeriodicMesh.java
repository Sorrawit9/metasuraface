import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgFullPeriodicMesh {
 static void wall(Model m,String tag,String axis,String coordinate){
  m.component("comp1").selection().create(tag,"Box");m.component("comp1").selection(tag).set("entitydim",2);m.component("comp1").selection(tag).set("condition","inside");
  m.component("comp1").selection(tag).set("xmin","-1[nm]");m.component("comp1").selection(tag).set("xmax","3601[nm]");m.component("comp1").selection(tag).set("ymin","-1[nm]");m.component("comp1").selection(tag).set("ymax","3601[nm]");m.component("comp1").selection(tag).set("zmin","-601[nm]");m.component("comp1").selection(tag).set("zmax","1101[nm]");
  m.component("comp1").selection(tag).set(axis+"min",coordinate+"-0.1[nm]");m.component("comp1").selection(tag).set(axis+"max",coordinate+"+0.1[nm]");
 }
 public static Model run()throws Exception{
  String dir="C:/Users/User/Downloads/mpg-design/v4-full-wave/";Model m=ModelUtil.load("PeriodicMesh",dir+"full-pilot-meshed-UNSOLVED.mph");
  wall(m,"xm","x","0[nm]");wall(m,"xp","x","3600[nm]");wall(m,"ym","y","0[nm]");wall(m,"yp","y","3600[nm]");
  for(String tag:new String[]{"xm","xp","ym","yp"})System.out.println("WALL="+tag+":"+Arrays.toString(m.component("comp1").selection(tag).entities()));
  m.mesh().clearMeshes();if(Arrays.asList(m.component("comp1").mesh("mesh1").feature().tags()).contains("ftet1"))m.component("comp1").mesh("mesh1").feature().remove("ftet1");
  m.component("comp1").mesh("mesh1").create("ftriWalls","FreeTri");m.component("comp1").mesh("mesh1").feature("ftriWalls").selection().geom("geom1",2);
  int[] xm=m.component("comp1").selection("xm").entities(),ym=m.component("comp1").selection("ym").entities(),source=new int[xm.length+ym.length];System.arraycopy(xm,0,source,0,xm.length);System.arraycopy(ym,0,source,xm.length,ym.length);m.component("comp1").mesh("mesh1").feature("ftriWalls").selection().set(source);
  for(String axis:new String[]{"x","y"}){String tag="copy"+axis;m.component("comp1").mesh("mesh1").create(tag,"CopyFace");m.component("comp1").mesh("mesh1").feature(tag).selection("source").named(axis+"m");m.component("comp1").mesh("mesh1").feature(tag).selection("destination").named(axis+"p");}
  m.component("comp1").mesh("mesh1").create("ftet1","FreeTet");m.component("comp1").mesh("mesh1").run();
  m.save(dir+"full-pilot-meshed-UNSOLVED.mph");System.out.println("MATCHED_PERIODIC_MESH_SAVED");return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

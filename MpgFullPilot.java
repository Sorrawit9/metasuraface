import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgFullPilot {
 public static Model run()throws Exception{
  String root="C:/Users/User/Downloads/mpg-design/";Path dir=Path.of(root+"v4-full-wave");Files.createDirectories(dir);
  Model m=ModelUtil.load("FullPilot",root+"v3-fem-300nm/supercell-144-pillars-UNSOLVED.mph");
  m.label("V4 FULL 144-pillar coarse first-order FEM pilot; convergence pending");
  System.out.println("SHAPE_PROPERTIES="+Arrays.toString(m.component("comp1").physics("ewfd").prop("ShapeProperty").properties()));
  m.component("comp1").physics("ewfd").prop("ShapeProperty").set("order_electricfield",1);
  m.component("comp1").physics("ewfd").feature("ps1").set("DiffractionOrderSpecification","FromCurrentParameters");
  m.component("comp1").physics("ewfd").feature("ps1").runCommand("addDiffractionOrders");
  System.out.println("PERIODIC_SUBFEATURES="+Arrays.toString(m.component("comp1").physics("ewfd").feature("ps1").feature().tags()));
  for(String port:m.component("comp1").physics("ewfd").feature("ps1").feature().tags())if(port.startsWith("pport"))System.out.println("PORT_"+port+"_CHILDREN="+m.component("comp1").physics("ewfd").feature("ps1").feature(port).feature().size());
  m.component("comp1").mesh("mesh1").automatic(false);
  for(String tag:m.component("comp1").mesh("mesh1").feature().tags())if(!tag.equals("size"))m.component("comp1").mesh("mesh1").feature().remove(tag);
  m.component("comp1").mesh("mesh1").feature("size").set("custom",true);m.component("comp1").mesh("mesh1").feature("size").set("hmax","110[nm]");m.component("comp1").mesh("mesh1").feature("size").set("hmin","20[nm]");
  m.component("comp1").mesh("mesh1").create("sizeTi","Size");m.component("comp1").mesh("mesh1").feature("sizeTi").selection().geom("geom1",3);m.component("comp1").mesh("mesh1").feature("sizeTi").selection().named("pillardom");m.component("comp1").mesh("mesh1").feature("sizeTi").set("custom",true);m.component("comp1").mesh("mesh1").feature("sizeTi").set("hmax","55[nm]");m.component("comp1").mesh("mesh1").feature("sizeTi").set("hmin","15[nm]");
  m.component("comp1").mesh("mesh1").create("ftet1","FreeTet");m.component("comp1").mesh("mesh1").run();
  m.study("std1").createAutoSequences("all");
  System.out.println("SOLVER_STEPS="+Arrays.toString(m.sol("sol1").feature().tags()));
  m.save(dir.resolve("full-pilot-meshed-UNSOLVED.mph").toString());
  System.out.println("FULL_PILOT_MESH_READY");
  return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

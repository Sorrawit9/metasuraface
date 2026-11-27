import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgUnitCell {
 static final String DIR="C:/Users/User/Downloads/mpg-design/v2-library-fit/";
 static void box(Model m,String tag,int dim,String xmin,String xmax,String ymin,String ymax,String zmin,String zmax){
  m.component("comp1").selection().create(tag,"Box");
  m.component("comp1").selection(tag).set("entitydim",dim);
  m.component("comp1").selection(tag).set("condition","inside");
  String[] keys={"xmin","xmax","ymin","ymax","zmin","zmax"},values={xmin,xmax,ymin,ymax,zmin,zmax};
  for(int i=0;i<6;i++)m.component("comp1").selection(tag).set(keys[i],values[i]);
 }
 static void material(Model m,String tag,int[] domains,String n){
  m.component("comp1").material().create(tag,"Common");m.component("comp1").material(tag).selection().set(domains);
  m.component("comp1").material(tag).propertyGroup("def").set("relpermittivity",n+"^2");
  m.component("comp1").material(tag).propertyGroup("def").set("relpermeability","1");
  m.component("comp1").material(tag).propertyGroup("def").set("electricconductivity","0[S/m]");
  m.component("comp1").material(tag).propertyGroup().create("RefractiveIndex","Refractive index");
  m.component("comp1").material(tag).propertyGroup("RefractiveIndex").set("n",n);
  m.component("comp1").material(tag).propertyGroup("RefractiveIndex").set("ki","0");
 }
 public static Model run() throws Exception {
  Model m=ModelUtil.create("MpgUnitCell");m.label("MPG independent unit-cell check, NOT full-supercell validation");
  m.param().set("p","360[nm]");m.param().set("dx","185[nm]");m.param().set("dy","90[nm]");m.param().set("hpillar","600[nm]");
  m.component().create("comp1",true);m.component("comp1").geom().create("geom1",3);m.component("comp1").geom("geom1").lengthUnit("nm");
  String[] tags={"sub","air","pillar"};String[][] sizes={{"p","p","600[nm]"},{"p","p","1100[nm]"},{"dx","dy","hpillar"}},positions={{"-p/2","-p/2","-600[nm]"},{"-p/2","-p/2","0"},{"-dx/2","-dy/2","0"}};
  for(int i=0;i<3;i++){m.component("comp1").geom("geom1").create(tags[i],"Block");m.component("comp1").geom("geom1").feature(tags[i]).set("size",sizes[i]);m.component("comp1").geom("geom1").feature(tags[i]).set("pos",positions[i]);}
  m.component("comp1").geom("geom1").run();
  box(m,"subdom",3,"-181[nm]","181[nm]","-181[nm]","181[nm]","-601[nm]","1[nm]");
  box(m,"pillardom",3,"-181[nm]","181[nm]","-181[nm]","181[nm]","-1[nm]","601[nm]");
  box(m,"top",2,"-181[nm]","181[nm]","-181[nm]","181[nm]","1099[nm]","1101[nm]");
  box(m,"bottom",2,"-181[nm]","181[nm]","-181[nm]","181[nm]","-601[nm]","-599[nm]");
  int[] sub=m.component("comp1").selection("subdom").entities(),pillar=m.component("comp1").selection("pillardom").entities();
  System.out.println("SUB_DOMAINS="+Arrays.toString(sub)+" PILLAR_DOMAINS="+Arrays.toString(pillar));
  if(sub.length!=1||pillar.length!=1)throw new RuntimeException("Unexpected domain selections");
  int domains=m.component("comp1").geom("geom1").getNDomains();ArrayList<Integer> air=new ArrayList<>();for(int i=1;i<=domains;i++)if(i!=sub[0]&&i!=pillar[0])air.add(i);
  material(m,"airMat",air.stream().mapToInt(i->i).toArray(),"1");material(m,"silicaMat",sub,"1.4642");material(m,"tio2Mat",pillar,"2.483");
  m.component("comp1").physics().create("ewfd","ElectromagneticWavesFrequencyDomain","geom1");
  m.component("comp1").physics("ewfd").create("ps1","PeriodicStructure",3);
  m.component("comp1").physics("ewfd").feature("ps1").set("alpha1_inc","0");
  m.component("comp1").physics("ewfd").feature("ps1").set("alpha2_inc","0");
  m.component("comp1").physics("ewfd").feature("ps1").set("DiffractionOrderSpecification","FromCurrentParameters");
  System.out.println("PS_PROPERTIES="+Arrays.toString(m.component("comp1").physics("ewfd").feature("ps1").properties()));
  System.out.println("EXCITED_PORT_BOUNDARIES="+Arrays.toString(m.component("comp1").physics("ewfd").feature("ps1").feature("pport1").selection().entities()));
  System.out.println("TOP_BOUNDARIES="+Arrays.toString(m.component("comp1").selection("top").entities()));
  if(!Arrays.equals(m.component("comp1").physics("ewfd").feature("ps1").feature("pport1").selection().entities(),m.component("comp1").selection("top").entities()))throw new RuntimeException("Unexpected incident port");
  m.study().create("std1");m.study("std1").create("wave","Wavelength");m.study("std1").feature("wave").set("plist","460.2[nm] 460.7[nm]");
  m.component("comp1").physics("ewfd").feature("ps1").runCommand("addDiffractionOrders");
  m.component("comp1").mesh().create("mesh1");m.component("comp1").mesh("mesh1").autoMeshSize(4);m.component("comp1").mesh("mesh1").run();
  m.save(DIR+"unit-cell-before-solve.mph");
  m.study("std1").run();
  m.result().numerical().create("gev1","EvalGlobal");m.result().numerical("gev1").set("expr",new String[]{"ewfd.Rtotal","ewfd.Ttotal","ewfd.Rtotal+ewfd.Ttotal"});
  double[][] result=m.result().numerical("gev1").getReal();
  Files.writeString(Path.of(DIR+"unit-cell-power-results.txt"),"Single repeated pillar 185 x 90 x 600 nm, pitch 360 nm, default S polarization.\nSemi-infinite silica output; NOT the finite-300-um-substrate library geometry.\nWavelengths 460.2 and 460.7 nm; columns follow study solution order. Rows Rtotal,Ttotal,R+T.\n"+Arrays.deepToString(result));
  System.out.println("MPG_UNITCELL_POWER="+Arrays.deepToString(result));
  m.save(DIR+"unit-cell-solved.mph");return m;
 }
 public static void main(String[] args)throws Exception {run();}
}

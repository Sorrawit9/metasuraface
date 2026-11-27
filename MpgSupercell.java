import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgSupercell {
 static void box(Model m,String tag,int dim,String xmin,String xmax,String ymin,String ymax,String zmin,String zmax){
  m.component("comp1").selection().create(tag,"Box");m.component("comp1").selection(tag).set("entitydim",dim);m.component("comp1").selection(tag).set("condition","inside");
  String[] keys={"xmin","xmax","ymin","ymax","zmin","zmax"},values={xmin,xmax,ymin,ymax,zmin,zmax};for(int i=0;i<6;i++)m.component("comp1").selection(tag).set(keys[i],values[i]);
 }
 static void material(Model m,String tag,int[] domains,String n){
  m.component("comp1").material().create(tag,"Common");m.component("comp1").material(tag).selection().set(domains);m.component("comp1").material(tag).propertyGroup("def").set("relpermittivity",n+"^2");m.component("comp1").material(tag).propertyGroup("def").set("relpermeability","1");m.component("comp1").material(tag).propertyGroup("def").set("electricconductivity","0[S/m]");m.component("comp1").material(tag).propertyGroup().create("RefractiveIndex","Refractive index");m.component("comp1").material(tag).propertyGroup("RefractiveIndex").set("n",n);m.component("comp1").material(tag).propertyGroup("RefractiveIndex").set("ki","0");
 }
 public static Model run() throws Exception {
  String folder="C:/Users/User/Downloads/mpg-design/v2-library-fit/";
  List<String> rows=Files.readAllLines(Path.of(folder+"variant-w100/pillar-dimensions.csv"));
  Model m=ModelUtil.create("MpgSupercell");m.label("MPG 144-pillar research candidate: geometry and periodic physics; UNSOLVED");
  m.param().set("periodMPG","4320[nm]");m.param().set("heightMPG","600[nm]");
  m.component().create("comp1",true);m.component("comp1").geom().create("geom1",3);m.component("comp1").geom("geom1").lengthUnit("nm");
  m.component("comp1").geom("geom1").create("sub","Block");m.component("comp1").geom("geom1").feature("sub").set("size",new String[]{"4320","4320","600"});m.component("comp1").geom("geom1").feature("sub").set("pos",new String[]{"0","0","-600"});
  m.component("comp1").geom("geom1").create("air","Block");m.component("comp1").geom("geom1").feature("air").set("size",new String[]{"4320","4320","1100"});
  for(int i=1;i<rows.size();i++){
   String[] v=rows.get(i).split(",");double x=Double.parseDouble(v[3]),y=Double.parseDouble(v[4]),dx=Double.parseDouble(v[5]),dy=Double.parseDouble(v[6]);String tag="pillar"+i,rot="rot"+i;
   m.component("comp1").geom("geom1").create(tag,"Block");m.component("comp1").geom("geom1").feature(tag).set("size",new String[]{v[5],v[6],v[7]});m.component("comp1").geom("geom1").feature(tag).set("pos",new double[]{x-dx/2,y-dy/2,0});
   m.component("comp1").geom("geom1").create(rot,"Rotate");m.component("comp1").geom("geom1").feature(rot).selection("input").set(tag);m.component("comp1").geom("geom1").feature(rot).set("pos",new double[]{x,y,0});m.component("comp1").geom("geom1").feature(rot).set("rot",v[8]);
  }
  m.component("comp1").geom("geom1").run();
  box(m,"subdom",3,"-1[nm]","4321[nm]","-1[nm]","4321[nm]","-601[nm]","1[nm]");
  box(m,"pillardom",3,"-1[nm]","4321[nm]","-1[nm]","4321[nm]","-1[nm]","601[nm]");
  int[] sub=m.component("comp1").selection("subdom").entities(),pillar=m.component("comp1").selection("pillardom").entities();if(sub.length!=1||pillar.length!=144)throw new RuntimeException("Expected 1 substrate and 144 pillar domains, got "+sub.length+","+pillar.length);
  Set<Integer> assigned=new HashSet<>();for(int k:sub)assigned.add(k);for(int k:pillar)assigned.add(k);ArrayList<Integer> air=new ArrayList<>();for(int k=1;k<=m.component("comp1").geom("geom1").getNDomains();k++)if(!assigned.contains(k))air.add(k);
  material(m,"airMat",air.stream().mapToInt(i->i).toArray(),"1");material(m,"silicaMat",sub,"1.4642");material(m,"tio2Mat",pillar,"2.483");
  m.component("comp1").physics().create("ewfd","ElectromagneticWavesFrequencyDomain","geom1");m.component("comp1").physics("ewfd").create("ps1","PeriodicStructure",3);m.component("comp1").physics("ewfd").feature("ps1").set("alpha1_inc","0");m.component("comp1").physics("ewfd").feature("ps1").set("alpha2_inc","0");
  m.study().create("std1");m.study("std1").create("wave","Wavelength");m.study("std1").feature("wave").set("plist","460.7[nm]");
  m.component("comp1").mesh().create("mesh1");
  m.save(folder+"supercell-144-pillars-UNSOLVED.mph");
  System.out.println("MPG_FULL_GEOMETRY_VALIDATED: "+pillar.length+" TiO2 pillar domains, "+sub.length+" silica substrate, "+air.size()+" air domain(s). No full-supercell solve performed.");return m;
 }
 public static void main(String[] args)throws Exception {run();}
}

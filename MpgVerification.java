import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgVerification {
 static final String ROOT="C:/Users/User/Downloads/mpg-design/",OUT=ROOT+"v5-coupling-optimization/";
 static void plane(Model m,String tag,String z){
  m.component("comp1").selection().create(tag,"Box");
  m.component("comp1").selection(tag).set("entitydim",2);
  m.component("comp1").selection(tag).set("condition","inside");
  for(String k:new String[]{"xmin","ymin"})m.component("comp1").selection(tag).set(k,"-1[nm]");
  for(String k:new String[]{"xmax","ymax"})m.component("comp1").selection(tag).set(k,"Pxy+1[nm]");
  m.component("comp1").selection(tag).set("zmin",z+"-0.1[nm]");m.component("comp1").selection(tag).set("zmax",z+"+0.1[nm]");
 }
 static void integral(Model m,String tag,String selection){m.component("comp1").cpl().create(tag,"Integration");m.component("comp1").cpl(tag).selection().geom("geom1",2);m.component("comp1").cpl(tag).selection().named(selection);}
 static void modes(ArrayList<String> labels,ArrayList<String> exprs,String prefix,String integral,double index,int period){
  double radius=index*period/460.7;int lim=(int)Math.ceil(radius);
  for(int a=-lim;a<=lim;a++)for(int b=-lim;b<=lim;b++)if(a*a+b*b<radius*radius)for(String c:new String[]{"Ex","Ey"}){
   labels.add(prefix+"_"+a+"_"+b+"_"+c);exprs.add("comp1."+integral+"(comp1.ewfd."+c+"*exp(2*pi*i*("+a+"*x/Pxy+"+b+"*y/Pxy)))/Pxy^2");
  }
 }
 public static Model run()throws Exception{
  Properties p=new Properties();try(var reader=Files.newBufferedReader(Path.of(OUT+"job-next.properties"))){p.load(reader);}
  String name=p.getProperty("name"),mode=p.getProperty("mode","post");int period=Integer.parseInt(p.getProperty("period","3600"));
  Model m=ModelUtil.load("Verify",ROOT+p.getProperty("model"));
  if(mode.equals("solve")){
   String mesh=p.getProperty("mesh","keep");if(!mesh.equals("keep")){
    String[] h=mesh.split(",");m.component("comp1").mesh("mesh1").feature("size").set("hmax",h[0]+"[nm]");m.component("comp1").mesh("mesh1").feature("tiSize").set("hmax",h[1]+"[nm]");m.component("comp1").mesh("mesh1").run();
   }
   m.param().set("basis","0");m.component("comp1").physics("ewfd").feature("sheet").set("Js0",new String[]{"-2[V/m]/Zair*if(basis<1.5,basis,1/sqrt(2))","-2[V/m]/Zair*if(basis<1.5,1-basis,if(basis<2.5,1/sqrt(2),i/sqrt(2)))","0"});
   if(p.getProperty("excitation","sheet").equals("background")){
    m.component("comp1").physics("ewfd").feature("sheet").active(false);m.param().set("k0v","2*pi/(460.7[nm])");
    m.component("comp1").variable().create("bgV");m.component("comp1").variable("bgV").set("bgAxV","if(basis<1.5,basis,1/sqrt(2))");m.component("comp1").variable("bgV").set("bgAyV","if(basis<1.5,1-basis,if(basis<2.5,1/sqrt(2),i/sqrt(2)))");
    m.component("comp1").variable("bgV").set("bgScalarV","if(z>=0[m],exp(i*k0v*z)+(1-1.4642)/(1+1.4642)*exp(-i*k0v*z),2/(1+1.4642)*exp(i*k0v*1.4642*z))*1[V/m]");
    m.component("comp1").physics("ewfd").prop("BackgroundField").set("SolveFor","scatteredField");m.component("comp1").physics("ewfd").prop("BackgroundField").set("Eb",new String[]{"bgAxV*bgScalarV","bgAyV*bgScalarV","0"});
    if(Boolean.parseBoolean(p.getProperty("bare","false"))){m.component("comp1").material("tiMat").propertyGroup("def").set("relpermittivity","1");m.component("comp1").material("tiMat").propertyGroup("RefractiveIndex").set("n","1");}
   }
   if(p.containsKey("pmlFactor"))for(String tag:new String[]{"pmlTop","pmlBot"})m.component("comp1").coordSystem(tag).set("PMLfactor",p.getProperty("pmlFactor"));
   if(Arrays.asList(m.sol("sol1").feature("s1").feature().tags()).contains("polSweep"))m.sol("sol1").feature("s1").feature().remove("polSweep");
   m.sol("sol1").feature("s1").create("polSweep","Parametric");
   m.sol("sol1").feature("s1").feature("polSweep").set("pname",new String[]{"basis"});m.sol("sol1").feature("s1").feature("polSweep").set("punit",new String[]{""});m.sol("sol1").feature("s1").feature("polSweep").set("plistarr",new String[]{p.getProperty("bases","0 1")});m.sol("sol1").feature("s1").feature("polSweep").set("pcontinuationmode","no");
   m.sol("sol1").feature("s1").feature("fc1").set("jtech","minimal");
   m.sol("sol1").feature("s1").feature("d1").set("ooc","on");m.sol("sol1").feature("s1").feature("d1").set("oocmemory",Integer.parseInt(p.getProperty("memoryMB","9000")));m.sol("sol1").feature("s1").feature("d1").set("usetotmemory",.3);m.sol("sol1").feature("s1").feature("fc1").set("linsolver","d1");
   m.save(OUT+name+"-configured.mph");m.sol("sol1").runAll();m.save(OUT+name+"-solved.mph");Files.writeString(Path.of(OUT+name+"-size.txt"),Arrays.toString(m.sol("sol1").getSize()));
  }
  plane(m,"verifySrc","1100[nm]");integral(m,"intSrcV","verifySrc");plane(m,"verifyExit","0[nm]");integral(m,"intExitV","verifyExit");
  for(String tag:new String[]{"intOut","intSrcV","intExitV"})m.component("comp1").cpl(tag).set("intorder",Integer.parseInt(p.getProperty("intorder","8")));
  m.sol("sol1").updateSolution();
  ArrayList<String> labels=new ArrayList<>(),exprs=new ArrayList<>();
  if(mode.equals("solve")){labels.add("basis");exprs.add("basis");}
  if(p.getProperty("excitation","sheet").equals("background")){
   labels.add("sourceIncidentEx");exprs.add("comp1.bgAxV*exp(i*k0v*1100[nm])");labels.add("sourceIncidentEy");exprs.add("comp1.bgAyV*exp(i*k0v*1100[nm])");labels.add("backgroundExcitation");exprs.add("1");
  }
  modes(labels,exprs,"T","intOut",1.4642,period);modes(labels,exprs,"S","intSrcV",1,period);
  labels.add("exitArea");exprs.add("comp1.intExitV(1)/Pxy^2");
  if(Boolean.parseBoolean(p.getProperty("cells","false"))){
   int count=period/300;for(int j=0;j<count;j++)for(int i=0;i<count;i++)for(String c:new String[]{"Ex","Ey"}){
    labels.add("C_"+(j*count+i)+"_"+c);exprs.add("comp1.intExitV(if(x>="+i+"*300[nm]&&x<"+(i+1)+"*300[nm]&&y>="+j+"*300[nm]&&y<"+(j+1)+"*300[nm],comp1.ewfd."+c+",0[V/m]))/(300[nm])^2");
   }
  }
  m.result().numerical().create("verifyEval","EvalGlobal");m.result().numerical("verifyEval").set("expr",exprs.toArray(new String[0]));
  double[][] re=m.result().numerical("verifyEval").getReal(),im=m.result().numerical("verifyEval").getImag();
  System.out.println("EXPORT_SHAPE="+re.length+"x"+re[0].length);
  for(int s=0;s<re[0].length;s++){
   StringBuilder csv=new StringBuilder("quantity,real,imag\n");for(int k=0;k<labels.size();k++)csv.append(labels.get(k)).append(',').append(re[k][s]).append(',').append(im[k][s]).append('\n');
   Files.writeString(Path.of(OUT+name+"-s"+s+".csv"),csv.toString());
  }
  for(String tag:new String[]{"pmlTop","pmlBot"}){System.out.println("PML_PROPERTIES_"+tag+"="+Arrays.toString(m.component("comp1").coordSystem(tag).properties()));}
  System.out.println("VERIFICATION_EXPORT_COMPLETE="+name);return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

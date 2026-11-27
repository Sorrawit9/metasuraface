import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgIncidentRead {
 public static Model run()throws Exception{
  String root="C:/Users/User/Downloads/mpg-design/",out=root+"v5-coupling-optimization/";Properties p=new Properties();try(var reader=Files.newBufferedReader(Path.of(out+"incident-job.properties"))){p.load(reader);}String name=p.getProperty("name");Model m=ModelUtil.load("IncidentRead",root+p.getProperty("model"));
  m.result().dataset().create("incidentCut","CutPlane");m.result().dataset("incidentCut").set("data","dset1");m.result().dataset("incidentCut").set("quickplane","xy");m.result().numerical().create("incidentEval","IntSurface");m.result().numerical("incidentEval").set("data","incidentCut");m.result().numerical("incidentEval").selection().all();m.result().numerical("incidentEval").set("intorder",8);m.result().numerical("incidentEval").set("expr",new String[]{"1/Pxy^2","ewfd.Ex/Pxy^2","ewfd.Ey/Pxy^2"});
  ArrayList<StringBuilder> csv=new ArrayList<>();
  for(int z:new int[]{750,800,850,900,950,1000,1050}){
   m.result().dataset("incidentCut").set("quickz",z+"[nm]");double[][] re=m.result().numerical("incidentEval").getReal(),im=m.result().numerical("incidentEval").getImag();if(csv.isEmpty())for(int s=0;s<re[0].length;s++)csv.add(new StringBuilder("quantity,real,imag\n"));
   for(int s=0;s<csv.size();s++)for(int c=0;c<3;c++)csv.get(s).append((c==0?"area_":c==1?"Ex_":"Ey_")+z).append(',').append(re[c][s]).append(',').append(im[c][s]).append('\n');
  }
  for(int s=0;s<csv.size();s++)Files.writeString(Path.of(out+name+"-incident-s"+s+".csv"),csv.get(s).toString());System.out.println("INCIDENT_SEVEN_PLANE_EXPORT_COMPLETE="+name);return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

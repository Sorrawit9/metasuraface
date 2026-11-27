import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgPlaneRead {
 public static Model run()throws Exception{
  String root="C:/Users/User/Downloads/mpg-design/",out=root+"v5-coupling-optimization/";
  Properties p=new Properties();try(var reader=Files.newBufferedReader(Path.of(out+"plane-job.properties"))){p.load(reader);}String name=p.getProperty("name");int period=Integer.parseInt(p.getProperty("period","3600"));Model m=ModelUtil.load("PlaneRead",root+p.getProperty("model"));
  String[] planes={"B600","B530","A1200","A1300","I900","I1000"};double[] heights={-600,-530,1200,1300,900,1000};
  for(int h=0;h<planes.length;h++){
   if(p.getProperty("planes","all").equals("incident")&&h<4)continue;
   String tag="cutV"+h,eval="surfV"+h;m.result().dataset().create(tag,"CutPlane");m.result().dataset(tag).set("data","dset1");m.result().dataset(tag).set("quickplane","xy");m.result().dataset(tag).set("quickz",heights[h]+"[nm]");
   m.result().numerical().create(eval,"IntSurface");m.result().numerical(eval).set("data",tag);m.result().numerical(eval).selection().all();m.result().numerical(eval).set("intorder",8);
   ArrayList<String> labels=new ArrayList<>(),exprs=new ArrayList<>();labels.add("area");exprs.add("1/Pxy^2");double radius=(h<2?1.4642:1)*period/460.7;int lim=(int)Math.ceil(radius);
   for(int a=-lim;a<=lim;a++)for(int b=-lim;b<=lim;b++)if(a*a+b*b<radius*radius)for(String c:new String[]{"Ex","Ey"}){labels.add("F_"+a+"_"+b+"_"+c);exprs.add("ewfd."+c+"*exp(2*pi*i*("+a+"*x/Pxy+"+b+"*y/Pxy))/Pxy^2");}
   m.result().numerical(eval).set("expr",exprs.toArray(new String[0]));double[][] re=m.result().numerical(eval).getReal(),im=m.result().numerical(eval).getImag();
   for(int s=0;s<re[0].length;s++){StringBuilder csv=new StringBuilder("quantity,real,imag\n");for(int i=0;i<labels.size();i++)csv.append(labels.get(i)).append(',').append(re[i][s]).append(',').append(im[i][s]).append('\n');Files.writeString(Path.of(out+name+"-"+planes[h]+"-s"+s+".csv"),csv.toString());}
  }
  System.out.println("FOUR_PLANE_EXPORT_COMPLETE="+name);return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
import java.util.*;
public class MpgRotationCheck {
 public static Model run()throws Exception{
  String dir="C:/Users/User/Downloads/mpg-design/v3-fem-300nm/";Model m=ModelUtil.load("RotationCheck",dir+"fresh-library-last-case.mph");
  m.param().set("dx","195[nm]");m.param().set("dy","90[nm]");m.param().set("rotMPG","0[deg]");
  m.component("comp1").geom("geom1").create("rmpg","Rotate");m.component("comp1").geom("geom1").feature("rmpg").selection("input").set("pillar");m.component("comp1").geom("geom1").feature("rmpg").set("pos",new double[]{0,0,0});m.component("comp1").geom("geom1").feature("rmpg").set("rot","rotMPG");
  m.result().numerical("complexS").set("expr",new String[]{"ewfd.S21"});
  StringBuilder text=new StringBuilder("dx_nm,dy_nm,theta_deg,Rtotal,Ttotal,S21_re,S21_im\n");
  for(double angle:new double[]{0,22.5,45}){
   m.param().set("rotMPG",angle+"[deg]");m.component("comp1").geom("geom1").run();m.mesh().clearMeshes();m.component("comp1").mesh("mesh1").autoMeshSize(3);m.component("comp1").mesh("mesh1").run();m.study("std1").run();
   double[][] p=m.result().numerical("gev1").getReal(),re=m.result().numerical("complexS").getReal(),im=m.result().numerical("complexS").getImag();text.append("195,90,").append(angle).append(',').append(p[0][0]).append(',').append(p[1][0]).append(',').append(re[0][0]).append(',').append(im[0][0]).append('\n');
   Files.writeString(Path.of(dir+"rotation-check.csv"),text.toString());System.out.println("ROTATION_CHECK_"+angle+"="+p[1][0]);
  }
  m.save(dir+"rotation-45deg-solved.mph");return m;
 }
 public static void main(String[] args)throws Exception {run();}
}

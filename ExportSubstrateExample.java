import com.comsol.model.*;
import com.comsol.model.util.*;
public class ExportSubstrateExample {
 public static Model run()throws Exception{
  Model m=ModelUtil.load("SubstrateExample","C:/Program Files/COMSOL/COMSOL64/Multiphysics/applications/Wave_Optics_Module/Optical_Scattering/scatterer_on_substrate.mph");m.save("C:/Users/User/Downloads/mpg-design/reference/SubstrateExample.java","java");System.out.println("EXPORTED_SUBSTRATE_PML_REFERENCE");return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

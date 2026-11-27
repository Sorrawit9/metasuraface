import com.comsol.model.*;
import com.comsol.model.util.*;
public class ExportWaveExample {
 public static Model run() throws Exception {
  Model m=ModelUtil.load("example","C:/Program Files/COMSOL/COMSOL64/Multiphysics/applications/Wave_Optics_Module/Gratings_and_Metamaterials/hexagonal_grating.mph");
  m.save("C:/Users/User/Downloads/mpg-design/reference/HexagonalExample.java","java");
  System.out.println("EXPORTED_OFFICIAL_WAVE_EXAMPLE");return m;
 }
 public static void main(String[] args) throws Exception {run();}
}

import com.comsol.model.*;
import com.comsol.model.util.*;
public class MpgProbe {
  public static Model run() {
    System.out.println("MPG_PROBE_VERSION=" + ModelUtil.getComsolVersion());
    Model model=ModelUtil.create("MpgProbe");
    model.label("MPG solver availability probe");
    model.param().set("lambda0","460.2[nm]");
    model.component().create("comp1",true);
    model.component("comp1").geom().create("geom1",3);
    model.component("comp1").geom("geom1").create("blk1","Block");
    model.component("comp1").geom("geom1").feature("blk1").set("size",new String[]{"360[nm]","360[nm]","600[nm]"});
    model.component("comp1").geom("geom1").run();
    model.component("comp1").physics().create("ewfd","ElectromagneticWavesFrequencyDomain","geom1");
    System.out.println("MPG_WAVE_OPTICS_INTERFACE_CREATED");
    return model;
  }
  public static void main(String[] args) { run(); }
}

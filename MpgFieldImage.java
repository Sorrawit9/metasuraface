import com.comsol.model.*;
import com.comsol.model.util.*;
import java.nio.file.*;
public class MpgFieldImage {
 public static Model run()throws Exception{
  String dir="C:/Users/User/Downloads/mpg-design/v4-full-wave/",name=Files.readString(Path.of(dir+"field-image-case.txt")).trim();Model m=ModelUtil.load("FieldImage",dir+name+"-solved.mph");
  m.result().dataset().create("fieldCut","CutPlane");m.result().dataset("fieldCut").set("data","dset1");m.result().dataset("fieldCut").set("quickplane","xy");m.result().dataset("fieldCut").set("quickz","300[nm]");
  m.result().create("fieldPlot","PlotGroup2D");m.result("fieldPlot").set("data","fieldCut");m.result("fieldPlot").create("surf1","Surface");m.result("fieldPlot").feature("surf1").set("expr","ewfd.normE");m.result("fieldPlot").set("titletype","manual");m.result("fieldPlot").set("title","Electric field |E| (V/m), z=300 nm; FEM pilot");
  m.result().export().create("fieldPng","fieldPlot","Image");m.result().export("fieldPng").set("imagetype","png");m.result().export("fieldPng").set("pngfilename",dir+name+"-field-z300nm.png");m.result().export("fieldPng").set("size","manualweb");m.result().export("fieldPng").set("unit","px");m.result().export("fieldPng").set("width",1000);m.result().export("fieldPng").set("height",850);m.result().export("fieldPng").set("fontsize",12);m.result().export("fieldPng").set("options2d","on");m.result().export("fieldPng").set("title2d","on");m.result().export("fieldPng").set("legend2d","on");m.result().export("fieldPng").set("axes2d","on");m.result().export("fieldPng").run();m.save(dir+name+"-viewable.mph");System.out.println("EXPORTED_FIELD_IMAGE_AND_VIEWABLE_MODEL="+name);return m;
 }
 public static void main(String[] args)throws Exception{run();}
}

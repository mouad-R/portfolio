// Turns the home page headings into vector outlines, so no font file is shipped with the site.
// Run: swift scripts/home/type.swift > src/data/home/type.json   (needs the fonts installed on this Mac)
import CoreText
import Foundation

let regular = "thmanyahserifdisplay-Regular", medium = "thmanyahserifdisplay-Medium", bold = "thmanyahserifdisplay-Bold"
let items: [(String, String, [String], [String])] = [
  ("brand", medium, ["معاذ رويني"], ["Mouad Rouini"]),
  ("h1", medium, ["أصنع لحملتك كل فيديو", "وصورة وتصميم، بروح واحدة."], ["I make every video, photo", "and design in your", "campaign feel like one."]),
  ("want", medium, ["ماذا تريد أن تصنع؟"], ["What do you want to make?"]),
  ("featured", medium, ["أعمال مميزة"], ["Featured work"]),
  ("how", medium, ["كيف نعمل معًا"], ["How we work together"]),
  ("who", medium, ["شريك واحد لكل ما تنشره علامتك."], ["One partner for everything", "your brand publishes."]),
  ("step1", bold, ["الفكرة والسيناريو"], ["Idea and script"]),
  ("step2", bold, ["الستوري بورد ونموذج"], ["Storyboard and a sample"]),
  ("step3", bold, ["اللقطات الأولى"], ["First shots"]),
  ("step4", bold, ["الفيلم كاملًا"], ["The full film"]),
  ("step5", bold, ["التعديلات والتسليم"], ["Changes and delivery"]),
  ("launch", medium, ["إطلاق منتج أو تطبيق"], ["Launch a product or app"]),
  ("brandad", medium, ["إعلان لعلامة تجارية"], ["Advertise a brand"]),
  ("explain", medium, ["شرح فكرة أو خدمة"], ["Explain an idea or service"]),
  ("event", medium, ["افتتاح فعالية"], ["Open an event"]),
  ("shoot", medium, ["تصوير وإخراج"], ["Shoot and direct a film"]),
  ("identity", medium, ["هوية وملف تعريفي"], ["Identity and company profile"]),
  ("works", medium, ["الأعمال"], ["Work"]),
  ("every", medium, ["الكل"], ["All"]),
  ("other", medium, ["شيء آخر"], ["Something else"]),
  ("next", medium, ["مشروعك القادم يبدأ برسمة."], ["Your next project starts", "as a drawing."]),
  ("about", medium, ["أحوّل الأفكار", "إلى صور تتحرك."], ["I turn ideas into", "images that move."]),
  ("five", medium, ["خمسة تخصصات، وشخص واحد يجمعها."], ["Five crafts, brought together", "by one person."]),
  ("directing", bold, ["الإخراج"], ["Directing"]),
  ("camera", bold, ["التصوير"], ["Filming"]),
  ("edit", bold, ["المونتاج"], ["Editing"]),
  ("motion", bold, ["الموشن جرافيك"], ["Motion graphics"]),
  ("design", bold, ["التصميم"], ["Design"]),
  // the letter without its dot, for the drawing of the design craft: the ball is the dot (scripts/five.ts)
  ("dot", medium, ["د"], ["ı"]),
  ("mine", medium, ["كيف أعمل معك"], ["How I work with you"]),
  ("tell", medium, ["احكِ لي عن مشروعك."], ["Tell me about", "your project."]),
]

// 500 units per em, relative coordinates: a third of the size, still under a tenth of a pixel off at heading sizes
let em: CGFloat = 500

func outline(_ text: String, _ name: String) -> [String: Any] {
  let font = CTFontCreateWithName(name as CFString, em, nil)
  guard CTFontCopyPostScriptName(font) as String == name else { fatalError("font missing: \(name)") }
  let line = CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: [NSAttributedString.Key(kCTFontAttributeName as String): font]))
  var d = "", cx = 0, cy = 0
  for run in CTLineGetGlyphRuns(line) as! [CTRun] {
    let f = (CTRunGetAttributes(run) as NSDictionary)[kCTFontAttributeName as String] as! CTFont
    if CTFontCopyPostScriptName(f) as String != name { FileHandle.standardError.write("fallback glyphs in: \(text)\n".data(using: .utf8)!) }
    let c = CTRunGetGlyphCount(run)
    var g = [CGGlyph](repeating: 0, count: c), p = [CGPoint](repeating: .zero, count: c)
    CTRunGetGlyphs(run, CFRange(location: 0, length: 0), &g)
    CTRunGetPositions(run, CFRange(location: 0, length: 0), &p)
    for i in 0..<c {
      guard let path = CTFontCreatePathForGlyph(f, g[i], nil) else { continue }
      let o = p[i]
      func pt(_ q: CGPoint) -> (Int, Int) { (Int((q.x + o.x).rounded()), Int((em - q.y - o.y).rounded())) }
      func rel(_ cmd: String, _ q: [CGPoint]) {
        let a = q.map(pt)
        var t = ""
        for (x, y) in a {
          for v in [x - cx, y - cy] { t += (t.isEmpty || v < 0 ? "" : " ") + String(v) }
        }
        d += cmd + t
        (cx, cy) = a.last!
      }
      var start = (0, 0)
      path.applyWithBlock { e in
        let q = e.pointee.points
        switch e.pointee.type {
        case .moveToPoint: let a = pt(q[0]); d += "M\(a.0) \(a.1)"; (cx, cy) = a; start = a
        case .addLineToPoint: rel("l", [q[0]])
        case .addQuadCurveToPoint: rel("q", [q[0], q[1]])
        case .addCurveToPoint: rel("c", [q[0], q[1], q[2]])
        case .closeSubpath: d += "z"; (cx, cy) = start
        @unknown default: break
        }
      }
    }
  }
  let w = CTLineGetTypographicBounds(line, nil, nil, nil)
  return ["t": text, "w": Int(w.rounded(.up)), "d": d]
}

var out: [String: Any] = [:]
for (id, font, ar, en) in items {
  out[id] = ["ar": ar.map { outline($0, font) }, "en": en.map { outline($0, font) }]
}
let json = try! JSONSerialization.data(withJSONObject: out, options: [.sortedKeys, .withoutEscapingSlashes])
print(String(data: json, encoding: .utf8)!)

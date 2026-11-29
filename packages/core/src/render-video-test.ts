import { compileXmlToGraph } from "./dsl/parser.js";
import { renderVideo } from "./encoder/ffmpeg-encoder.js";

const sampleXml = `
    <video width="1080" height="1920" fps="30">
      <camera zoom="1.0" x="0" y="0" />
      <scene id="intro" duration="3s" background="#0f172a">
        <text id="title" content="AI VIDEO GENERATOR" x="540" y="860" fontSize="68"
        color="#38bdf8" start="0s" duration="2.5s" easing="spring" />
        <text id="subtitle" content="Engineered with Skia + FFmpeg" x="540" y="980"
        fontSize="38" color="#94a3b8" start="500ms" duration="2s" easing="ease-out" />
      </scene>
    </video>
    `;

async function run() {
  console.log("🎬 Compiling XML...");
  const compiled = compileXmlToGraph(sampleXml);
  if (!compiled.ok) {
    console.error("Compilation errors:", compiled.errors);
    return;
  }

  console.log("🎥 Rendering MP4 video...");
  const outputPath = "./dist/output.mp4";

  await renderVideo(compiled.graph, outputPath, {
    onProgress: (frame, total) => {
      const pct = Math.round((frame / total) * 100);
      process.stdout.write(`\rEncoding: [${frame}/${total}] frames (${pct}%)`);
    },
  });

  console.log(`\n\n🎉 Video rendered successfully to ${outputPath}!`);
}

run().catch(console.error);

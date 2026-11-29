import { compileXmlToGraph } from "../dsl/parser.js";
import { renderVideo } from "../encoder/ffmpeg-encoder.js";

const complexXml = `
    <video width="1080" height="1920" fps="30">
      <camera zoom="1.05" x="0" y="0" />

      <!-- SCENE 1: The Problem (3.5s) -->
      <scene id="scene-hook" duration="3.5s" background="#030712">
        <text content="[ SYSTEM ALERT ]" x="540" y="650" fontSize="32" color="#ef4444"
        start="200ms" duration="3.3s" easing="spring" />
        <text content="VIDEO EDITING" x="540" y="800" fontSize="76" color="#ffffff"
        start="600ms" duration="2.9s" easing="spring" />
        <text content="CANNOT SCALE" x="540" y="910" fontSize="76" color="#f59e0b" start="1s"
        duration="2.5s" easing="spring" />
        <text content="Manual timelines take hours for humans" x="540" y="1050" fontSize="36"
        color="#6b7280" start="1.5s" duration="2s" easing="ease-out" />
        <text content="and are impossible for AI agents." x="540" y="1110" fontSize="36"
        color="#6b7280" start="1.8s" duration="1.7s" easing="ease-out" />
      </scene>

      <!-- SCENE 2: The Architecture & Features (4.5s) -->
      <scene id="scene-features" duration="4.5s" background="#0f172a">
        <text content="THE AGENTIC WAY" x="540" y="600" fontSize="32" color="#10b981"
        start="200ms" duration="4.3s" easing="spring" />
        <text content="Code-Driven Video" x="540" y="730" fontSize="68" color="#38bdf8"
        start="600ms" duration="3.9s" easing="spring" />
        
        <text content="01 / Token-Efficient XML DSL" x="540" y="920" fontSize="42"
        color="#f8fafc" start="1.2s" duration="3.3s" easing="ease-out" />
        <text content="02 / Skia 2D Canvas Engine" x="540" y="1040" fontSize="42"
        color="#f8fafc" start="2.0s" duration="2.5s" easing="ease-out" />
        <text content="03 / Direct FFmpeg Streaming" x="540" y="1160" fontSize="42"
  	color="#f8fafc" start="2.8s" duration="1.7s" easing="spring" />
      </scene>

      <!-- SCENE 3: The Climax & Future (4.0s) -->
      <scene id="scene-climax" duration="4s" background="#1e1b4b">
  	<text content="BUILT SPECIFICALLY FOR" x="540" y="720" fontSize="40" color="#c084fc"
        start="300ms" duration="3.7s" easing="spring" />
  	<text content="AI AGENTS" x="540" y="860" fontSize="96" color="#38bdf8" start="700ms"
        duration="3.3s" easing="spring" />
        <text content="100% Programmatic Motion" x="540" y="1020" fontSize="40" color="#94a3b8"
        start="1.5s" duration="2.5s" easing="ease-out" />
  	<text content="Zero Manual Work" x="540" y="1090" fontSize="40" color="#34d399"
        start="2s" duration="2s" easing="spring" />
        <text content="@ai-video/core" x="540" y="1280" fontSize="48" color="#38bdf8"
        start="2.6s" duration="1.4s" easing="spring" />
      </scene>
    </video>
    `;

async function run() {
  console.log("🎬 Compiling 12-second multi-scene showcase XML...");
  const compiled = compileXmlToGraph(complexXml);
  if (!compiled.ok) {
    console.error("Compilation errors:", compiled.errors);
    return;
  }

  console.log(
    `✅ Compiled ${compiled.graph.scenes.length} scenes (${compiled.graph.totalDuration}s
        total duration, ${compiled.graph.totalDuration * compiled.graph.fps} frames).`,
  );

  console.log("🎥 Streaming 360 frames to FFmpeg...");
  const outputPath = "./dist/showcase.mp4";

  const startTime = Date.now();
  await renderVideo(compiled.graph, outputPath, {
    onProgress: (frame, total) => {
      const pct = Math.round((frame / total) * 100);
      process.stdout.write(`\rEncoding: [${frame}/${total}] frames (${pct}%)`);
    },
  });

  const durationSec = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(
    `\n\n🎉 Master showcase rendered to ${outputPath} in ${durationSec}s!`,
  );
}

run().catch(console.error);

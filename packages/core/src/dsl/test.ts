import { compileXmlToGraph } from "./parser.js";

const validXml = `
<video width="1080" height="1920" fps="30">
  <camera zoom="1.1" x="0" y="0" />
  <scene id="intro" duration="3s" background="#0f172a">
    <text id="headline" content="PHASE 1 COMPLETE" x="540" y="960" fontSize="72" color="#38bdf8" start="500ms" duration="2.5s" easing="spring" />
  </scene>
  <audio>
    <clip id="bgm" src="./assets/track.mp3" start="0s" duration="3s" volume="0.8" />
  </audio>
</video>
`;

console.log("--- VALID SCRIPT ---");
console.log(JSON.stringify(compileXmlToGraph(validXml), null, 2));

const brokenXml = `
<video width="1080" height="1920" fps="30">
  <scene id="intro" duration="2s" background="not-a-hex">
    <text content="Overflowing text" start="1s" duration="3s" />
  </scene>
</video>
`;

console.log("\n--- INVALID SCRIPT ---");
console.log(JSON.stringify(compileXmlToGraph(brokenXml), null, 2));

const timelineOverflowXml = `
  <video width="1080" height="1920" fps="30">
    <scene id="scene-overflow" duration="2s" background="#000000">
      <text content="Overflowing text" start="1s" duration="3s" />
    </scene>
  </video>
`;
console.log("\n--- TIMELINE OVERFLOW TEST ---");
console.log(JSON.stringify(compileXmlToGraph(timelineOverflowXml), null, 2));

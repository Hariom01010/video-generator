import { spawn } from "node:child_process";
import { Writable } from "node:stream";
import path from "node:path";
import fs from "node:fs/promises";
import { VideoSceneGraph } from "../types.js";
import { SceneGraphRenderer } from "../renderer/frame-renderer.js";

export interface RenderOptions {
  onProgress?: (frame: number, totalFrames: number) => void;
  ffmpegPath?: string;
}

function writeFrameToStdin(stdin: Writable, buffer: Buffer): Promise<void> {
  if (!stdin.write(buffer)) {
    return new Promise((resolve) => stdin.once("drain", resolve));
  }
  return Promise.resolve();
}

export const renderVideo = async (
  graph: VideoSceneGraph,
  outputPath: string,
  options?: RenderOptions,
): Promise<string> => {
  const resolvedOutPath = path.resolve(outputPath);
  await fs.mkdir(path.dirname(resolvedOutPath), { recursive: true });

  const ffmpegCmd = options?.ffmpegPath || "ffmpeg";
  const { width, height, fps, totalDuration, audio } = graph;
  const totalFrames = Math.max(1, Math.round(totalDuration * fps));

  const renderer = new SceneGraphRenderer(graph);
  await renderer.preloadAssets();

  const args: string[] = [
    "-y",
    "-f",
    "rawvideo",
    "-pix_fmt",
    "rgba",
    "-s",
    `${width}x${height}`,
    "-r",
    `${fps}`,
    "-i",
    "pipe:0",
  ];

  const hasAudio = audio && audio.length > 0;
  if (hasAudio) {
    for (const clip of audio) {
      args.push("-i", clip.src);
    }

    const filterChains: string[] = [];
    audio.forEach((clip, index) => {
      const inputIdx = index + 1;
      const delayMs = Math.round(clip.start * 1000);
      filterChains.push(
        `[${inputIdx}:a]adelay=${delayMs}|${delayMs},volume=${clip.volume}[a${index}]`,
      );
    });

    if (audio.length === 1) {
      filterChains.push(
        `[a0]aformat=sample_fmts=fltp:sample_rates=44100[aout]`,
      );
    } else {
      const mixInputs = audio.map((_, i) => `[a${i}]`).join("");
      filterChains.push(
        `${mixInputs}amix=inputs=${audio.length}:dropout_transition=0:normalize=0[aout]`,
      );
    }

    args.push("-filter_complex", filterChains.join(";"));
    args.push("-map", "0:v", "-map", "[aout]");
    args.push("-c:a", "aac", "-b:a", "192k");
  } else {
    args.push("-map", "0:v");
  }

  args.push(
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-preset",
    "medium",
    "-crf",
    "20",
    "-shortest",
    resolvedOutPath,
  );

  return new Promise((resolve, reject) => {
    const ffmpegProc = spawn(ffmpegCmd, args, {
      stdio: ["pipe", "ignore", "pipe"],
    });

    let stderrOutput = "";
    ffmpegProc.stderr.on("data", (chunk) => {
      stderrOutput += chunk.toString();
    });

    ffmpegProc.on("error", (err) => {
      reject(new Error(`Failed to start FFmpeg: ${err.message}`));
    });

    ffmpegProc.on("close", (code) => {
      if (code === 0) {
        resolve(resolvedOutPath);
      } else {
        reject(
          new Error(
            `FFmpeg exited with code ${code}.\nDetails:\n${stderrOutput}`,
          ),
        );
      }
    });

    (async () => {
      try {
        for (let frame = 0; frame < totalFrames; frame++) {
          const timestamp = frame / fps;
          renderer.renderFrame(timestamp);
          const rawBuffer = renderer.toRawBuffer();

          await writeFrameToStdin(ffmpegProc.stdin, rawBuffer);

          if (options?.onProgress) {
            options.onProgress(frame + 1, totalFrames);
          }
        }
        ffmpegProc.stdin.end();
      } catch (err) {
        ffmpegProc.stdin.destroy();
        reject(err);
      }
    })();
  });
};

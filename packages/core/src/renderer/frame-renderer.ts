import { createCanvas, Canvas, SKRSContext2D } from "@napi-rs/canvas";
import {
  VideoSceneGraph,
  SceneNode,
  TextElement,
  ImageElement,
} from "../types.js";
import { evaluateEasing } from "./easing.js";
import { AssetCache } from "./asset-cache.js";

interface SceneTiming {
  scene: SceneNode;
  start: number;
  end: number;
}

export class SceneGraphRenderer {
  private graph: VideoSceneGraph;
  private canvas: Canvas;
  private ctx: SKRSContext2D;
  private assetCache: AssetCache;
  private sceneTimings: SceneTiming[] = [];

  constructor(graph: VideoSceneGraph, assetCache?: AssetCache) {
    this.graph = graph;
    this.assetCache = assetCache || new AssetCache();
    this.canvas = createCanvas(graph.width, graph.height);
    this.ctx = this.canvas.getContext("2d");

    let accumulatedTime = 0;
    for (const scene of graph.scenes) {
      this.sceneTimings.push({
        scene,
        start: accumulatedTime,
        end: accumulatedTime + scene.duration,
      });
      accumulatedTime += scene.duration;
    }
  }

  async preloadAssets(): Promise<void> {
    await this.assetCache.preloadSceneGraph(this.graph);
  }

  renderFrame(timeInSeconds: number): void {
    const { width, height, camera } = this.graph;

    this.ctx.clearRect(0, 0, width, height);
    const activeTiming = this.sceneTimings.find((t) => {
      return timeInSeconds >= t.start && timeInSeconds < t.end;
    });

    if (!activeTiming) {
      this.ctx.fillStyle = "#000000";
      this.ctx.fillRect(0, 0, width, height);
      return;
    }

    const { scene, start: sceneStartTime } = activeTiming;
    const sceneLocalTime = timeInSeconds - sceneStartTime;
    this.ctx.save();

    const centerX = width / 2;
    const centerY = height / 2;
    this.ctx.translate(centerX, centerY);
    this.ctx.translate(camera.x, camera.y);

    if (camera.rotation !== 0) {
      this.ctx.rotate((camera.rotation * Math.PI) / 180);
    }

    if (camera.zoom !== 1) {
      this.ctx.scale(camera.zoom, camera.zoom);
    }

    this.ctx.translate(-centerX, -centerY);

    this.ctx.fillStyle = scene.background;
    this.ctx.fillRect(0, 0, width, height);

    for (const elem of scene.elements) {
      if (
        sceneLocalTime < elem.start ||
        sceneLocalTime >= elem.start + elem.duration
      ) {
        continue;
      }
      const progress = (sceneLocalTime - elem.start) / elem.duration;
      const easedFactor = evaluateEasing(elem.easing, progress);

      if (elem.type === "text") {
        this.renderTextElement(elem, progress, easedFactor);
      } else if (elem.type === "image") {
        this.renderImageElement(elem, progress, easedFactor);
      }
    }

    this.ctx.restore();
  }

  private renderTextElement(
    elem: TextElement,
    progress: number,
    easedFactor: number,
  ): void {
    this.ctx.save();

    this.ctx.font = `bold ${elem.fontSize}px sans-serif`;
    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "middle";
    this.ctx.fillStyle = elem.color;

    this.ctx.translate(elem.x, elem.y);

    if (elem.easing === "spring") {
      const scale = Math.max(0, easedFactor);
      this.ctx.scale(scale, scale);
      this.ctx.globalAlpha = Math.min(1, Math.max(0, progress * 4));
    } else {
      this.ctx.globalAlpha = Math.min(1, Math.max(0, easedFactor));
      const slideOffsetY = (1 - easedFactor) * 25;
      this.ctx.translate(0, slideOffsetY);
    }

    this.ctx.fillText(elem.content, 0, 0);
    this.ctx.restore();
  }

  private renderImageElement(
    elem: ImageElement,
    progress: number,
    easedFactor: number,
  ): void {
    const img = this.assetCache.getImage(elem.src);
    if (!img) return;

    this.ctx.save();
    this.ctx.translate(elem.x, elem.y);

    if (elem.easing === "spring") {
      const scale = Math.max(0, easedFactor);
      this.ctx.scale(scale, scale);
      this.ctx.globalAlpha = Math.min(1, Math.max(0, progress * 4));
    } else {
      this.ctx.globalAlpha = Math.min(1, Math.max(0, easedFactor));
    }

    const drawW = elem.width || img.width;
    const drawH = elem.height || img.height;

    this.ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    this.ctx.restore();
  }

  toRawBuffer(): Buffer {
    return Buffer.from(this.canvas.data());
  }

  toPngBuffer(): Buffer {
    return this.canvas.toBuffer("image/png");
  }
}

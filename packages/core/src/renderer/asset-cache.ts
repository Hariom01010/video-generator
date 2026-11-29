import { loadImage, Image } from "@napi-rs/canvas";
import { VideoSceneGraph } from "../types.js";

export type ImageLoaderFn = (src: string) => Promise<any>;

export class AssetCache {
  private images = new Map<string, Image>();
  private loader: ImageLoaderFn;

  constructor(customLoader?: ImageLoaderFn) {
    this.loader = customLoader || ((src: string) => loadImage(src));
  }

  async preloadImage(src: string): Promise<Image> {
    if (this.images.has(src)) {
      return this.images.get(src)!;
    }

    const image = await this.loader(src);
    this.images.set(src, image);
    return image;
  }

  async preloadSceneGraph(graph: VideoSceneGraph): Promise<void> {
    const uniqueSources = new Set<string>();

    for (const scene of graph.scenes) {
      for (const elem of scene.elements) {
        if (elem.type === "image" && elem.src) {
          uniqueSources.add(elem.src);
        }
      }
    }

    await Promise.all(
      Array.from(uniqueSources).map((src) => this.preloadImage(src)),
    );
  }

  getImage(src: string): Image | undefined {
    return this.images.get(src);
  }

  clear(): void {
    this.images.clear();
  }
}

export type EasingType = "linear" | "ease-in" | "ease-out" | "spring";

export interface CameraConfig {
  zoom: number;
  x: number;
  y: number;
  rotation: number;
}

export interface TextElement {
  type: "text";
  id?: string;
  content: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  start: number;
  duration: number;
  easing: EasingType;
}

export interface ImageElement {
  type: "image";
  id?: string;
  x: number;
  y: number;
  src: string;
  width?: number;
  height?: number;
  start: number;
  duration: number;
  easing: EasingType;
}

export type SceneElement = TextElement | ImageElement;

export interface SceneNode {
  id: string;
  duration: number;
  background: string;
  elements: SceneElement[];
}

export interface AudioClip {
  id?: string;
  src: string;
  start: number;
  duration?: number;
  volume: number;
}

export interface VideoSceneGraph {
  width: number;
  height: number;
  fps: number;
  totalDuration: number;
  camera: CameraConfig;
  scenes: SceneNode[];
  audio: AudioClip[];
}

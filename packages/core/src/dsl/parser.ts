import { XMLParser } from "fast-xml-parser";
import { SyntaxValidator } from "fast-xml-validator";
import { VideoSceneGraph } from "../types.js";
import { RawVideoSchema } from "./schema.js";

export type CompileResult =
  { ok: true; graph: VideoSceneGraph } | { ok: false; errors: string[] };

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  preserveOrder: true,
  allowBooleanAttributes: false,
});

const validator = new SyntaxValidator();

export const compileXmlToGraph = (xmlSource: string): CompileResult => {
  try {
    validator.validate(xmlSource);
  } catch (err: any) {
    return {
      ok: false,
      errors: [`XML Syntax Error: ${err?.message ?? String(err)}`],
    };
  }

  const parsedTree = xmlParser.parse(xmlSource);
  const videoNode = parsedTree.find((n: any) => n.video);
  if (!videoNode) {
    return { ok: false, errors: ["Root <video> tag is missing."] };
  }
  const videoAttrs = videoNode[":@"] || {};
  const videoChildren: any[] = videoNode.video || [];

  const cameraNode = videoChildren.find((n) => n.camera);
  const cameraAttrs = cameraNode ? cameraNode[":@"] || {} : {};

  const scenes = videoChildren
    .filter((n) => n.scene)
    .map((sceneNode) => {
      const sceneAttrs = sceneNode[":@"] || {};
      const sceneChildren: any[] = sceneNode.scene || [];

      const elements = sceneChildren
        .map((elemNode) => {
          const tag = Object.keys(elemNode).find(
            (k) => k !== ":@" && k !== "#text",
          );
          if (!tag) return null;
          const attrs = elemNode[":@"] || {};
          return { type: tag, ...attrs };
        })
        .filter(Boolean);

      return { ...sceneAttrs, elements };
    });

  const audioNode = videoChildren.find((n) => n.audio);
  const audioChildren: any[] = audioNode ? audioNode.audio || [] : [];
  const audio = audioChildren
    .filter((n) => n.clip)
    .map((clipNode) => {
      return clipNode[":@"] || {};
    });

  const validation = RawVideoSchema.safeParse({
    ...videoAttrs,
    camera: cameraAttrs,
    scenes,
    audio,
  });

  if (!validation.success) {
    const errors = validation.error.issues.map((issue) => {
      return `[${issue.path.join(".")}] ${issue.message}`;
    });

    return { ok: false, errors };
  }

  const data = validation.data;
  const semanticErrors: string[] = [];
  let totalDuration = 0;

  for (const scene of data.scenes) {
    totalDuration += scene.duration;
    for (const elem of scene.elements) {
      if (elem.start + elem.duration > scene.duration) {
        semanticErrors.push(
          `Timeline error in scene ${scene.id}: <${elem.type}> ends at ${elem.start + elem.duration}s, exceeding scene duration ${scene.duration}`,
        );
      }
    }
  }

  if (semanticErrors.length > 0) {
    return { ok: false, errors: semanticErrors };
  }

  return {
    ok: true,
    graph: {
      ...data,
      totalDuration,
    },
  };
};

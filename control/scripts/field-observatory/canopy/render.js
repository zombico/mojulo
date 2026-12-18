import {body,blade} from "./shader.js";
import {createRenderer} from "../bark-study/backend.js";
export async function renderer(canvas,passes,maps={size:1,layers:1,pixels:new Uint8Array(4)},shaders={body,blade}){
  return createRenderer(canvas,passes,maps,shaders);
}

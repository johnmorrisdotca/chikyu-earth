import type * as THREE from "three";
import { subsolarPoint, unitVector } from "../realistic/sun.ts";
import type { ThreeParts } from "../realistic/textures.ts";
import { AURORA_HEIGHT, AURORA_WIDTH, type AuroraForecast } from "./forecast.ts";

const VERTEX = `
  varying vec2 vUv;
  varying vec3 vGround;
  void main() {
    vUv = uv;
    vGround = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT = `
  uniform sampler2D forecastMap;
  uniform vec3 sunLocal;
  uniform vec3 forecastSun;
  varying vec2 vUv;
  varying vec3 vGround;

  float darkness(vec3 ground, vec3 sun) {
    return 1.0 - smoothstep(-0.14, -0.04, dot(ground, sun));
  }

  void main() {
    // Grid samples are on integer degrees, including both poles.
    vec2 sampleAt = vec2(vUv.x + 0.5 / 360.0, (vUv.y * 180.0 + 0.5) / 181.0);
    float probability = texture2D(forecastMap, sampleAt).r;
    vec3 ground = normalize(vGround);
    float night = darkness(ground, sunLocal) * darkness(ground, forecastSun);
    float opacity = 0.78 * smoothstep(0.02, 0.88, probability) * night;
    if (opacity <= 0.0) discard;
    vec3 green = mix(vec3(0.06, 0.74, 0.43), vec3(0.45, 1.0, 0.71), probability);
    gl_FragColor = vec4(green, opacity);
  }
`;

/** A forecast surface in the Earth's axes. The sphere mesh and its buffers are shared with the Earth. */
export function createAuroraLayer(
  three: ThreeParts,
  earth: THREE.Object3D,
  grid: THREE.BufferGeometry,
  sunLocal: { value: THREE.Vector3 },
) {
  let current: AuroraForecast | null = null;
  let mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | undefined;
  let texture: THREE.Texture | undefined;

  function dispose(): void {
    if (mesh) {
      earth.remove(mesh);
      mesh.material.dispose();
      mesh = undefined;
    }
    texture?.dispose();
    texture = undefined;
    current = null;
  }

  return {
    sync(forecast: AuroraForecast | null): void {
      if (forecast === current) return;
      dispose();
      if (!forecast || typeof document === "undefined") return;

      const canvas = document.createElement("canvas");
      canvas.width = AURORA_WIDTH;
      canvas.height = AURORA_HEIGHT;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.putImageData(new ImageData(new Uint8ClampedArray(forecast.pixels), AURORA_WIDTH, AURORA_HEIGHT), 0, 0);
      texture = new three.Texture(canvas);
      texture.flipY = false;
      texture.wrapS = three.RepeatWrapping;
      texture.minFilter = three.LinearFilter;
      texture.magFilter = three.LinearFilter;
      texture.generateMipmaps = false;
      texture.needsUpdate = true;

      const forecastSun = new three.Vector3(...unitVector(subsolarPoint(forecast.forecastAt)));
      mesh = new three.Mesh(grid, new three.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { forecastMap: { value: texture }, sunLocal, forecastSun: { value: forecastSun } },
        transparent: true,
        depthWrite: false,
        ...(three.AdditiveBlending === undefined ? {} : { blending: three.AdditiveBlending }),
      }));
      mesh.scale.setScalar(1.027);
      mesh.renderOrder = 5;
      earth.add(mesh);
      current = forecast;
    },
    dispose,
  };
}

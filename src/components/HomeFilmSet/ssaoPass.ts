import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

/**
 * Lightweight screen-space ambient occlusion (SSAO) pass compatible with Three.js r188+.
 * Uses a downsampled depth buffer and an 8-tap rotated kernel to gently deepen contact
 * creases around the bear's feet, mic stand, desk legs, and tea stall props.
 */
export class LightSSAOPass extends Pass {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private depthTarget: THREE.WebGLRenderTarget;
  private fsQuad: FullScreenQuad;
  private material: THREE.ShaderMaterial;

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, width: number, height: number) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.needsSwap = true;

    const depthTexture = new THREE.DepthTexture(Math.max(1, width >> 1), Math.max(1, height >> 1));
    depthTexture.type = THREE.UnsignedIntType;
    this.depthTarget = new THREE.WebGLRenderTarget(
      Math.max(1, width >> 1),
      Math.max(1, height >> 1),
      {
        depthTexture,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
      }
    );

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        tDepth: { value: depthTexture },
        uResolution: { value: new THREE.Vector2(width, height) },
        uNear: { value: camera.near },
        uFar: { value: camera.far },
        uIntensity: { value: 0.42 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        #include <packing>
        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform vec2 uResolution;
        uniform float uNear;
        uniform float uFar;
        uniform float uIntensity;
        varying vec2 vUv;

        float linearizeDepth(float d) {
          float viewZ = perspectiveDepthToViewZ(d, uNear, uFar);
          return -viewZ;
        }

        void main() {
          vec4 base = texture2D(tDiffuse, vUv);
          float centerDepth = linearizeDepth(texture2D(tDepth, vUv).x);

          // Skip AO on far sky dome
          if (centerDepth > uFar * 0.65) {
            gl_FragColor = base;
            return;
          }

          vec2 texel = 1.0 / max(uResolution * 0.5, vec2(1.0));
          float radius = clamp(5.0 / max(centerDepth, 1.0), 1.5, 5.5);

          float occ = 0.0;
          vec2 dirs[8];
          dirs[0] = vec2(1.0, 0.0);
          dirs[1] = vec2(-1.0, 0.0);
          dirs[2] = vec2(0.0, 1.0);
          dirs[3] = vec2(0.0, -1.0);
          dirs[4] = vec2(0.707, 0.707);
          dirs[5] = vec2(-0.707, 0.707);
          dirs[6] = vec2(0.707, -0.707);
          dirs[7] = vec2(-0.707, -0.707);

          for (int i = 0; i < 8; i++) {
            float sampleD = linearizeDepth(texture2D(tDepth, vUv + dirs[i] * texel * radius).x);
            float diff = centerDepth - sampleD;
            float rangeCheck = smoothstep(0.0, 1.0, 0.55 / max(abs(diff), 0.0001));
            occ += step(0.035, diff) * rangeCheck;
          }

          float ao = 1.0 - (occ / 8.0) * uIntensity;
          gl_FragColor = vec4(base.rgb * ao, base.a);
        }
      `,
    });

    this.fsQuad = new FullScreenQuad(this.material);
  }

  setSize(width: number, height: number): void {
    this.depthTarget.setSize(Math.max(1, width >> 1), Math.max(1, height >> 1));
    this.material.uniforms.uResolution.value.set(width, height);
  }

  render(
    renderer: THREE.WebGLRenderer,
    writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget
  ): void {
    const prevTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(this.depthTarget);
    renderer.clear();
    renderer.render(this.scene, this.camera);

    this.material.uniforms.tDiffuse.value = readBuffer.texture;
    this.material.uniforms.uNear.value = this.camera.near;
    this.material.uniforms.uFar.value = this.camera.far;

    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.fsQuad.render(renderer);
    renderer.setRenderTarget(prevTarget);
  }

  dispose(): void {
    this.depthTarget.dispose();
    this.material.dispose();
    this.fsQuad.dispose();
  }
}

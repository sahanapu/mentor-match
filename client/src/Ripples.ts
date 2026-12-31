import * as T from "three";

// Independent, smoothly interpolated slopes. One small repeating texture feeds
// three differently oriented currents at different physical scales.
export function slopeTexture() {
  const data = new Uint8Array(256 * 256 * 4);
  let seed = 457;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  const tex = new T.DataTexture(data, 256, 256);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export const surface = `
 uniform sampler2D tDiffuse, slopes;
 uniform float seconds;
 vec3 lakeColor(vec3 pos,vec3 viewer,vec2 mirror){
 vec3 eye=normalize(viewer-pos);
 vec2 p=pos.xz;
 float t=seconds;
 vec4 swell=texture2D(slopes,(p*.19+vec2(.18,-.11)*t)/256.)-.5;
 vec2 flow=mat2(.92,.39,-.39,.92)*p+swell.xy*.72;
 vec2 a=texture2D(slopes,(flow*vec2(1.1,3.4)+vec2(.31,-.86)*t)/256.).rg-.5;
 vec2 b=texture2D(slopes,((mat2(.72,-.69,.69,.72)*p)*vec2(2.7,6.8)+vec2(-.63,1.13)*t)/256.).ba-.5;
 vec2 slope=(.22*swell.zw+.65*a+.49*b)*(.91+swell.w*.54);
 vec2 screen=vec2(dot(slope,vec2(eye.z,-eye.x)),dot(slope,eye.xz));
 vec3 reflection=texture2D(tDiffuse,mirror+screen*vec2(.005,.019)*smoothstep(.02,.36,eye.y)).rgb;
 float fresnel=pow(1.-abs(eye.y),3.);
 vec3 water=mix(vec3(.065,.15,.225),reflection,.47+.45*fresnel)+.042*slope.y;
 float sun=pow(max(0.,dot(normalize(eye.xz),normalize(vec2(.39,1.)))),110.);
 return water+vec3(1.,.68,.39)*sun*(.24+smoothstep(.18,.54,slope.y)*.68);
 }`;

// Only visible water pixels are shaded again when the camera is stationary.
export function ripples(
  renderer: T.WebGLRenderer,
  view: T.PerspectiveCamera,
  lake: T.ShaderMaterial,
) {
  const scene = new T.Scene(),
    camera = new T.Camera();
  const inverse = new T.Matrix4();
  const { seconds, slopes, tDiffuse, textureMatrix } = lake.uniforms;
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      still: { value: null as T.FramebufferTexture | null },
      seconds,
      slopes,
      tDiffuse,
      textureMatrix,
      inverseVP: { value: inverse },
      viewer: { value: view.position },
    },
    vertexShader: `varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 uniform sampler2D still;
 uniform vec3 viewer;
 uniform mat4 inverseVP,textureMatrix;
 varying vec2 coord;
 ${surface}
 void main(){
 vec4 base=texture2D(still,coord);
 if(base.a>.05){gl_FragColor=vec4(base.rgb,1.);return;}
 vec4 world=inverseVP*vec4(2.*coord-1.,.5,1.);
 vec3 ray=world.xyz-viewer*world.w;
 vec3 pos=viewer-ray*(viewer.y/ray.y);
 vec4 reflected=textureMatrix*vec4(pos.x,-pos.z,0.,1.);
 gl_FragColor=vec4(lakeColor(pos,viewer,reflected.xy/reflected.w),1.);
 #include <colorspace_fragment>
 }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);
  const size = new T.Vector2();
  let frame = 0,
    last = 0,
    before = 0,
    slow = 0; // Milliseconds of slow frames in a row.
  function animate(now: number) {
    if (before) slow = now - before > 100 ? slow + now - before : 0;
    before = now;
    if (now - last >= 1000 / 30 - 1) {
      material.uniforms.seconds.value = now * 0.001;
      renderer.render(scene, camera);
      last = now;
    }
    // A computer that can't keep up gets still water, so buttons still answer quickly.
    if (slow < 1500) frame = requestAnimationFrame(animate);
  }
  function stop() {
    cancelAnimationFrame(frame);
  }
  function cache(now: number) {
    stop();
    inverse.multiplyMatrices(view.matrixWorld, view.projectionMatrixInverse);
    renderer.getDrawingBufferSize(size);
    const texture = material.uniforms.still;
    if (
      !texture.value ||
      texture.value.image.width !== size.x ||
      texture.value.image.height !== size.y
    ) {
      texture.value?.dispose();
      texture.value = new T.FramebufferTexture(size.x, size.y);
      texture.value.minFilter = texture.value.magFilter = T.LinearFilter;
    }
    renderer.copyFramebufferToTexture(texture.value);
    last = -Infinity;
    before = 0;
    animate(now);
  }
  return {
    cache,
    stop,
    dispose() {
      stop();
      quad.geometry.dispose();
      material.uniforms.still.value?.dispose();
      material.dispose();
    },
  };
}

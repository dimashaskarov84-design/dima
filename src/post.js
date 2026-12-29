// Постобработка: смаз движения и чернильный контур с AO из глубины, свечение, тон, цветокор.
import { THREE } from './kit.js';
const vs = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export function makePost(renderer, W, H, samples = 4) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
  const mk = (k) => new THREE.WebGLRenderTarget(Math.round(W / k), Math.round(H / k), { type: THREE.HalfFloatType });
  const a4 = mk(4), b4 = mk(4), a12 = mk(12), b12 = mk(12);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(); quad.frustumCulled = false; sc.add(quad);
  const M = (fs, u) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: u, depthTest: false, depthWrite: false });
  const bright = M(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=-1;i<2;i+=2) for(int j=-1;j<2;j+=2) c+=min(texture2D(t,v+vec2(i,j)*px).rgb,vec3(8.)); c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(1.3,2.8,l),1.); }`, { t: { value: rt.texture }, px: { value: new THREE.Vector2(1 / W, 1 / H) } });
  const blur = M(`uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,v).rgb*.227; c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316; c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
  // смаз: где эта точка мира была кадр назад. Остановка едет вместе с камерой, поэтому для неё своя скорость
  const mrt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
  const mb = M(`uniform sampler2D t,td; uniform mat4 inv,pvp; uniform vec3 oc,ov,b0,b1; uniform float on,shut; uniform vec2 px;
    void main(){ float z=texture2D(td,v).x; vec4 w=inv*vec4(v*2.-1.,z*2.-1.,1.); w/=w.w; vec3 q=w.xyz-oc;
      if(on>.5&&all(greaterThan(q,b0))&&all(lessThan(q,b1))) w.xyz-=ov;
      vec4 p=pvp*vec4(w.xyz,1.); vec2 d=(v-(p.xy/p.w*.5+.5))*shut; float L=length(d/px); if(L>42.) d*=42./L;
      vec4 c0=texture2D(t,v); vec3 c=c0.rgb; if(L<.7){ gl_FragColor=c0; return; } float n=1., j=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5;
      for(int i=0;i<10;i++){ vec2 u=v+d*((float(i)+.5+j*.8)/10.-.5); if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) continue; float s=texture2D(td,u).x; float k=s<z-(1.-z)*.12?0.:1.; c+=min(texture2D(t,u).rgb,vec3(12.))*k; n+=k; }
      gl_FragColor=vec4(c/n,c0.a); }`, { t: { value: rt.texture }, td: { value: rt.depthTexture }, inv: { value: new THREE.Matrix4() }, pvp: { value: new THREE.Matrix4() }, oc: { value: new THREE.Vector3() }, ov: { value: new THREE.Vector3() }, b0: { value: new THREE.Vector3(-4.4, -1.3, -1.62) }, b1: { value: new THREE.Vector3(7.7, 8.6, 1.62) }, on: { value: 0 }, shut: { value: 0.55 }, px: { value: new THREE.Vector2(1 / W, 1 / H) } });
  const comp = M(`
    uniform sampler2D t,td,b1,b2; uniform vec2 px; uniform float near,far,expo,proj,time,sat; uniform vec3 tint;
    float W(vec2 u){ float z=texture2D(td,u).x; float d=near*far/(far-z*(far-near)); return 1./d; }
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){
      vec4 c0=texture2D(t,v); vec3 c=c0.rgb; float w=W(v); float dist=1./w;
      vec2 e=px*1.15;
      float l=abs(W(v+vec2(e.x,0.))+W(v-vec2(e.x,0.))-2.*w)+abs(W(v+vec2(0.,e.y))+W(v-vec2(0.,e.y))-2.*w);
      float edge=smoothstep(.012,.05,l/w)*(1.-smoothstep(12.,30.,dist));
      float ao=0.; float r0=proj*w;
      for(int i=0;i<4;i++){ float a=float(i)*.785+.3; vec2 dir=vec2(cos(a),sin(a)); for(int k=1;k<3;k++){ vec2 o=dir*r0*float(k)*.13*vec2(px.x/px.y,1.); float q=((W(v+o)+W(v-o))*.5-w)/w*dist; ao+=clamp(q*5.,0.,1.)*(1.-smoothstep(.15,.6,q)); } }
      ao=1.-ao/8.*.95;
      if(dist>90.) { ao=1.; edge=0.; } edge*=c0.a; ao=mix(1.,ao,c0.a);
      c*=mix(vec3(.45,.5,.8),vec3(1.),ao);
      c=mix(c,c*vec3(.10,.08,.14),edge*.85);
      c+=texture2D(b1,v).rgb*.55+texture2D(b2,v).rgb*.75;
      c=aces(c*expo*tint);
      float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,sat);
      c=c*c*(3.-2.*c)*.6+c*.4;
      vec2 q=v-.5; c*=1.-dot(q,q)*.55;
      c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
      gl_FragColor=vec4(c,1.); }`, { t: { value: rt.texture }, td: { value: rt.depthTexture }, b1: { value: a4.texture }, b2: { value: a12.texture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, near: { value: 0.1 }, far: { value: 100 }, expo: { value: 0.88 }, proj: { value: 1 }, time: { value: 0 }, sat: { value: 1.06 }, tint: { value: new THREE.Vector3(1, 1, 1) } });
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(sc, cam); };
  const bl = (src, tmp, k) => { blur.uniforms.t.value = src.texture; blur.uniforms.d.value.set(k / src.width, 0); pass(blur, tmp); blur.uniforms.t.value = tmp.texture; blur.uniforms.d.value.set(0, k / src.height); pass(blur, src); };
  return {
    comp, render(scene, camera, prev, own) {
      renderer.setRenderTarget(rt); renderer.render(scene, camera);
      const mu = mb.uniforms, moved = prev && (prev.position.distanceToSquared(camera.position) > 1e-6 || 1 - Math.abs(prev.quaternion.dot(camera.quaternion)) > 1e-9);
      if (moved) { mu.inv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); mu.pvp.value.multiplyMatrices(prev.projectionMatrix, prev.matrixWorldInverse); mu.on.value = own ? 1 : 0; if (own) { mu.oc.value.set(own.x, own.y, own.z); mu.ov.value.set(own.vx || 0, own.vy || 0, own.vz || 0); if (own.box) { mu.b0.value.set(...own.box[0]); mu.b1.value.set(...own.box[1]); } } pass(mb, mrt); }
      const src = moved ? mrt.texture : rt.texture; bright.uniforms.t.value = src; comp.uniforms.t.value = src;
      pass(bright, a4); bl(a4, b4, 1); bl(a4, b4, 1.8);
      blur.uniforms.t.value = a4.texture; blur.uniforms.d.value.set(1 / a4.width, 0); pass(blur, a12); bl(a12, b12, 1); bl(a12, b12, 2);
      const u = comp.uniforms; u.near.value = camera.near; u.far.value = camera.far; u.proj.value = 0.5 / Math.tan((camera.fov * Math.PI) / 360);
      pass(comp, null);
    },
  };
}

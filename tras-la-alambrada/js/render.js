// Canalización de imagen: escena HDR con MSAA, oclusión ambiental, resplandor y gradación de color
import * as T from '../lib/three.module.min.js';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
const U = value => ({ value });
export class Renderer {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = true;
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.Camera();
    this.ssao = pass(`varying vec2 v;uniform sampler2D tD;uniform vec2 px;uniform mat4 P,Pi;
      vec3 vp(vec2 u){float d=texture2D(tD,u).x;vec4 p=Pi*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}
      void main(){vec3 p=vp(v);vec3 a=vp(v+vec2(px.x,0.))-p,b=p-vp(v-vec2(px.x,0.));vec3 c=vp(v+vec2(0.,px.y))-p,d=p-vp(v-vec2(0.,px.y));
      vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float rot=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,o=0.;
      for(int i=0;i<14;i++){float t=(float(i)+.5)/14.,an=rot+float(i)*2.4;float R=1.15*sqrt(t);vec2 k=vec2(cos(an),sin(an))*R*P[1][1]*.5/-p.z*vec2(P[0][0]/P[1][1],1.);
      vec3 q=vp(v+k)-p;float l=length(q);o+=max(0.,dot(n,q)/(l+.001)-.12)*smoothstep(1.7,.3,l);}
      gl_FragColor=vec4(clamp(1.-o/14.*2.7,0.,1.));}`, { tD: U(null), px: U(new T.Vector2()), P: U(null), Pi: U(null) });
    this.bright = pass(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(texture2D(t,v+px*(vec2(i%2,i/2)-.5)*2.).rgb,vec3(12.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,1.7,l),1.);}`, { t: U(null), px: U(new T.Vector2()) });
    this.blur = pass(`varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`, { t: U(null), d: U(new T.Vector2()) });
    this.final = pass(`varying vec2 v;uniform sampler2D t,ao,b1,b2;uniform vec2 apx;uniform float useAO,exp0,sat,time,alarm,fade;uniform vec3 lift,gain;
      vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec3 c=texture2D(t,v).rgb;if(useAO>.5){float a=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++)a+=texture2D(ao,v+(vec2(x,y)-1.5)*apx).r;c*=mix(vec3(.10,.10,.13),vec3(1.),a/16.);}
      c+=texture2D(b1,v).rgb*.55+texture2D(b2,v).rgb*.6;c=aces(c*exp0);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=c*gain+lift*(1.-c);
      vec2 q=v-.5;float vg=dot(q,q);c*=1.-vg*.75;c+=vec3(.5,.02,0.)*alarm*smoothstep(.12,.5,vg);
      c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy+time*61.,vec2(12.98,78.23)))*43758.5)-.5)*.022;gl_FragColor=vec4(c*fade,1.);}`,
      { t: U(null), ao: U(null), b1: U(null), b2: U(null), apx: U(new T.Vector2()), useAO: U(1), exp0: U(1), sat: U(1.05), time: U(0), alarm: U(0), fade: U(1), lift: U(new T.Vector3()), gain: U(new T.Vector3(1, 1, 1)) });
    this.quality = 'alta';
  }
  resize(w, h, dpr) {
    const cfg = { alta: [Math.min(dpr, 2), 4], media: [Math.min(dpr, 1.25), 4], baja: [Math.min(dpr, 1) * .8, 0] }[this.quality];
    this.r.setPixelRatio(cfg[0]); this.r.setSize(w, h, false); const W = Math.max(2, Math.floor(w * cfg[0])), H = Math.max(2, Math.floor(h * cfg[0]));
    for (const k of ['A', 'O', 'B1', 'B1b', 'B2', 'B2b']) this[k]?.dispose(); this.A?.depthTexture?.dispose();
    const rt = (a, b, o = {}) => new T.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: T.HalfFloatType, depthBuffer: false, ...o });
    this.A = rt(W, H, { depthBuffer: true, samples: cfg[1] }); this.A.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType);
    this.O = rt(W / 2, H / 2, { type: T.UnsignedByteType }); this.B1 = rt(W / 4, H / 4); this.B1b = rt(W / 4, H / 4); this.B2 = rt(W / 12, H / 12); this.B2b = rt(W / 12, H / 12);
  }
  draw(mat, rt) { this.quad.material = mat; this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); }
  render(scene, cam) {
    const { r, A, O, B1, B1b, B2, B2b } = this, ao = this.quality !== 'baja'; r.setRenderTarget(A); r.render(scene, cam);
    if (ao) { const u = this.ssao.uniforms; u.tD.value = A.depthTexture; u.px.value.set(1 / A.width, 1 / A.height); u.P.value = cam.projectionMatrix; u.Pi.value = cam.projectionMatrixInverse; this.draw(this.ssao, O); }
    this.bright.uniforms.t.value = A.texture; this.bright.uniforms.px.value.set(1 / A.width, 1 / A.height); this.draw(this.bright, B1);
    const bl = (a, b, n) => { for (let i = 0; i < n; i++) { this.blur.uniforms.t.value = a.texture; this.blur.uniforms.d.value.set(1 / a.width, 0); this.draw(this.blur, b); this.blur.uniforms.t.value = b.texture; this.blur.uniforms.d.value.set(0, 1 / a.height); this.draw(this.blur, a); } };
    bl(B1, B1b, 1); this.blur.uniforms.t.value = B1.texture; this.blur.uniforms.d.value.set(0, 0); this.draw(this.blur, B2); bl(B2, B2b, 2);
    const f = this.final.uniforms; f.t.value = A.texture; f.ao.value = O.texture; f.apx.value.set(1 / O.width, 1 / O.height); f.useAO.value = ao ? 1 : 0; f.b1.value = B1.texture; f.b2.value = B2.texture; this.draw(this.final, null);
  }
}

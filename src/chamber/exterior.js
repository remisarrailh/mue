// The front panels use the live canvas. The other surfaces share a procedural atlas.
function makeHull() {
  const surface = document.createElement('canvas');
  surface.width = 960;
  surface.height = 594;
  const mobile = mobileScreen.matches;
  const gl = surface.getContext('webgl', { alpha: true, antialias: false });
  if (!gl) return null;
  surface.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    orbit = null;
    hullDraw = null;
    dirty = true;
  });
  const surfaceNormals = gl.getExtension('OES_standard_derivatives');
  const program = gl.createProgram();
  function shader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  }
  shader(
    gl.VERTEX_SHADER,
    `
 attribute vec3 pos;
 attribute vec2 uv;
 attribute float light;
 uniform mat3 view;
 uniform vec2 projection;
 uniform vec3 cam;
 varying vec2 tex;
 varying float shade;
 varying vec3 worldPos;
 varying vec3 viewPos;
 void main(){
 vec3 v=view*(pos-vec3(480.,297.,cam.x));
 float w=1.+v.z*cam.y;
 gl_Position=vec4(v.xy*projection*cam.z,v.z*.00065,w);
 worldPos=pos/960.;
 viewPos=v;
 tex=uv;shade=light<0.?light:light*(1.-max(v.z,0.)*.00034);
 }`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `
${surfaceNormals ? '#extension GL_OES_standard_derivatives : enable\n#define SURFACE_NORMALS' : ''}
 #ifdef GL_FRAGMENT_PRECISION_HIGH
 precision highp float;
 #else
 precision mediump float;
 #endif
 uniform sampler2D front, metal;
 uniform vec2 lighting;
 uniform vec3 spotlight;
 uniform float spotRadius;
 uniform float searchFlash;
 uniform vec3 mechanismLights[4];
 varying vec2 tex;
 varying float shade;
 varying vec3 worldPos;
 varying vec3 viewPos;
 #ifdef SURFACE_NORMALS
 // Les joints sombres sont en creux. Limiter la hauteur des reflets peints.
 float relief(vec2 uv, bool panel){
   vec3 color=panel ? texture2D(front,uv).rgb : texture2D(metal,uv).rgb;
   return smoothstep(.025,.39,dot(color,vec3(.30,.59,.11)));
 }
 #endif
 void main(){
 vec4 c=tex.x<0.?texture2D(front,vec2(-tex.x,tex.y)):texture2D(metal,tex);
 vec3 amberOffset=(worldPos-vec3(.20,.05,.22))*vec3(1.,1.4,.75);
 vec3 cyanOffset=(worldPos-vec3(.83,.39,.39))*vec3(1.,1.3,1.);
 float amber=lighting.y/(1.+12.*dot(amberOffset,amberOffset));
 float cyan=1./(1.+23.*dot(cyanOffset,cyanOffset));
 vec2 spotOffset=(gl_FragCoord.xy-spotlight.xy)/spotRadius;
 float radius=length(spotOffset);
 float spot=spotlight.z*(1.-smoothstep(.26,1.,radius))/(1.+.8*radius*radius);
 // Les lampes éclairent les commandes sur le modèle, indépendamment du halo du joueur.
 if (shade < -3.5) {
   gl_FragColor=vec4(mix(c.rgb*.32,vec3(1.,.79,.44),lighting.x),1.);
   return;
 }
 // Negative material values identify the sliding contacts.
 if(shade < -2.){
   gl_FragColor=vec4(vec3(.20,1.,.51)*(-shade-2.),1.);
   return;
 }
 if(shade<0.){
   // Le contact reste en métal sombre. Le vert vient uniquement du jet.
   float metalLight=dot(c.rgb,vec3(.30,.59,.11));
   vec3 shell=mix(c.rgb,vec3(metalLight),.75)*(.15+spot*.70);
   gl_FragColor=vec4(shell*(1.-searchFlash*.62),1.);
   return;
 }
 vec3 normal=vec3(0.,0.,-1.);
 float bevel=0.;
 #ifdef SURFACE_NORMALS
 vec3 face=cross(dFdx(viewPos),dFdy(viewPos));
 if(dot(face,face)>0.) normal=normalize(face);
 if(normal.z>0.) normal=-normal;
 // Projeter la pente des texels dans le plan de la face, même après rotation.
 bool panel=tex.x<0.;
 vec2 uv=abs(tex);
 vec2 size=panel ? vec2(960.,594.) : vec2(512.);
 vec2 lo=panel ? vec2(0.) : floor(uv*4.)*.25;
 vec2 hi=lo+(panel ? vec2(1.) : vec2(.25))-.5/size;
 lo+=.5/size;
 // Un échantillon de chaque côté du pixel, limité à la même plaque.
 vec2 dx=dFdx(uv), dy=dFdy(uv);
 float span=max(length(dx*size),length(dy*size));
 float reach=max(1.,.85/max(.01,span));
 dx*=reach;
 dy*=reach;
 vec2 slope=vec2(
   relief(clamp(uv+dx,lo,hi),panel)-relief(clamp(uv-dx,lo,hi),panel),
   relief(clamp(uv+dy,lo,hi),panel)-relief(clamp(uv-dy,lo,hi),panel));
 vec3 gradient=vec3(slope,0.);
 gradient-=normal*dot(gradient,normal);
 float strength=(panel ? 1.15 : 1.85)*(1.-smoothstep(5.,16.,span));
 normal=normalize(normal-gradient*strength);
 bevel=min(1.,length(gradient)*strength);
 #endif
 vec3 lamp=normalize(vec3(-spotOffset.x,spotOffset.y,-.92));
 float incidence=max(dot(normal,lamp),0.);
 float specular=pow(max(dot(normal,normalize(lamp+vec3(0.,0.,-1.))),0.),14.);
 vec3 base=c.rgb*shade;
 vec3 tint=amber*vec3(.39,.19,.075)+cyan*vec3(.04,.20,.31);
 float grazing=max(0.,dot(normal,normalize(vec3(-.78,-.60,-.18))));
 vec3 shadow=base*(.14+tint)+grazing*vec3(.078,.066,.049)*(.35+amber);
 vec3 rim=normalize(vec3(-.65,-.72,-.25));
 shadow+=bevel*pow(max(0.,dot(normal,rim)),3.)*vec3(.33,.25,.16);
 vec3 lit=shadow+spot*(c.rgb*vec3(1.48,1.30,1.08)*(.25+.75*incidence)
     +vec3(.20,.17,.12)*specular+bevel*incidence*incidence*vec3(.39,.32,.22));
 float localLight=0.;
 for(int i=0;i<4;i++){
   vec3 delta=(worldPos-mechanismLights[i])*vec3(1.,1.,.85);
   float pool=1.-smoothstep(.028,.12,length(delta));
   localLight+=pool*pool;
 }
 lit+=localLight*(c.rgb*vec3(.88,.68,.44)+vec3(.032,.024,.016));
 gl_FragColor=vec4(mix(base,lit*(1.-searchFlash*.62),lighting.x),1.);
 }`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const uniform = (n) => gl.getUniformLocation(program, n);
  const projection = uniform('projection'), spotRadius = uniform('spotRadius');
  const view = uniform('view'),
    cam = uniform('cam'), lighting = uniform('lighting'), spotlight = uniform('spotlight'), searchLight = uniform('searchFlash');
  gl.uniform3fv(uniform('mechanismLights[0]'),
    doors.flatMap((_, i) => doorPoint(i, 64, 48).map(x => x / 960)));
  const textures = ['front', 'metal'].map((name, i) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (let f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST);
    for (let f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniform(name), i);
    return tex;
  });
  const { atlas, paint, data, fixed, tendons } = makeHullModel();
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const movingData = new Float32Array(4 * 16 * 2 * 36 + searchSwitches.length * 36 * 50);
  gl.bufferData(gl.ARRAY_BUFFER, (fixed + movingData.length) * 4, gl.DYNAMIC_DRAW);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(data));
  for (let [n, size, offset] of [
    ['pos', 3, 0],
    ['uv', 2, 12],
    ['light', 1, 20],
  ]) {
    let i = gl.getAttribLocation(program, n);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, 24, offset);
  }
  let last = -1, spotLevel = 0, spotX = 480, spotY = 297;
  return (a, b, z, f, t, pointer) => {
    spotLevel += ((pointer ? 1 : 0) - spotLevel) * .22;
    if (pointer) [spotX, spotY] = pointer;
    gl.uniform1f(searchLight, 1-smoothHull((t-(orbit?.searchFlash ?? -10))/2.1));
    const w = world.width, height = world.height;
    const density = mobile ? Math.min(.8, 1030 / Math.max(w,height)) : 1;
    const rw = Math.round(w*density), rh = Math.round(height*density);
    if (surface.width !== rw || surface.height !== rh) {
      surface.width = rw;
      surface.height = rh;
      gl.viewport(0,0,rw,rh);
    }
    gl.uniform2f(projection,2/w,-2/height);
    gl.uniform1f(spotRadius,146*density);
    gl.uniform3f(spotlight, rw/2 + (spotX-480)*density, rh/2 + (297-spotY)*density, spotLevel);
    const c = Math.cos(a),
      s = Math.sin(a),
      h = Math.cos(b),
      v = Math.sin(b);
    gl.uniformMatrix3fv(view, false, [c, s * v, -s * h, 0, h, v, s, -c * v, c * h]);
    gl.uniform3f(cam, 224 * f, f / 1490, z);
    const lightFade = Math.max(0, Math.min(1, (f - .12) / .75));
    const amberPulse = .94 + .06 * Math.sin(t * 1.7);
    gl.uniform2f(lighting, lightFade, amberPulse);
    if (last < 0 || Math.abs(t - last) > (mobile ? .10 : .064)) {
      paint(t);
      last = t;
      for (let [i, img] of [hullFront, atlas].entries()) {
        if (i === 0 && !orbit.frontDirty) continue;
        if (i === 0) orbit.frontDirty = false;
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      }
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    data.length = fixed;
    tendons();
    for (let i=fixed; i<data.length; i++) movingData[i-fixed] = data[i];
    gl.bufferSubData(gl.ARRAY_BUFFER, fixed*4, movingData.subarray(0,data.length-fixed));
    gl.drawArrays(gl.TRIANGLES, 0, data.length / 6);
    // Slow parallax in the shaft behind the hull.
    pen.fillStyle = '#08090e';
    pen.save();
    pen.translate(480-w/2,297-height/2);
    pen.fillRect(0,0,w,height);
    for (let j = 0; j < Math.ceil(w/111)+3; j++) {
      let x = j*111 - ((a*212 % 111)+111)%111;
      pen.fillStyle = '#09090d';
      pen.fillRect(x, 0, 43, height);
      pen.fillStyle = '#110e13';
      pen.fillRect(x, 0, 3, height);
      for (let y = -180; y < height+150; y += 154) {
        let u = y + Math.round(b * 88);
        pen.fillStyle = '#130f14';
        pen.fillRect(x - 4, u, 51, 7);
        pen.fillStyle = '#100e14';
        pen.fillRect(x - 4, u + 7, 51, 6);
        if ((j + y) % 3 === 0) {
          pen.fillStyle = '#49271f';
          pen.fillRect(x + 12, u + 16, 4, 3);
        }
      }
      for (let k = 0; k < 2; k++) {
        pen.beginPath();
        pen.moveTo(x + 20, -15);
        pen.quadraticCurveTo(x - 25, 235 + (j % 3) * 86 + k * 61, x + 242, -12);
        pen.lineWidth = k ? 3 : 6;
        pen.strokeStyle = k ? '#241b21' : '#050509';
        pen.stroke();
      }
    }
    for (let j = 0; j < 118; j++) {
      let x = Math.floor((((j * 337 - a * 319 + 12 * Math.sin(t * 0.5 + j)) % w) + w) % w);
      let y = Math.floor((((j * 83 - t * (5 + (j % 21)) + b * 137) % height) + height) % height);
      pen.fillStyle = j % 5 ? '#41302a' : '#95533b';
      pen.fillRect(x, y, 2, 2);
    }
    pen.drawImage(surface, 0, 0, w, height);
    pen.restore();
  };
}
// The reveal and the escape use the same vertices, material atlas and tendons.
function makeHullModel() {
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = 512;
  const ctx = atlas.getContext('2d');
  function paint(t, poseView = orbit) {
    const black = '#0d0b11',
      iron = '#383039',
      gold = '#ba8052',
      rim = '#786253',
      ivory = '#ffebb3';
    function rect(x, y, w, h, c) {
      ctx.fillStyle = c;
      ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
    }
    function line(x, y, u, v, w, c) {
      let n = Math.max(Math.abs(x - u), Math.abs(y - v), 1);
      for (let i = 0; i <= n; i++)
        rect(x + ((u - x) * i) / n - w / 2, y + ((v - y) * i) / n - w / 2, w, w, c);
    }
    function disc(x, y, r, c) {
      for (let j = -r; j <= r; j++) {
        let a = Math.floor(Math.sqrt(r * r - j * j));
        rect(x - a, y + j, 2 * a + 1, 1, c);
      }
    }
    function wheel(x, y, r, angle) {
      disc(x, y, r + 3, black);
      disc(x, y, r, rim);
      disc(x, y, r - 3, black);
      for (let i = 0; i < 12; i++) {
        let a = (i * Math.PI) / 6 + angle,
          u = Math.cos(a),
          v = Math.sin(a);
        line(x, y, x + u * r, y + v * r, 3, iron);
        line(x + u * (r - 5), y + v * (r - 5), x + u * r, y + v * r, 4, gold);
      }
      disc(x, y, 7, gold);
      disc(x, y, 4, iron);
    }
    const texture = document.getElementById('machine-textures');
    if (!texture.naturalWidth) return;
    ctx.drawImage(texture, 0, 0);
    for (let k = 0; k < 16; k++) {
      ctx.save();
      ctx.translate((k % 4) * 128, Math.floor(k / 4) * 128);
      ctx.beginPath();
      ctx.rect(0, 0, 128, 128);
      ctx.clip();
      if (k === 1) {
          wheel(48, 52, 36, t * 0.43);
          wheel(94, 89, 21, -t * 0.74);
      } else if (k === 2 || k === 3) {
        for (let j = 0; j < 5; j++) {
          const x = 9 + j * 24;
          let c = k === 2 ? '#69d6cb' : '#ff9952';
          rect(x + 5, 0, 7, 128, k === 2 ? '#1e565a' : '#853635');
          for (let y = 0; y < 128; y += 32)
            rect(x + 6, (y + j * 11 + Math.floor(t * 36)) % 128, 4, 9, c);
          for (let y of [8, 105]) {
            rect(x - 1, y, 20, 10, black);
            rect(x, y + 1, 18, 5, rim);
          }
        }
      } else if (k === 4) {
        for (let j = 0; j < 32; j++) {
          let a = (j * Math.PI) / 16,
            u = Math.cos(a),
            v = Math.sin(a);
          line(64, 64, 64 + 92 * u, 64 + 92 * v, 5, black);
          line(64, 64, 64 + 92 * u, 64 + 92 * v, 2, '#963d36');
        }
        wheel(64, 64, 51, -t * 0.14);
        for (let [r, c] of [
          [40, black],
          [37, '#61232b'],
          [31, '#af4031'],
          [26, black],
        ])
          disc(64, 64, r, c);
        let { dx, dy, locks, open } = eyePose(poseView);
        let blink = Math.min(1, Math.abs(Math.sin(t * 0.65)) * 10);
        let ax = 64 - Math.round(Math.max(-1, Math.min(1, dx * 1.6)) * (locks[dx > 0 ? 0 : 1] ? 0 : 15));
        let ay = 64 - Math.round(Math.max(-1, Math.min(1, dy * 1.6)) * (locks[dy > 0 ? 2 : 3] ? 0 : 12));
        for (let i = 0; i < 4; i++) {
          let x = [13, 115, 64, 64][i],
            y = [64, 64, 13, 115][i];
          disc(x, y, 9, black);
          disc(x, y, 7, locks[i] ? gold : '#913933');
          disc(x, y, 4, iron);
          if (locks[i]) rect(x - 6, y - 2, 12, 4, ivory);
        }
        if (!open) {
          for (let j = -38; j <= 38; j++) {
            let w = Math.sqrt(1 - (j / 38) ** 2),
              top = Math.round(w * (locks[2] ? 32 : 21 * blink)),
              bottom = Math.round(w * (locks[3] ? 32 : 21 * blink));
            for (let y = 64 - top; y <= 64 + bottom; y++) {
              let dist = Math.hypot(j + 64 - ax, y - ay);
              rect(
                j + 64,
                y,
                1,
                1,
                dist < 9
                  ? black
                  : dist < 12
                    ? '#ab422b'
                    : dist < 16
                      ? '#ff9b40'
                      : Math.abs(j) > 31
                        ? '#c37851'
                        : ivory,
              );
            }
          }
          rect(ax - 5, ay - 6, 4, 4, ivory);
        } else disc(64, 64, 39, black);
      } else if (k >= 10 && k <= 13) {
        let i = k - 10,
          pose = eyePose(poseView),
          locked = pose.locks[i],
          m = poseView.tool;
        let q = locked ? 1 : m?.i === i ? m.q : 0,
          slack = pose.pull[i],
          red = locked ? gold : '#df5141';
        let shake = poseView.strain?.i === i && t - poseView.strain.t < 0.4;
        let point = (x, y) =>
          i === 0 ? [128 - y, x] : i === 1 ? [y, x] : i === 2 ? [x, 128 - y] : [x, y];
        let prev = point(64, 0);
        for (let j = 1; j <= 16; j++) {
          let bend =
            Math.sin((j * Math.PI) / 16) *
            (slack * 30 + (1 - slack) * Math.sin(t * 35 + j * 0.9) * (shake ? 9 : 1));
          let next = point(64 + bend, j * 4);
          line(...prev, ...next, 8, '#61232b');
          line(...prev, ...next, 4, red);
          prev = next;
        }
        if (i === 0) {
          let a = m?.i === 0 ? m.travel : q * 3.7;
          wheel(64, 64, 43, a);
          let x = 64 + 39 * Math.cos(a),
            y = 64 + 39 * Math.sin(a);
          line(64, 64, x, y, 8, gold);
          disc(x, y, 10, black);
          disc(x, y, 8, ivory);
        } else if (i === 1 || i === 2) {
          let y = Math.round(i === 1 ? 32 + q * 61 : 94 - q * 60);
          for (let x of [29, 94]) {
            rect(x, 16, 6, 96, rim);
            rect(x + 1, 16, 2, 96, ivory);
          }
          if (i === 1) {
            rect(56, 12, 16, y - 8, rim);
            rect(58, 12, 4, y - 8, ivory);
          } else
            for (let j = 12; j < y; j += 8) {
              rect(45, j, 6, 6, gold);
              rect(77, j, 6, 6, gold);
            }
          rect(20, y - 16, 88, 32, iron);
          rect(21, y - 15, 86, 28, gold);
          rect(24, y - 12, 80, 22, '#734231');
          for (let j = -1; j <= 1; j++) line(54, y - 4 * j, 75, y - 4 * j, 2, ivory);
          if (i === 2) for (let x = 28; x < 104; x += 12) line(x, y + 14, x + 7, y + 6, 5, black);
        } else {
          for (let side of [-1, 1]) {
            let x = 64 + side * (4 + q * 30);
            rect(x - (side < 0 ? 36 : 0), 33, 36, 64, rim);
            for (let j = 38; j <= 92; j += 12) rect(x - (side < 0 ? 4 : 3), j, 7, 6, ivory);
            rect(x + side * 18 - 6, 40, 12, 49, gold);
            rect(x + side * 18 - 2, 43, 4, 43, ivory);
          }
        }
        // The ratchet physically lifts out of the way as the tendon goes slack.
        for (let side of [-1, 1]) {
          let y = 64 + side * (locked ? 43 : 32 + slack * 27);
          rect(48, y - 5, 32, 11, black);
          rect(50, y - 4, 28, 8, locked ? gold : '#8f3433');
          rect(52, y - 4, 24, 2, locked ? ivory : '#ff7960');
        }
        if (locked) {
          rect(36, 59, 56, 11, black);
          rect(38, 60, 52, 7, gold);
          disc(64, 64, 7, ivory);
          disc(64, 64, 4, iron);
        }
      } else if (k >= 5 && k <= 7) {
        const color = ['#ffd990', '#c0fff3', '#ff9164'][k - 5];
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 12, 128, 104);
        ctx.rect(0, 0, 128, 1);
        ctx.rect(0, 127, 128, 1);
        ctx.clip();
        rect(40, Math.floor(t * 120) % 128, 35, 19, color);
        ctx.restore();
      } else if (k === 9 || k >= 14) {
        for (let y = 17; y < 116; y += 24)
          for (let x = 10; x < 119; x += 16) {
            rect(x, y, 11, 18, black);
            rect(x + 2, y + 2, 6, 12, Math.sin(t * 2 + x + y) > 0.65 ? '#ec994f' : '#593232');
          }
      }
      ctx.restore();
    }
  }
  const data = [];
  function quad(a, b, c, d, k, l = 1) {
    const uv =
      k < 0
        ? [-(a[0] + 0.5) / 960, (a[1] + 0.5) / 594, -(c[0] - 0.5) / 960, (c[1] - 0.5) / 594]
        : [
            ((k % 4) * 128 + 0.5) / 512,
            (Math.floor(k / 4) * 128 + 0.5) / 512,
            ((k % 4) * 128 + 127.5) / 512,
            (Math.floor(k / 4) * 128 + 127.5) / 512,
          ];
    let [u, v, U, V] = uv;
    const along =
      k >= 5 &&
      k <= 8 &&
      Math.abs(c[0] - a[0]) + Math.abs(c[2] - a[2]) > 2 * Math.max(1, Math.abs(c[1] - a[1])) &&
      Math.abs(b[0] - a[0]) + Math.abs(b[2] - a[2]) > 24;
    for (let [pt, x, y] of [
      [a, u, v],
      [b, U, v],
      [c, U, V],
      [a, u, v],
      [c, U, V],
      [d, u, V],
    ])
      data.push(...pt, along ? u + y - v : x, along ? v + x - u : y, l);
  }
  const parts = [];
  function box(x, y, z, w, h, d, f = 0, s = 8, b = f, top = 0) {
    parts.push({ start: data.length, x: x + w / 2, y: y + h / 2, z: z + d / 2, w, h, iris: b === 4 });
    let X = x + w,
      Y = y + h,
      Z = z + d;
    let A = [x, y, z],
      B = [X, y, z],
      C = [X, Y, z],
      D = [x, Y, z],
      E = [x, y, Z],
      F = [X, y, Z],
      G = [X, Y, Z],
      H = [x, Y, Z];
    quad(A, B, C, D, f);
    quad(F, E, H, G, b, 0.95);
    quad(E, A, D, H, s, 0.85);
    quad(B, F, G, C, s, 0.78);
    quad(E, F, B, A, top, 1.08);
    quad(D, C, G, H, top, 0.61);
  }
  // Offset buttresses, flywheels, organ pipes and suspended counterweights.
  for (let [x, y, d, k] of [
    [0, 198, 256, 1],
    [320, 198, 435, 3],
    [640, 198, 314, 1],
    [640, 0, 204, 2],
    [640, 396, 239, 3],
  ])
    box(x, y, 0, 320, 198, d, -1, k, k, 0);
  box(86, 96, 132, 174, 102, 183, 9, 0, 1);
  box(111, 51, 178, 120, 45, 91, 0, 9);
  box(64, 396, 80, 200, 94, 142, 2, 0, 9);
  box(102, 490, 110, 120, 47, 83, 0, 9);
  box(420, 60, 258, 172, 138, 141, 1, 2, 9);
  box(390, 396, 267, 204, 121, 147, 3, 0, 1);
  box(588, 96, 318, 260, 352, 136, 2, 1, 9);
  box(482, 133, 458, 284, 284, 70, 0, 3, 4);
  box(523, 170, 447, 200, 200, 20, 8);
  box(158, 236, 255, 194, 122, 142, 0, 3, 1);
  box(787, 90, 201, 125, 108, 116, 8, 1, 0);
  box(730, 396, 237, 157, 150, 99, 0, 1, 2);
  for (let i = 0; i < 7; i++) {
    let h = 52 + ((i * 37) % 109),
      x = 302 + i * 20;
    box(x, 198 - h, 242, 14, h, 16, 5, 5);
    box(x - 2, 198 - h, 240, 18, 8, 20, 8);
  }
  for (let i = 0; i < 5; i++) {
    let h = 55 + ((i * 23) % 74),
      x = 290 + i * 17;
    box(x, 396, 130, 6, h, 8, 8, 8);
    box(x - 4, 396 + h, 126, 14, 32, 16, 5, 8);
  }
  for (let i = 0; i < 3; i++) {
    let z = 46 + i * 24,
      h = 92 + i * 18,
      x = 150 + i * 23;
    box(x, h, z, 14, 198 - h, 14, 6, 6);
    box(x, h, z, 640 - x, 14, 14, 6, 6, 6, 6);
    let y = 428 + i * 21;
    box(274 + i * 24, 396, z, 14, y - 382, 14, 5, 5);
    box(274 + i * 24, y, z, 366 - i * 24, 14, 14, 5, 5, 5, 5);
  }
  for (let i = 0; i < 4; i++) {
    let x = 65 + i * 24,
      y = 246 + i * 31;
    box(x, 256, 256, 15, y - 238, 15, 7, 7);
    box(x, y, 256, 15, 15, 54, 7, 7, 7, 7);
    box(x, y, 310, 482 - x, 15, 15, 7, 7, 7, 7);
    box(913 - i * 20, 337, 314, 13, 96 + i * 24, 13, 6, 6);
  }
  for (let i = 0; i < 3; i++) {
    box(675 + i * 32, 12, 204, 24, 84, 24, 5, 5);
    box(675 + i * 32, 12, 228, 24, 24, 131, 5, 5, 5, 5);
    box(675 + i * 32, 12, 359, 24, 84, 24, 5, 5);
  }
  // The exposed cable bends under its own weight when the eye turns.
  function tendons(poseView = orbit, time = roomTime) {
    const switches=searchState();
    for(const [i,part] of searchPositions().entries()){
      const travel=switches[i] ? 16 : poseView.tool?.switchIndex===i ? poseView.tool.travel : 0;
      const plate=(x,y,w,h,rise,k,l)=>quad(
        switchPoint(part,x,y,rise),switchPoint(part,x+w,y,rise),
        switchPoint(part,x+w,y+h,rise),switchPoint(part,x,y+h,rise),k,l);
      plate(-19,-8,38,16,0,8,.74);
      plate(-13+travel,-5,10,10,2,8,switches[i]?-.7:-1.45);
      if (switches[i]) continue;
      const light = switchSpot(poseView, part);
      const flash = 1 - smoothHull((time-(poseView.searchFlash ?? -10))/1.85);
      for (let j=0; j<9; j++) {
        const age = ((time*(.8+j*.025)+j*.371+i*.63)%1+1)%1;
        const glow = (1-age*.74) * Math.max(light,flash*.94);
        if (glow < .13) continue;
        const side = Math.sin(i*18+j*7.9);
        const lift = Math.cos(i*13+j*4.6);
        const size = 2.4 + (j%4)*.85 + glow*2.6;
        plate(-8+side*(3+age*26),lift*(2+age*22),size,size,4+age*106,8,-2-glow);
      }
    }
    let pose = eyePose(poseView);
    for (let i = 0; i < 4; i++) {
      let dx = [1, -1, 0, 0][i],
        dy = [0, 0, -1, 1][i],
        end = doors[i][0];
      let rest = pose.locks[i],
        slack = pose.pull[i],
        shake = poseView.strain?.i === i && time - poseView.strain.t < 0.4;
      let prev;
      for (let j = 0; j <= 16; j++) {
        let u = j / 16,
          sag = Math.sin(u * Math.PI),
          wobble = rest ? 0 : (shake ? 9 : 2) * (1 - slack) * Math.sin(j * 0.7 + time * 31);
        let x = (624 + dx * 107) * (1 - u) + end[0] * u + (dy ? slack * 32 : 0) * sag;
        let y = (275 + dy * 107) * (1 - u) + end[1] * u + (dx ? slack * 45 : 0) * sag;
        let z = 540 - 6 * u + sag * (slack * 25 + wobble);
        let w = rest ? 6 : 9;
        let row = [
          [x - dy * w, y + dx * w, z],
          [x, y, z + 6],
          [x + dy * w, y - dx * w, z],
        ];
        if (prev)
          for (let k = 0; k < 2; k++)
            quad(prev[k], prev[k + 1], row[k + 1], row[k], rest ? 5 : 7, k ? 0.78 : 1.28);
        prev = row;
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    let [x, y, z] = doors[i][0];
    if (i < 2) box(i ? x + 1 : x - 131, y - 96, z - 96, 130, 192, 192, 8, 8, 0);
    else box(x - 96, i === 2 ? y + 1 : y - 120, z - 96, 192, 119, 192, 8, 8, 0);
    quad(
      ...[
        [0, 0],
        [128, 0],
        [128, 128],
        [0, 128],
      ].map(([u, v]) => doorPoint(i, u, v)),
      10 + i,
    );
    const lampNormal = [[1,0,0],[-1,0,0],[0,-1,0],[0,1,0]][i];
    const lampFace = (u, v, w, h, depth, material, light) =>
      quad(...[[u,v],[u+w,v],[u+w,v+h],[u,v+h]].map(([x,y]) =>
        doorPoint(i, x, y).map((value, axis) => value + lampNormal[axis] * depth)), material, light);
    lampFace(48, 3, 32, 12, 2, 8, .8);
    lampFace(51, 6, 26, 6, 3, 8, -4);
  }
  const fixed = data.length;
  return { atlas, paint, data, fixed, tendons, parts };
}

function hullRumble() {
  if (!sound || !window.AudioContext || orbit.reduced) return;
  const a = (fxAudio ??= new AudioContext()),
    t = a.currentTime;
  const gain = a.createGain(),
    filter = a.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 185;
  filter.Q.value = 3;
  filter.connect(gain);
  gain.connect(soundOutput(a));
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(0.052, t + 0.62);
  gain.gain.linearRampToValueAtTime(0.024, t + 2.9);
  gain.gain.linearRampToValueAtTime(0, t + 4.5);
  for (let frequency of [43, 64, 87]) {
    const osc = a.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = frequency;
    osc.frequency.exponentialRampToValueAtTime(frequency * 0.51, t + 4.3);
    osc.connect(filter);
    osc.start(t);
    osc.stop(t + 4.55);
  }
  orbit.rumble = gain;
}
let lastView,
  hullDraw,
  orbit = null,
  unavailable = false;
const tunnelView = [Math.PI - Math.asin(144 / 1490), Math.asin(22 / 1490), 0.94];
const unlockedHull = () => grown() && limbs().done.every(Boolean) && limbs().projected;
const hullUnit = (x) => Math.max(0, Math.min(1, x));
const smoothHull = (x) => {
  x = hullUnit(x);
  return x * x * (3 - 2 * x);
};
// La façade reste au format d'origine. Le champ 3D s'étend sur les côtés.
const hullFront = document.createElement('canvas');
hullFront.width = 960;
hullFront.height = 594;
const hullFrontPen = hullFront.getContext('2d',{alpha:false});
function fitHull() {
  const full = !!orbit && !['inside','pull'].includes(orbit.mode);
  const was = document.body.classList.contains('hull');
  if (!full && !was) return;
  if (full !== was) document.body.classList.toggle('hull',full);
  const ratio = full ? innerWidth / Math.max(1,innerHeight) : 960/594;
  const w = Math.round(Math.max(960,594*ratio));
  const h = Math.round(Math.max(594,960/ratio));
  if (world.width !== w || world.height !== h) {
    world.width = w;
    world.height = h;
    pen.imageSmoothingEnabled = false;
  }
}
function drawHullQuake(o) {
  const t = o.t;
  if (t >= o.nextFall) {
    o.nextFall += 1.17;
    haptic([82,42,128,64,75]);
    if (sound && fxAudio?.state === 'running') {
      workshopVoice(soundOutput(fxAudio),'forestCollapse',.62+.07*t,.38);
      workshopVoice(soundOutput(fxAudio),'press',.5+.06*t,.32);
    }
  }
  const shake = (4 + 7*Math.sin(t*5)**2) * Math.min(1,t*5);
  pen.drawImage(world,Math.round(shake*Math.sin(t*88))-12,Math.round(shake*Math.cos(t*57))-12,984,618);
  for (let i=0;i<130;i++) {
    const age = (t*(.68+i%7*.07)+i*.419)%1;
    const x = Math.round((i*137+age*Math.sin(i)*66+960)%960);
    const y = Math.round(age*age*640);
    const r = 2+i%8;
    pen.fillStyle = i%3 ? '#211e23' : '#655044';
    pen.fillRect(x,y,r,r+2);
    pen.fillStyle = i%4 ? '#ba885f' : '#ffe4a8';
    pen.fillRect(x,y,r,1);
  }
  pen.fillStyle = 'rgba(255,244,207,'+smoothHull((t-4.77)/.23)+')';
  pen.fillRect(0,0,960,594);
}
function openHull() {
  if (paused || devMode || fly || grip || !wide || !unlockedHull()) return;
  if (orbit) {
    closeHull(-1);
    return;
  }
  if (!hullDraw) {
    try {
      hullDraw = makeHull();
    } catch (e) {
      console.warn(e);
    }
    if (!hullDraw) {
      unavailable = true;
      message('Vue extérieure indisponible · WebGL désactivé');
      return;
    }
  }
  look(-1, true);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced) lens.anim.d = lens.z > 0.34 ? (net.exterior ? 0.54 : 1.65) : 0.01;
  orbit = { a: 0, b: 0, z: 1, t: 0, mode: 'pull', points: new Map(), reduced, firstReveal: !net.exterior };
  if (net.exterior) clank(127, 0.32);
  else if (!reduced) {
    orbit.quake = lens.anim;
    orbit.nextFall = 0;
    lens.anim = null;
    hullRumble();
  }
}
function closeHull(id) {
  const o = orbit;
  if (!o || paused || !['free', 'inside', 'pass'].includes(o.mode)) return;
  if (o.mode === 'inside' && (night || !ending().walk)) return;
  if (o.mode === 'inside' || o.mode === 'pass') {
    if (!hullDraw) {
      try {
        hullDraw = makeHull();
      } catch {}
      if (!hullDraw) {
        message('Vue extérieure indisponible · WebGL désactivé');

        return;
      }
    }
    rememberWalker();
    ending().here = false;
    clearHands();
    bench = false;
    o.mode = ending().walk ? 'leaveScreen' : 'free';
    o.t = 0;
    o.align = 0;
    o.points.clear();
    o.a = Math.PI - 0.38;
    o.b = 0.19;
    o.z = 0.72;
    o.rumble?.disconnect();
    wheelDelay = performance.now() + 550;
    write();
    clank(96, 0.4);
    return;
  }
  if (o.mode === 'free') lastView = [Math.atan2(Math.sin(o.a), Math.cos(o.a)), o.b, o.z];
  o.rumble?.disconnect();
  o.mode = 'return';
  o.id = id;
  o.t = 0;
  o.points.clear();
  o.from = [Math.atan2(Math.sin(o.a), Math.cos(o.a)), o.b, o.z, o.f ?? 0];
  clank(127, 0.48);
}
function hullTick() {
  if (!unlockedHull()) {
    lastView = null;
    orbit = null;
  }
}
function drawHull(dt) {
  let o = orbit;
  if (!o || !wide) return;
  if (!sound || paused) o.rumble?.disconnect();
  o.t += paused ? 0 : dt;
  if (o.mode === 'pull') {
    if (o.quake) {
      drawHullQuake(o);
      if (o.t >= 5) {
        lens.anim = o.quake;
        o.quake = null;
        o.t = 0;
        haptic(165);
      }
      return;
    }
    if (o.firstReveal && o.t < .65) {
      pen.fillStyle = 'rgba(255,244,207,'+(1-smoothHull(o.t/.65))+')';
      pen.fillRect(0,0,960,594);
    }
    if (lens.anim || (o.firstReveal && !o.reduced && o.t < .65)) return;
    hullFrontPen.drawImage(world,0,0);
    o.frontDirty = true;
    o.t = 0;
    if (net.exterior) o.mode = 'resume';
    else {
      o.mode = 'turn';

    }
  }
  if (o.mode === 'resume') {
    let u = o.reduced ? 1 : smoothHull(o.t / 0.72);
    let [a, b, z] = lastView ?? [-0.68, 0.31, 0.605];
    o.f = u;
    o.a = a * u;
    o.b = b * u;
    o.z = 1 + (z - 1) * u;
    if (u === 1) {
      o.mode = 'free';
      write();
    }
  }
  if (o.mode === 'turn') {
    const u = o.reduced ? 1 : smoothHull(o.t / 8);
    o.f = smoothHull(u * 1.65);
    o.a = -.68 * u;
    o.b = .31 * u;
    o.z = 1 - .395 * u;
    if (u >= 1) {
      o.mode = 'free';
      net.exterior = true;
      write();

    }
  }
  if (o.mode === 'return') {
    let u = o.reduced ? 1 : hullUnit(o.t / 1.05),
      v = 1 - smoothHull(u);
    o.a = o.from[0] * v;
    o.b = o.from[1] * v;
    o.z = 1 + (o.from[2] - 1) * v;
    o.f = o.from[3] * v;
    if (!v) {
      orbit = null;
      world.style.cursor = 'default';
      net.exterior = true;
      write();
      look(o.id);
      return;
    }
  }
  if (o.mode === 'leaveScreen' || o.mode === 'enterScreen') {
    const entering = o.mode === 'enterScreen';
    const u = o.reduced ? 1 : hullUnit(o.t / 0.85);
    const k = entering ? u : 1 - u;
    const [a, b, z] = entering ? o.from : tunnelView;
    const align = smoothHull(k * 3);
    o.a = a + Math.atan2(Math.sin(tunnelView[0] - a), Math.cos(tunnelView[0] - a)) * align;
    o.b = b + (tunnelView[1] - b) * align;
    o.z = z;
    o.travel = k;
    if (u === 1) {
      o.mode = entering ? 'inside' : 'free';
      o.t = 0;
      write();
      if (entering) {
        pen.imageSmoothingEnabled = false;
        endFrame(0.001);
        return;
      }
    }
  }
  fitHull();
  pen.save();
  pen.translate((world.width-960)/2,(world.height-594)/2);
  if (o.f < .25) {
    pen.fillStyle = '#08090e';
    pen.fillRect(480-world.width/2,297-world.height/2,world.width,world.height);
    pen.drawImage(hullFront,0,0);
  }
  pen.globalAlpha = smoothHull(o.f * 4);
  if (!paused && o.mode === 'free') {
    resetSearchLocks(o);
    soundSearchBeacon(o);
  }
  const impact = roomTime - (o.searchFlash ?? -10);
  if (!paused && o.mode === 'free' && o.searchRecoil) {
    const {from, to} = o.searchRecoil;
    const u = hullUnit(impact / .55);
    const recoil = 1 - (1 - u) ** 4;
    o.z = from + (to - from) * recoil;
    if (u === 1) delete o.searchRecoil;
  }
  if (!o.reduced && impact >= 0 && impact < 1.28) {
    // Impacts irréguliers suivis d'un grondement décroissant.
    const tick = Math.floor(impact*27);
    const falloff = Math.exp(-impact*2.9)*(1-smoothHull((impact-.85)/.43));
    const dx = Math.sin(tick*18.73+.8), dy = Math.cos(tick*13.39);
    pen.translate(480+dx*54*falloff,297+dy*34*falloff);
    pen.rotate(dy*.038*falloff);
    pen.scale(1+.15*falloff,1+.15*falloff);
    pen.translate(-480,-297);
  }
  if (!o.reduced) {
    const moving = Math.max(0,1-(roomTime-(o.latchMotion ?? -10))/.17);
    const slam = Math.max(0,1-(roomTime-(o.latchImpact ?? -10))/.23);
    const complete = Math.max(0,1-(roomTime-(o.searchComplete ?? -10))/.62);
    const wobble = 4*moving + 9*slam + 6*complete;
    if (wobble) pen.translate(wobble*Math.sin(roomTime*78),wobble*.64*Math.cos(roomTime*103));
  }
  if (!net.awakening?.walk) pupilPath(o, paused ? 0 : dt);
  if (o.mode === 'inside') innerRoom(pen, roomTime, o);
  else {
    hullDraw(o.a, o.b, o.z, o.f, roomTime, o.pupilGrip || (o.touch && o.tool?.ring != null) ? hullProject(o,[624,275,528]) : o.lightPointer);
    drawPupil(o);
    if (o.touchSwitch != null) {
      const [x,y] = hullProject(o,searchPositions()[o.touchSwitch].at);
      const r = 30*world.width/world.clientWidth;
      pen.beginPath();
      pen.arc(x,y,r+3*Math.sin(roomTime*9),0,Math.PI*2);
      pen.lineWidth = 3;
      pen.strokeStyle = '#baffc4';
      pen.stroke();
    }
    if (!o.reduced) drawHatchBurst(o,pen);
  }
  pen.restore();
}
function hullPanel(x, y) {
  let o = orbit,
    c = Math.cos(o.a),
    s = Math.sin(o.a),
    h = Math.cos(o.b),
    v = Math.sin(o.b);
  // Intersect the touch ray with the five panels on the original facade.
  let X = (x - 480) / o.z,
    Y = (y - 297) / o.z;
  let d = (-224 - s * X + c * v * Y) / (c * h + (s * X - c * v * Y) / 1490);
  if (c * h + (s * X - c * v * Y) / 1490 <= 0) return;
  let k = 1 + d / 1490;
  let a = 480 + (c * X + s * v * Y) * k - s * h * d,
    b = 297 + h * Y * k + v * d;
  return zoneAt(a * 3, b * 3 - 594);
}
function zoomHull(o, ratio, x, y) {
  if (o.mode !== 'free') return;
  delete o.searchRecoil;
  o.z = Math.max(0.36, Math.min(1.65, o.z * ratio));
  if (ratio <= 1 || o.z < 1.04 || (o.points.size === 2 && o.z < Math.min(1.65, o.pinchStart * 1.14)))
    return;
  const facing = Math.cos(o.a) * Math.cos(o.b);
  if (facing > 0.48) {
    const panel = hullPanel(x, y);
    if (panel >= 0) closeHull(panel);
  } else if (facing < -0.5 && net.awakening?.walk) {
    o.from = [o.a, o.b, o.z];
    o.points.clear();
    o.mode = 'enterScreen';
    o.t = 0;
    ending().here = true;
    wheelDelay = performance.now() + 700;
    write();
    clank(144, 0.36);
  }
}
function screenGesture(e, o, x, y) {
  if (e.type === 'wheel') {
    if (e.deltaY > 0 && performance.now() >= wheelDelay) closeHull(-1);
    return true;
  }
  if (e.pointerType !== 'touch') return false;
  const pts = o.points;
  if (e.type === 'pointerdown') {
    pts.set(e.pointerId, [x, y]);
    if (pts.size === 2) {
      const [[a, b], [c, d]] = [...pts.values()];
      o.span = behind() && Math.max(b, d) >= 381 ? 0 : Math.hypot(a - c, b - d);
      if (ending().walk && !behind() && Math.min(b, d) < 450) {
        clearHands();
        return true;
      }
    }
  } else if (e.type === 'pointermove' && pts.has(e.pointerId)) {
    pts.set(e.pointerId, [x, y]);
    if (pts.size === 2) {
      const [[a, b], [c, d]] = [...pts.values()];
      if (Math.hypot(a - c, b - d) < o.span * 0.72 && o.span > 60) {
        closeHull(-1);
        return true;
      }
    }
  } else if (e.type === 'pointercancel' || e.type === 'pointerup') pts.delete(e.pointerId);
  return false;
}
function touchSearch(o,x,y) {
  if (searchReady() || o.searchReject != null || o.pinchActive) return null;
  let index = null, best = (o.touchSwitch != null ? 28 : 19)*world.width/world.clientWidth;
  for (const [i,part] of searchPositions().entries()) {
    if (searchState()[i]) continue;
    const center = hullProject(o,part.at);
    if (!switchUV(o,part,...center)) continue;
    const distance = Math.hypot(center[0]-x,center[1]-y);
    if (distance < best) { best=distance; index=i; }
  }
  if (index != null && o.touchSwitch !== index) haptic(23);
  return index;
}
function hullInput(e) {
  let o = orbit;
  if (!o || e.target !== world) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (paused || devMode || !['free', 'inside'].includes(o.mode)) return;
  let r = world.getBoundingClientRect(),
    x = 480 + ((e.clientX-r.left)/r.width-.5) * (inEye() ? 960 : world.width),
    y = 297 + ((e.clientY-r.top)/r.height-.5) * (inEye() ? 594 : world.height);
  if (o.mode === 'free') {
    if (e.type === 'pointerdown' || e.type === 'pointermove') o.lightPointer = [x, y];
    if (e.type === 'pointerleave' || e.type === 'pointercancel' ||
        (e.type === 'pointerup' && e.pointerType !== 'mouse')) {
      o.lastLight = o.lightPointer;
      o.afterglow = roomTime + .95;
      o.lightPointer = null;
    }
    if (e.type === 'pointerleave') return;
  }
  let pts = o.points,
    id = e.pointerId;
  if (o.mode === 'inside') {
    if (e.type === 'pointerdown') world.setPointerCapture(id);
    if (onSilkRoad()) return silkInput(e, (x * 2) / 3, (y * 2) / 3);
    if (screenGesture(e, o, x, y)) return;
    eyeControl(e, x / 3, y / 3);
    return;
  }
  if (e.type === 'wheel') {
    if (performance.now() >= wheelDelay)
      zoomHull(o, Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.002)), x, y);
    return;
  }
  if (e.type === 'pointerdown') {
    world.setPointerCapture(id);
    pts.set(id, [x, y]);
    o.start = [x, y];
    o.touch = e.pointerType === 'touch';
    o.pinchActive = pts.size > 1;
    o.touchSwitch = null;
    o.drag = pts.size > 1;
    if (pts.size === 2) {
      o.pinchStart = o.z;
      o.tool = null;
    }
    o.tool = null;
    o.pupilGrip = !o.drag && !net.awakening?.walk && !retina().entered &&
      eyePose(o).open && eyePose(o).back > .72 && opticalPath(o).aligned &&
      (o.touch || Math.hypot(...pupilPoint(o,x,y)) < 46);
    if (o.touch && !o.drag && !net.awakening?.walk) o.touchSwitch = touchSearch(o,x,y);
    if (!net.awakening?.walk && !o.drag && !o.pupilGrip &&
        !(o.touch ? o.touchSwitch != null : catchSearchSwitch(o,x,y)) &&
        eyePose(o).back > -.12 && !catchMirror(o,x,y)) catchTendon(o,x,y);
    world.style.cursor = 'grabbing';
    return;
  }
  if (!pts.has(id)) {
    if (e.type === 'pointermove' && e.pointerType === 'mouse') {
      const canGrab = !retina().entered && eyePose(o).open && eyePose(o).back > .72 &&
        opticalPath(o).aligned && Math.hypot(...pupilPoint(o,x,y)) < 46;
      world.style.cursor = canGrab ? 'grab' : '';
    }
    return;
  }
  if (e.type === 'pointermove') {
    let [a, b] = pts.get(id);
    if (pts.size === 1) {
      if (Math.hypot(x - o.start[0], y - o.start[1]) > 6) o.drag = true;
      if (o.touch && !o.tool && !net.awakening?.walk)
        o.touchSwitch = touchSearch(o,x,y);
      if (o.touchSwitch != null) o.lightPointer = hullProject(o,searchPositions()[o.touchSwitch].at);
      else if (o.tool?.switchIndex != null) slideSearchSwitch(o,x,y);
      else if (o.tool?.ring != null) turnMirror(o,x,y);
      else if (o.tool) pullTendon(o, x, y);
      else if (o.drag) {
        const speed = o.pupilGrip ? (o.touch ? -.0027 : -.0035) : .006;
        o.a += (x - a) * speed;
        o.b = Math.max(-1.48, Math.min(1.48, o.b - (y - b) * speed));
      }
    } else if (pts.size === 2) {
      let [u, v] = [...pts].find(([j]) => j !== id)[1];
      zoomHull(
        o,
        Math.hypot(x - u, y - v) / Math.max(1, Math.hypot(a - u, b - v)),
        (u + x) / 2,
        (v + y) / 2,
      );
      if (o.mode !== 'free') return;
    }
    pts.set(id, [x, y]);
  } else {
    pts.delete(id);
    if (o.touchSwitch != null) {
      if (e.type === 'pointerup' && touchSearch(o,x,y) === o.touchSwitch)
        activateSearchSwitch(o,o.touchSwitch);
      o.touchSwitch = null;
      o.drag = true;
    }
    o.pupilGrip = false;
    world.style.cursor = 'grab';
    if (!o.drag && !o.tool && e.type === 'pointerup') {
      const panel = hullPanel(x, y);
      if (panel >= 0) closeHull(panel);
    }
    o.tool = null;
  }
}
for (let event of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerleave', 'wheel', 'click'])
  field.addEventListener(event, hullInput, { capture: true, passive: false });

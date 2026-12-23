/* LUZ · sombras reales del sol, bruma con dirección, revelado de película, follaje que se mece y agua de río.
   Todo va sobre los materiales comunes de three r128 (se cambian sus trozos de shader), sin pasadas de pantalla completa: en el teléfono cuesta poco.
   Calidad: baja sin sombras · media 1024 px y cuadro por medio · alta 2048 px, bordes suaves y más alcance */
'use strict';
const LUZ = { on: 0, q: -1, cu: 0, len: 0, no: 0, U: { lzD: { value: new T.Vector3(0, 1, 0) }, lzA: { value: new T.Vector3(0, 1, 0) }, lzS: { value: new T.Color(0) }, lzB: { value: new T.Vector3(0, 0, 0) }, lzT: { value: 0 } } };
/* bruma baja por hora: cuánta y hasta qué altura */
const BRUMA = { noche: [.3, 3], alba: [.42, 3.5], alba2: [.5, 3.5], manana: [.3, 3], gris: [.24, 3], campo: [.16, 2.6], tarde: [.24, 3], bodega: [0, 1] };
{
  const C = T.ShaderChunk, F = '\n#ifdef USE_FOG\n';
  C.fog_pars_vertex += F + 'varying vec3 vLZ;\n#endif'; C.fog_vertex += F + 'vLZ = mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = GRADO + C.fog_pars_fragment + F + 'varying vec3 vLZ;uniform vec3 lzD,lzA,lzS,lzB;\n#endif';
  /* lzB: cantidad, altura y altura de la cámara */
  C.fog_fragment = '#ifdef USE_FOG\nfloat lzl=length(vLZ);vec3 lzr=vLZ/max(lzl,.001);float lzk=max(dot(lzr,lzD),0.);vec3 lzf=fogColor+lzS*(pow(lzk,6.)*.35+pow(lzk,2.)*.06);float lzy=lzB.z+dot(vLZ,lzA);float lzn=lzB.x*(1.-exp(-max(lzl-6.,0.)*.022))*(1.-smoothstep(-.5,lzB.y,lzy));gl_FragColor.rgb=mix(gl_FragColor.rgb,lzf,max(smoothstep(fogNear,fogFar,fogDepth),lzn));\n#endif\ngl_FragColor.rgb=lzG(gl_FragColor.rgb);';
  C.begin_vertex += '\n#ifdef LZ_HOJA\n{float w=uv.y;w*=w;float a=lzT*1.35+position.x*.35+position.z*.27,b=lzT*4.3+position.x*2.1+position.y*1.7;transformed.x+=(sin(a)*.05+sin(b)*.014)*w;transformed.z+=(cos(a*.83)*.04+cos(b*1.13)*.012)*w;}\n#endif'; C.uv_pars_vertex += '\n#ifdef LZ_HOJA\nuniform float lzT;\n#endif';
  /* borde de la zona con sombra: se apaga de a poco; y en calidad media, una carpa de 4×4 bien suave */
  const a = 'shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );'; let s = C.shadowmap_pars_fragment; const i = s.lastIndexOf(a); if (i < 0) console.warn('LUZ: cambió el shader de sombras'); else { s = s.slice(0, i) + 'vec2 lzp=shadowCoord.xy*shadowMapSize-.5,lzq=fract(lzp);lzp=(floor(lzp)+.5)/shadowMapSize;vec2 lze=1./shadowMapSize;shadow=0.;for(int lzi=-1;lzi<=2;lzi++){float lzw=lzi<0?1.-lzq.x:lzi>1?lzq.x:1.;for(int lzj=-1;lzj<=2;lzj++){float lzv=lzj<0?1.-lzq.y:lzj>1?lzq.y:1.;shadow+=lzw*lzv*texture2DCompare(shadowMap,lzp+vec2(float(lzi),float(lzj))*lze,shadowCoord.z);}}shadow/=9.;' + s.slice(i + a.length); const j = s.indexOf('return shadow;', i); s = s.slice(0, j) + 'vec2 lzo=abs(shadowCoord.xy-.5)*2.;shadow=mix(shadow,1.,smoothstep(.8,.98,max(lzo.x,lzo.y)));' + s.slice(j); C.shadowmap_pars_fragment = s; }
  /* la sombra es la del sol: no tiene que apagar una lámpara ni un fogonazo. La luz puntual pasa a la parte que la sombra no toca */
  { const L = C.lights_lambert_vertex, i = L.indexOf('#if NUM_POINT_LIGHTS'), j = L.indexOf('#endif', L.indexOf('unroll_loop_end', i)); if (i < 0 || j < 0) console.warn('LUZ: cambió el Lambert'); else C.lights_lambert_vertex = L.slice(0, i) + L.slice(i, j).replace('vLightFront +=', 'vIndirectFront +=').replace('vLightBack +=', 'vIndirectBack +=') + L.slice(j); }
  T.Material.prototype.onBeforeCompile = function (s) { if (!this.isShaderMaterial) Object.assign(s.uniforms, LUZ.U); };
}
/* máscara de las hojas en el mapa de sombras */
const _md = {}; const matSomH = (m) => _md[m.uuid] || (_md[m.uuid] = Object.assign(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: m.map, alphaTest: .42, side: T.DoubleSide }), { defines: { LZ_HOJA: 1 } }));
function calidadLuz() {
  const q = !REN || LUZ.no ? 0 : CAL.v; if (q === LUZ.q) return; LUZ.q = q; if (!REN) return; const S = SOL.shadow; REN.shadowMap.enabled = q > 0; REN.shadowMap.type = q > 1 ? T.PCFSoftShadowMap : T.BasicShadowMap; REN.shadowMap.autoUpdate = false; if (S.map) { S.map.dispose(); S.map = null; }
  LUZ.R = q > 1 ? 40 : 28; S.mapSize.set(q > 1 ? 2048 : 1024, q > 1 ? 2048 : 1024); Object.assign(S.camera, { left: -LUZ.R, right: LUZ.R, top: LUZ.R, bottom: -LUZ.R, near: 1, far: 190 }); S.camera.updateProjectionMatrix(); S.bias = q > 1 ? -.0007 : -.0011; S.normalBias = q > 1 ? .035 : .06;
  for (const k in MAT) MAT[k].needsUpdate = true; ESC.traverse((m) => { if (m.isMesh) for (const x of [].concat(m.material)) x.needsUpdate = true; }); horaLuz(MUN.hora);
}
function horaLuz(k) {   /* la llama hora() */
  const H = HORAS[k]; if (!H) return; const d = SOL.position.clone().normalize(); LUZ.U.lzS.value.setHex(H.s); const b = BRUMA[k] || [.2, 3]; LUZ.U.lzB.value.set(b[0], b[1], 0); LUZ.on = LUZ.q > 0 && k !== 'bodega'; SOL.castShadow = !!LUZ.on; /* un sol rasante no sirve para sombrear: se lo sube un poco */ if (LUZ.on && d.y < .34) { d.y = .34; d.normalize(); } LUZ.d = d; SOL.position.copy(d).multiplyScalar(100); SOL.target.position.set(0, 0, 0); SOL.intensity = H.i * (LUZ.on ? 1.14 : 1); CIE.intensity = H.ii * (LUZ.on ? 1.12 : k === 'bodega' ? 1.3 : 1); LUZ.t = 0; if (typeof _sm !== 'undefined' && _sm) _sm.opacity = LUZ.on ? .42 : 1;
}
const _lx = new T.Vector3(), _ly = new T.Vector3(), _lc = new T.Vector3();
function marcaLuz(o, fp) {   /* quién da sombra y quién la recibe; se revisa cada tanto porque entran y salen piezas */
  if (o === CIELO || !o.visible) return; if (o === FP.g) fp = 1; if (o.isMesh && !o._lz) { o._lz = 1; const m = Array.isArray(o.material) ? o.material[0] : o.material, luz = m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshStandardMaterial; if (luz && !m.transparent) { o.receiveShadow = true; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const e = o.matrixWorld.elements, r = o.geometry.boundingSphere.radius * hyp(e[0], e[1], e[2]); o.castShadow = !fp && !o.suelo && r > .13; if (m.defines && m.defines.LZ_HOJA) o.customDepthMaterial = matSomH(m); } else if (luz) o.receiveShadow = true; } const h = o.children; for (let i = 0; i < h.length; i++) marcaLuz(h[i], fp);
}
function pasoLuz(dt) {   /* justo antes de dibujar */
  const U = LUZ.U; CAM.updateMatrixWorld(); const V = CAM.matrixWorldInverse.copy(CAM.matrixWorld).invert(); U.lzT.value = RELOJ; U.lzD.value.copy(CIELO.material.uniforms.d.value).transformDirection(V); U.lzA.value.set(0, 1, 0).transformDirection(V); _lc.setFromMatrixPosition(CAM.matrixWorld); { const y = MUN.alt ? MUN.alt(_lc.x, _lc.z) || 0 : 0; LUZ.y0 = LUZ.y0 === undefined || Math.abs(y - LUZ.y0) > 9 ? y : lerp(LUZ.y0, y, Math.min(1, dt * .6)); U.lzB.value.z = _lc.y - LUZ.y0; }
  if (!LUZ.on) return; LUZ.t -= dt; if (LUZ.t <= 0) { LUZ.t = .4; marcaLuz(ESC, 0); }
  LUZ.cu++; if (LUZ.q === 1 && LUZ.cu % 2 && !LUZ.ya) return; LUZ.ya = 0;
  /* la caja de sombra va adelante de la cámara y avanza de a un texel, para que los bordes no hiervan */
  const e = CAM.matrixWorld.elements, h = hyp(e[8], e[10]) || 1, a = LUZ.R * .62; _lc.x -= e[8] / h * a * Math.min(1, h * 1.4); _lc.z -= e[10] / h * a * Math.min(1, h * 1.4); _lc.y = MUN.alt ? MUN.alt(_lc.x, _lc.z) || 0 : 0; const d = LUZ.d, p = LUZ.R * 2 / SOL.shadow.mapSize.x; _lx.set(0, 1, 0).cross(d).normalize(); _ly.copy(d).cross(_lx); const u = _lc.dot(_lx), v = _lc.dot(_ly); _lc.addScaledVector(_lx, Math.round(u / p) * p - u).addScaledVector(_ly, Math.round(v / p) * p - v); SOL.target.position.copy(_lc); SOL.position.copy(_lc).addScaledVector(d, 95); SOL.target.updateMatrixWorld(); SOL.updateMatrixWorld(); REN.shadowMap.needsUpdate = true;
}
/* si el teléfono no da, las sombras se apagan solas (vuelven al cambiar la calidad) */
function mideLuz(dt) { if (!LUZ.on || document.hidden) return; LUZ.len = lerp(LUZ.len, dt > .038 ? 1 : 0, .02); if (LUZ.len > .85) { LUZ.no = 1; LUZ.len = 0; calidadLuz(); } }
/* río y arroyos: ondas chicas, cielo reflejado según el ángulo, brillo del sol y orilla sin corte */
function matRio(col, a) {
  const U = CIELO.material.uniforms, m = new T.ShaderMaterial({ transparent: true, fog: false, uniforms: { t: LUZ.U.lzT, h: U.h, a: U.a, s: U.s, d: U.d, c: { value: new T.Color(col) }, o: { value: a || .88 }, F: { value: ESC.fog ? new T.Vector2(ESC.fog.near, ESC.fog.far) : new T.Vector2(30, 300) } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: 'precision highp float;varying vec3 w;uniform float t,o;uniform vec3 h,a,s,d,c;uniform vec2 F;' + GRADO + 'float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}float O(vec2 q){return N(q+vec2(t*.32,t*.05))*.6+N(q*2.6-vec2(t*.22,-t*.3))*.3+N(q*6.1+t*.7)*.12;}void main(){vec3 v=cameraPosition-w;float D=length(v);v/=D;vec2 q=w.xz*vec2(.7,1.15);float e=.12,l=1./(1.+D*.035),n0=O(q),n1=O(q+vec2(e,0.)),n2=O(q+vec2(0.,e));vec3 n=normalize(vec3((n0-n1)*l*2.6,1.,(n0-n2)*l*2.6));float f=pow(1.-max(dot(v,n),0.),4.);vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 k=mix(h,a,pow(r.y,.55));float g=max(dot(r,d),0.);vec3 b=c*(.55+.45*h)*(.82+.4*n0);b=mix(b,k,clamp(f*.8+.1,0.,1.));b+=s*(pow(g,120.)*.9+pow(g,14.)*.12);float z=smoothstep(F.x,F.y,D);b=mix(b,h,z);gl_FragColor=vec4(lzG(b),mix(mix(o,1.,f),1.,z));}' }); return m;
}

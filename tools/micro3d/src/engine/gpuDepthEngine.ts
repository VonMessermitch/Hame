/**
 * Acelerador GPU WebGL2 Offscreen 100 % offline.
 * Ejecuta un shader GLSL para calcular en una sola pasada:
 * - R: Confianza de separación primer plano / fondo
 * - G: Magnitud de bordes Sobel (nitidez estructural)
 * - B: Relieve de luminancia suavizado 3x3
 * Se desactiva automáticamente si el entorno usa rasterizador por software (SwiftShader/llvmpipe).
 */

export interface GpuPreprocessResult {
  width: number;
  height: number;
  foregroundConfidence: Float32Array;
  edgeStrength: Float32Array;
  smoothRelief: Float32Array;
  gpuRendererName: string;
}

let cachedGpuCapability: {supported: boolean; renderer: string} | null = null;

export function detectOfflineGpuCapability(): {supported: boolean; renderer: string} {
  if (cachedGpuCapability) return cachedGpuCapability;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) {
      cachedGpuCapability = {supported: false, renderer: 'Sin WebGL2 (CPU/RAM)'};
      return cachedGpuCapability;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(name);
    cachedGpuCapability = {
      supported: !isSoftware,
      renderer: name,
    };
    return cachedGpuCapability;
  } catch {
    cachedGpuCapability = {supported: false, renderer: 'CPU/RAM'};
    return cachedGpuCapability;
  }
}

export function runGpuPreprocessOffline(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  bgColor: [number, number, number],
  threshold: number,
): GpuPreprocessResult | null {
  const cap = detectOfflineGpuCapability();
  if (!cap.supported) return null;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;

  const vertSrc = `#version 300 es
    in vec2 a_pos;
    out vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }`;

  const fragSrc = `#version 300 es
    precision mediump float;
    uniform sampler2D u_tex;
    uniform vec2 u_texel;
    uniform vec3 u_bg;
    uniform float u_thr;
    in vec2 v_uv;
    out vec4 outColor;

    float luma(vec3 c) {
      return dot(c, vec3(0.299, 0.587, 0.114));
    }

    void main() {
      vec4 c = texture(u_tex, v_uv);
      float bgDist = length(c.rgb - u_bg);
      float fg = clamp((bgDist - u_thr * 0.65) / max(0.08, u_thr * 0.7), 0.0, 1.0);
      if (c.a < 0.15) fg = 0.0;

      float tl = luma(texture(u_tex, v_uv + vec2(-u_texel.x, -u_texel.y)).rgb);
      float tc = luma(texture(u_tex, v_uv + vec2(0.0, -u_texel.y)).rgb);
      float tr = luma(texture(u_tex, v_uv + vec2(u_texel.x, -u_texel.y)).rgb);
      float ml = luma(texture(u_tex, v_uv + vec2(-u_texel.x, 0.0)).rgb);
      float mc = luma(c.rgb);
      float mr = luma(texture(u_tex, v_uv + vec2(u_texel.x, 0.0)).rgb);
      float bl = luma(texture(u_tex, v_uv + vec2(-u_texel.x, u_texel.y)).rgb);
      float bc = luma(texture(u_tex, v_uv + vec2(0.0, u_texel.y)).rgb);
      float br = luma(texture(u_tex, v_uv + vec2(u_texel.x, u_texel.y)).rgb);

      float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
      float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
      float edge = clamp(sqrt(gx * gx + gy * gy) * 1.4, 0.0, 1.0);

      float smoothLuma = (tl + tc + tr + ml + mc * 2.0 + mr + bl + bc + br) / 10.0;
      outColor = vec4(fg, edge, smoothLuma, 1.0);
    }`;

  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };

  const vs = compile(gl.VERTEX_SHADER, vertSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return null;
  }

  const prog = gl.createProgram();
  if (!prog) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return null;
  }

  const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

  const posLoc = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    width,
    height,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    pixels,
  );

  gl.useProgram(prog);
  gl.uniform1i(gl.getUniformLocation(prog, 'u_tex'), 0);
  gl.uniform2f(gl.getUniformLocation(prog, 'u_texel'), 1 / width, 1 / height);
  gl.uniform3f(
    gl.getUniformLocation(prog, 'u_bg'),
    bgColor[0] / 255,
    bgColor[1] / 255,
    bgColor[2] / 255,
  );
  gl.uniform1f(gl.getUniformLocation(prog, 'u_thr'), (threshold / 255) * 1.732);

  gl.viewport(0, 0, width, height);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  const outBytes = new Uint8Array(width * height * 4);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, outBytes);

  // Liberar recursos GPU inmediatamente para ahorrar VRAM/RAM
  gl.deleteTexture(tex);
  gl.deleteBuffer(vbo);
  gl.deleteProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  gl.getExtension('WEBGL_lose_context')?.loseContext();

  const total = width * height;
  const foregroundConfidence = new Float32Array(total);
  const edgeStrength = new Float32Array(total);
  const smoothRelief = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    foregroundConfidence[i] = outBytes[i * 4] / 255;
    edgeStrength[i] = outBytes[i * 4 + 1] / 255;
    smoothRelief[i] = outBytes[i * 4 + 2] / 255;
  }

  return {
    width,
    height,
    foregroundConfidence,
    edgeStrength,
    smoothRelief,
    gpuRendererName: cap.renderer,
  };
}

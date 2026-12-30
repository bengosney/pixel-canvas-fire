// WebGL2 fire. The heat grid lives in a pair of textures (one byte per cell,
// row 0 at the bottom). Each frame the step shader reads one and writes the
// other, then the draw shader scales the result up through the palette.

const VERTEX = `#version 300 es
void main() {
  // One triangle that covers the whole viewport
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const STEP = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;

uniform usampler2D heat;
uniform uint frame;
uniform uint maxHeat;
out uvec4 result;

// PCG3D hash: a fresh random number per cell, per frame
uint random(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  return v.x >> 16u;
}

void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  uint value = maxHeat;
  if (cell.y > 0) {
    uint below = texelFetch(heat, cell - ivec2(0, 1), 0).r;
    uint cooling = random(uvec3(cell, frame)) & 1u;
    value = below - min(below, cooling);
  }
  result = uvec4(value, 0u, 0u, 1u);
}`;

const DRAW = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;

uniform usampler2D heat;
uniform sampler2D palette;
uniform int pixelSize;
uniform int canvasHeight;
out vec4 colour;

void main() {
  // Cells are laid out from the top left, so partial cells fall off the
  // right and bottom edges
  ivec2 pos = ivec2(gl_FragCoord.xy);
  pos.y = canvasHeight - 1 - pos.y;
  ivec2 cell = pos / pixelSize;
  cell.y = textureSize(heat, 0).y - 1 - cell.y;
  colour = texelFetch(palette, ivec2(int(texelFetch(heat, cell, 0).r), 0), 0);
}`;

function createProgram(gl, fragmentSource) {
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragmentSource]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getProgramInfoLog(program));
  }
  return {
    program,
    uniform: name => gl.getUniformLocation(program, name),
  };
}

function createTexture(gl, internalFormat, width, height, format, data) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, width, height, 0, format, gl.UNSIGNED_BYTE, data);
  return texture;
}

function paletteBytes(palette) {
  const bytes = new Uint8Array(palette.length * 4);
  palette.forEach((hex, i) => {
    const rgb = parseInt(hex.slice(1), 16);
    bytes.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255], i * 4);
  });
  return bytes;
}

// Returns null if the browser has no WebGL2
export default function createFireRenderer(canvas, palette) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) {
    return null;
  }

  let step, draw, framebuffer, front, back;
  let columns = 0;
  let rows = 0;
  let frame = 0;

  function setup() {
    front = back = null;

    step = createProgram(gl, STEP);
    gl.useProgram(step.program);
    gl.uniform1ui(step.uniform("maxHeat"), palette.length - 1);
    step.frame = step.uniform("frame");

    draw = createProgram(gl, DRAW);
    gl.useProgram(draw.program);
    gl.uniform1i(draw.uniform("palette"), 1);
    draw.pixelSize = draw.uniform("pixelSize");
    draw.canvasHeight = draw.uniform("canvasHeight");

    gl.activeTexture(gl.TEXTURE1);
    createTexture(gl, gl.RGBA8, palette.length, 1, gl.RGBA, paletteBytes(palette));
    gl.activeTexture(gl.TEXTURE0);

    framebuffer = gl.createFramebuffer();
  }

  // New textures start zeroed, i.e. cold
  function reset() {
    gl.deleteTexture(front);
    gl.deleteTexture(back);
    front = createTexture(gl, gl.R8UI, columns, rows, gl.RED_INTEGER, null);
    back = createTexture(gl, gl.R8UI, columns, rows, gl.RED_INTEGER, null);
  }

  function render(newColumns, newRows, pixelSize) {
    if (gl.isContextLost()) {
      return;
    }
    if (!front || newColumns !== columns || newRows !== rows) {
      columns = newColumns;
      rows = newRows;
      reset();
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, back, 0);
    gl.viewport(0, 0, columns, rows);
    gl.useProgram(step.program);
    gl.uniform1ui(step.frame, frame++);
    gl.bindTexture(gl.TEXTURE_2D, front);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    [front, back] = [back, front];

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(draw.program);
    gl.uniform1i(draw.pixelSize, pixelSize);
    gl.uniform1i(draw.canvasHeight, canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, front);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // Phones can drop the GL context when the tab is in the background
  const onLost = event => event.preventDefault();
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", setup);

  setup();

  return {
    render,
    destroy() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", setup);
    },
  };
}

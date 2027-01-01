// Smoke and glow inside a shape and around it. Shader: Paper Shaders.
import { gemSmokeFragmentShader, GemSmokeShapes, toProcessedGemSmoke } from '@paper-design/shaders';
import { color, drawing, number, toImage } from './shared.js'; import { shader } from './shader.js';
shader('smoke', {
  code: gemSmokeFragmentShader, speed: .8,
  prepare: async el => { const svg = el.querySelector('svg'); if (!svg) throw new Error('put an <svg> with the shape inside the element'); return { u_image: await toImage((await toProcessedGemSmoke(drawing(svg, true))).pngBlob), u_isImage: true, u_shape: GemSmokeShapes.none, u_innerDistortion: .75, u_outerDistortion: .7, u_innerGlow: .95, u_offset: 0, u_angle: 0, u_size: .75 }; },
  live: el => { const colors = [color(el, '--fx-1', '#ff4d12'), color(el, '--fx-2', '#ffb13d'), color(el, '--fx-3', '#fff3cf')]; return { u_colors: colors, u_colorsCount: colors.length, u_colorBack: color(el, '--fx-back', '#120806'), u_colorInner: color(el, '--fx-inside', '#2a0d05'), u_outerGlow: number(el, 'glow', .6) }; },
});

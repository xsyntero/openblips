// A shape from the page turned into moving liquid metal. Shader: Paper Shaders.
import { liquidMetalFragmentShader, LiquidMetalShapes, toProcessedLiquidMetal } from '@paper-design/shaders';
import { color, drawing, number, toImage } from './shared.ts'; import { shader } from './shader.ts';
shader('metal', {
  code: liquidMetalFragmentShader, speed: .7,
  prepare: async el => { const svg = el.querySelector('svg'); if (!svg) throw new Error('put an <svg> with the shape inside the element'); return { u_image: await toImage((await toProcessedLiquidMetal(drawing(svg, true))).pngBlob), u_isImage: true, u_shape: LiquidMetalShapes.none, u_contour: .55, u_distortion: .12, u_softness: .18, u_repetition: 3, u_angle: 65 }; },
  live: el => ({ u_colorBack: color(el, '--fx-back', 'transparent'), u_colorTint: color(el, '--fx-tint', '#fff'), u_shiftRed: number(el, 'rainbow', .35), u_shiftBlue: number(el, 'rainbow', .35) * 1.15 }),
});

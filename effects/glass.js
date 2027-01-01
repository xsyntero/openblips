// A photo or a drawing behind ribbed glass. The mouse clears the glass. Shader: Paper Shaders.
import { flutedGlassFragmentShader, GlassDistortionShapes, GlassGridShapes } from '@paper-design/shaders';
import { color, number, picture } from './shared.js'; import { shader } from './shader.js';
shader('glass', {
  code: flutedGlassFragmentShader, fit: 'cover', mouse: true,
  prepare: async el => ({ u_image: await picture(el), u_distortionShape: GlassDistortionShapes.prism, u_shape: GlassGridShapes.lines, u_angle: 0, u_shift: 0, u_edges: .25, u_stretch: .15, u_marginLeft: 0, u_marginRight: 0, u_marginTop: 0, u_marginBottom: 0, u_grainMixer: 0, u_grainOverlay: .05, u_highlights: .12 }),
  live: (el, { x }) => { const d = x === null ? number(el, 'strength', .85) : .05 + .95 * (1 - x); return { u_colorBack: [0, 0, 0, 0], u_colorShadow: color(el, '--fx-shadow', '#000'), u_colorHighlight: color(el, '--fx-light', '#fff'), u_shadows: .35, u_size: number(el, 'size', .72), u_distortion: d, u_blur: d * .12 }; },
});

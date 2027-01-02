// A photo or a drawing seen through moving water. Shader: Paper Shaders.
import { waterFragmentShader } from '@paper-design/shaders';
import { color, number, picture } from './shared.ts'; import { shader } from './shader.ts';
shader('water', {
  code: waterFragmentShader, fit: 'cover', speed: .8, zoom: 1.1,
  prepare: async el => ({ u_image: await picture(el), u_edges: 0 }),
  live: el => { const k = number(el, 'strength', 1); return { u_colorBack: color(el, '--fx-back', '#1f6f78'), u_colorHighlight: color(el, '--fx-light', '#fff'), u_highlights: .06, u_layering: .3 * k, u_waves: 0, u_caustic: .07 * k, u_size: .45 }; },
});

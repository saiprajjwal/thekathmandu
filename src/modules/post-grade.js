// The finishing pass: a film-style grade in linear light, just before tone mapping. Split-tones warm
// highlights against cool shadows, lifts saturation a little, adds a soft S-curve and a vignette. Stronger on
// foot (uStreet) than from the air, and cooler/bluer at night so lamp light reads warm against it.
export const GRADE_SHADER = {
  uniforms: { tDiffuse: { value: null }, uStreet: { value: 0 }, uNight: { value: 0 }, uAspect: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
  uniform sampler2D tDiffuse; uniform float uStreet, uNight, uAspect; varying vec2 vUv;
  void main(){
    vec4 c = texture2D(tDiffuse, vUv);
    vec3 col = c.rgb;
    float k = mix(0.45, 1.0, uStreet);
    float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
    // saturation
    col = mix(vec3(l), col, 1.0 + 0.12 * k);
    // split tone: cool shadows, warm highlights (bluer shadows at night)
    float sh = 1.0 - smoothstep(0.0, 0.25, l), hi = smoothstep(0.25, 1.2, l);
    vec3 cool = mix(vec3(0.95, 0.99, 1.06), vec3(0.86, 0.94, 1.12), uNight);
    col *= mix(vec3(1.0), cool, sh * k);
    col *= mix(vec3(1.0), vec3(1.06, 1.01, 0.93), hi * k);
    // soft S-curve around mid grey, in log-ish space so HDR highlights survive for the tone mapper
    vec3 lg = log2(max(col, 1e-4) / 0.18);
    lg *= 1.0 + 0.16 * k;
    col = 0.18 * exp2(lg);
    // vignette
    vec2 q = vUv - 0.5; q.x *= uAspect;
    col *= 1.0 - (0.18 + 0.12 * uStreet) * smoothstep(0.3, 0.95, length(q));
    gl_FragColor = vec4(col, c.a);
  }`,
};

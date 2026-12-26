/** The giant's own skin, inside out: dark stone plates with fire in the cracks. Its mouth and its throat share it, so one runs into the other. */
export const CELLS = `
  vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
  vec2 cells(vec3 p){ vec3 i=floor(p),f=fract(p); float a=9.,b=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); float d=length(g+h3(i+g)-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return vec2(a,b-a); }`;
export const OUTPUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

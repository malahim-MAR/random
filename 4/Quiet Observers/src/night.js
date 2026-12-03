// A shared cool haze keeps the meadow and the night sky continuous.
export const nightAtmosphere = `
  uniform vec3 uMoonDirection;
  vec3 nightHaze(vec3 d) {
    float glow=pow(max(dot(d,uMoonDirection),0.),12.);
    return vec3(.018,.032,.061)+vec3(.018,.025,.04)*glow;
  }
`;
export const nightFragment = `
 varying vec3 vWorld;
 uniform float uMoonRadius;
 uniform float uTime;
 ${nightAtmosphere}
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 void main(){
  vec3 d=normalize(vWorld-cameraPosition);
  float h=max(d.y,0.);
  vec3 c=mix(nightHaze(d),vec3(.002,.005,.016),smoothstep(0.,.65,h));
  float angle=acos(clamp(dot(d,uMoonDirection),-1.,1.));
  c+=vec3(.055,.075,.12)*exp(-pow(angle/(uMoonRadius*2.6),2.));
  c+=vec3(.10,.13,.19)*exp(-pow(angle/(uMoonRadius*1.25),2.));
  vec2 sky=vec2(atan(d.x,-d.z),asin(d.y));
  vec2 grid=sky*210.;vec2 cell=floor(grid);vec2 point=fract(grid)-.5;
  float star=(1.-smoothstep(0.,.09,length(point)))*step(.982,hash(cell));
  c+=vec3(1.1,1.3,1.7)*(.85+.15*sin(uTime*(.5+hash(cell)*.8)+hash(cell+4.)*6.28))*star*smoothstep(.025,.15,h)*smoothstep(uMoonRadius,uMoonRadius*1.2,angle);
  vec3 right=normalize(cross(uMoonDirection,vec3(0.,1.,0.)));
  vec3 up=cross(right,uMoonDirection);
  vec2 uv=vec2(dot(d,right),dot(d,up))/uMoonRadius;
  float maria=noise(uv*3.8+7.)*.55+noise(uv*9.+2.)*.28+noise(uv*24.)*.17;
  float crater= smoothstep(.34,.60,maria);
  float limb=sqrt(max(0.,1.-dot(uv,uv)));
  vec3 moon=mix(vec3(.55,.67,.81),vec3(1.55,1.62,1.7),crater)*(.65+.35*limb);
  float disc=1.-smoothstep(uMoonRadius*.99,uMoonRadius*1.01,angle);
  c=mix(c,moon,disc);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`;

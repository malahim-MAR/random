// Static, directional sunset shared by the sky and distance haze.
// All values are linear; the scene's existing ACES output pass handles exposure.
export const sunsetAtmosphere = `
  uniform vec3 uSunDirection;
  vec3 sunsetHaze(vec3 direction) {
    float azimuth=atan(direction.x,-direction.z);
    float sunAzimuth=atan(uSunDirection.x,-uSunDirection.z);
    float glow=exp(-pow((azimuth-sunAzimuth)/.29,2.));
    return vec3(.48,.078,.09)+vec3(1.1,.10,-.05)*glow;
  }
`;

export const sunsetFragment = `
  varying vec3 vWorld;
  uniform float uSunRadius;
  ${sunsetAtmosphere}
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  float fbm(vec2 p){
    float value=0.,amplitude=.5;
    for(int i=0;i<5;i++){value+=amplitude*noise(p);p=p*2.03+vec2(8.7,3.2);amplitude*=.5;}
    return value;
  }
  void main(){
    vec3 d=normalize(vWorld-cameraPosition);
    float h=max(d.y,0.);
    vec3 c=mix(sunsetHaze(d),vec3(.33,.046,.065),smoothstep(0.,.27,h));
    c=mix(c,vec3(.105,.019,.047),smoothstep(.18,.63,h));
    float angle=acos(clamp(dot(d,uSunDirection),-1.,1.));
    float horizonFade=smoothstep(0.,.009,h);
    c+=vec3(.9,.12,.006)*exp(-pow(angle/.12,2.))*horizonFade;
    c+=vec3(.65,.13,.004)*exp(-pow(angle/.045,2.))*horizonFade;
    float sun=1.-smoothstep(uSunRadius*.94,uSunRadius*1.04,angle);
    c=mix(c,vec3(6.,4.,.34),sun);

    // Domain-warped fractal banks: long silhouettes with fine illuminated edges.
    vec2 p=vec2(atan(d.x,-d.z)*3.4,asin(clamp(d.y,-1.,1.))*12.);
    vec2 warp=vec2(fbm(p*.67+4.2),fbm(p*.71-7.8));
    float field=fbm(p+warp*.9)+.055*sin(p.y*4.2+p.x*.8);
    float detail=fbm(p*3.1+warp);
    field+=detail*.14;
    float density=smoothstep(.48,.65,field);
    density*=smoothstep(.018,.06,h);
    float sunward=exp(-pow(angle/.55,2.));
    vec3 cloud=mix(vec3(.072,.014,.04),vec3(.22,.035,.047),sunward);
    float edge=(1.-smoothstep(.52,.63,field))*smoothstep(.48,.54,field);
    edge*=.3+.7*noise(p*4.);
    cloud+=vec3(.95,.11,.014)*edge*(.28+sunward*.7);
    cloud+=vec3(.13,.022,.019)*detail;
    c=mix(c,cloud,density*.94);
    c+=(hash(gl_FragCoord.xy)-.5)*.006;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

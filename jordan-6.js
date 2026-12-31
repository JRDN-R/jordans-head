'use strict';
// Full-detail portrait. All packed streams share the source GLB vertex order.
const portraitAssets = {
  geometry: '/jordans-head/portrait-mesh.bin',
  skin: '/jordans-head/portrait-4k.webp',
  lids: '/jordans-head/eyelids.jpg'
};
function makeHead(){
 const T=THREE,geo=new T.BufferGeometry();
 const pivot=new T.Vector3(0,1.86,.108);
 const scale=.0245;
 const uniforms={
   opacitySkin:{value:1},uncover:{value:0},uAct:{value:new T.Vector2()},
   uLook:{value:new T.Vector2()},uBrow:{value:0},uMap:{value:null},uEye:{value:null}
 };
 const material=new T.ShaderMaterial({uniforms,
 vertexShader:`
   attribute vec4 sky;
   uniform vec2 uAct;
   uniform float uBrow;
   varying vec3 vOriginal,vNormal,vView;
   varying vec2 vUV;
   varying vec4 vSky;
   float falloff(float a){return exp(-a*a);}
   void main(){
     vec3 h=position,no=normal;
     vOriginal=h;vUV=uv;

   // All deformations are continuous across the closed lip seam.
   vec3 q=h/.706;
   float x=abs(q.x);
   float front=smoothstep(51.,80.,q.z);
   float side=sign(q.x);
   float eyeWidth=falloff((x-35.)/15.5);
   float brow=falloff((x-34.)/22.)*falloff((q.y-16.)/7.6)*front;
   float cheek=falloff((x-43.)/21.)*falloff((q.y+29.)/21.)*front;
   float lip=falloff((x-28.)/14.)*falloff((q.y+80.)/10.)*front;
   float t=uAct.x;
   float arch=falloff((q.y-2.)/4.);
   float cover=falloff((q.y+.7)/4.7);
   float blink=front*t*eyeWidth;
   h.y+=.706*(uBrow*brow*(1.+side*.24)-.63*blink*arch);
   h.z+=.706*blink*(2.65*cover-.40*arch);
   vec3 lidDirection=normalize(vec3(.22*side,.02,1.));
   no=normalize(mix(no,lidDirection,.68*blink*cover));
   float smile=uAct.y*(1.+side*.19);
   h.y+=.706*smile*(lip*2.75+cheek*1.22+.91*front*eyeWidth*falloff((q.y+6.)/4.5));
   h.x+=.706*side*smile*(1.76*lip+.43*cheek);
   h.z+=.706*smile*(1.07*cheek-.8*lip);

     vec4 p=modelViewMatrix*vec4(h,1.);
     vNormal=mat3(viewMatrix)*no;
     vView=-p.xyz;
     vSky=vec4(mat3(viewMatrix)*((sky.xyz-128.)/150.),sky.a/180.);
     gl_Position=projectionMatrix*p;
   }`,
 fragmentShader:`
   uniform sampler2D uMap,uEye;
   uniform float opacitySkin,uncover;
   uniform vec2 uAct,uLook;
   varying vec3 vOriginal,vNormal,vView;
   varying vec2 vUV;
   varying vec4 vSky;
vec3 projectEye(vec2 p){
 return textureLod(uEye,(vec2(p.x+67.5,30.-p.y)*16.+.5)/vec2(2160.,960.),0.).rgb;
}
vec3 srgb(vec3 c){
  c=max(c,vec3(0.));
  return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));
}
float power(vec3 n,vec3 h,float exponent){return pow(max(dot(n,h),0.),exponent);}
float bell(float t){return exp(-t*t);}
float oval(vec2 xy,vec2 ctr,vec2 spread){vec2 t=(xy-ctr)/spread;return exp(-dot(t,t));}

   void main(){
     mat3 uRot=mat3(viewMatrix);
  // Portrait is the supplied mesh and its original 4K texture. A local
  // projection of the same mesh keeps eyelids continuous across UV seams.
  vec3 q=vOriginal/.706;
  vec2 xy=vec2(abs(q.x),q.y);
  vec3 n=normalize(vNormal),v=normalize(vView);
  float view=clamp(dot(n,v),0.,1.);
  vec3 key=normalize(vec3(-.64,.73,1.07));
  vec3 fill=normalize(vec3(.83,.16,.75));
  vec3 rim=normalize(vec3(.83,.52,-.62));
  float horizon=pow(max(0.,1.-view),3.);
  vec4 albedo=texture(uMap,vUV,-.26);
  vec3 color=albedo.rgb;
  vec3 grain=color-texture(uMap,vUV,1.65).rgb;
  color+=.135*clamp(grain,vec3(-.04),vec3(.04));
  float front=smoothstep(58.,82.,q.z);
  float eyeMask=0.,lash=0.,sparkle=0.,iris=0.,lid=0.;
  if(q.z>64.&&xy.x>13.&&xy.x<56.&&xy.y> -12.&&xy.y<13.){
    bool r=q.x>0.;
    float s=r?(q.x-16.375)/35.25:(-q.x-18.375)/33.75;
    float t=clamp(s,0.,1.);
    float mid=r?-.883+t*(4.332+t*(-11.816+t*(5.878+.242*t))):
               -.602+t*(.524+t*(11.799+t*(-37.845+23.741*t)));
    float extent=t*(1.-t)*(r?15.777+t*(-14.286+t*(39.229-29.336*t)):
                       10.49+t*(21.395+t*(-37.946+22.508*t)));
    float corner=smoothstep(-.04,.045,s)*(1.-smoothstep(.95,1.035,s));
    float bot=mid-extent-.24*corner,top=mid+extent+.27*corner;
    float blink=uAct.x;
    float meet=mid-.64*extent-.37*corner;
    float upper=mix(top,meet,blink);
    float lower=mix(bot,meet,blink);
    float y=q.y;
    float mask=corner*smoothstep(bot-.52,bot+.52,y)*(1.-smoothstep(top-.38,top+.51,y));
    vec2 gaze=uLook*vec2(1.37,.76);
    vec2 pivot=vec2(r?35.0:-36.55,0.);
    vec2 delta=q.xy-pivot-gaze;
    float center=1.-smoothstep(7.,12.,abs(delta.x));
    vec2 point=q.xy-gaze*center*mask;
    point.y=clamp(point.y,bot-.23,top+.12);
    vec3 globe=projectEye(point);
    // Both pupils retain the natural scanned iris and catch the same window.
    iris=1.-smoothstep(5.9,7.4,length(delta*vec2(.96,1.18)));
    globe*=mix(vec3(1.18,1.17,1.21),vec3(1.14,1.19,1.24),iris);
    globe=mix(globe,vec3(.009,.007,.006),.46*(1.-smoothstep(.85,1.54,length(delta))));
    float visible=smoothstep(lower-.14,lower+.28,y)*(1.-smoothstep(upper-.29,upper+.15,y));
    visible*=1.-smoothstep(.93,.998,blink);
    eyeMask=mask*visible;
    color=mix(color,globe,eyeMask);
    vec2 lightSpot=delta+vec2(.92,-.62)-uRot[2].xy*1.45;
    sparkle=(.78*bell(length(lightSpot*vec2(1.32,1.84)))+.085*bell(length((lightSpot+vec2(2.,-.86))*vec2(1.3,2.5))))*eyeMask;
    // Move real lid detail over the cornea from the upper and lower creases.
    float hh=y-upper;
    float topSkin=smoothstep(-.27,.21,hh);
    float upY=top+1.30+clamp(hh,0.,8.)*mix(.75,.225,blink);
    float lowY=bot-.82-min(7.,max(0.,lower-y))*.74;
    vec3 raised=projectEye(vec2(q.x,upY));
    raised=mix(raised,projectEye(vec2(q.x,top+1.85)),.34*blink);
    vec3 low=projectEye(vec2(q.x,lowY));
    vec3 closed=mix(low,raised,topSkin);
    float upperCover=smoothstep(upper-.24,upper+.16,y)*(1.-smoothstep(top+.80,top+3.7,y));
    float lowerCover=(1.-smoothstep(lower-.18,lower+.25,y))*smoothstep(bot-3.4,bot-.35,y);
    lid=smoothstep(.012,.33,blink)*corner*clamp(upperCover+lowerCover,0.,1.);
    float shadow=bell((hh-3.55)/2.);
    closed*=vec3(1.09,1.04,1.)*(1.-.08*shadow);
    color=mix(color,closed,lid);
    lash=corner*smoothstep(.015,.28,blink)*bell(hh/(.56+.19*t));
    color=mix(color,vec3(.036,.016,.010),lash*.82);
    color*=1.-.14*eyeMask*bell(hh/1.24);
  }
  float browLine=oval(xy,vec2(34.,15.),vec2(28.,5.7))*front;
  float hair=max(smoothstep(45.,96.,q.y),(1.-smoothstep(-12.,45.,q.z))*smoothstep(-53.,34.,q.y));
  hair*=1.-smoothstep(.069,.265,color.r);
  float beard=(1.-smoothstep(-84.,-47.,q.y))*front*(1.-smoothstep(.17,.48,color.r));
  float skin=clamp((1.-hair)*smoothstep(.035,.28,color.r)*(1.-.60*beard)*(1.-.74*browLine),0.,1.);
  vec3 dome=uRot*normalize(vec3(q.x/101.,(q.y+17.)/151.,(q.z+2.)/126.));
  vec3 d=normalize(mix(n,dome,.165*skin*front));
  float left=dot(d,key),right=dot(d,fill);
  vec3 kw=(vec3(left)+vec3(.61,.47,.405))/vec3(1.61,1.47,1.405);
  vec3 area=.5*(kw+sqrt(kw*kw+.015));
  float reflected=.5*(right+.41+sqrt((right+.41)*(right+.41)+.02))/1.41;
  vec3 light=vec3(.26,.254,.264)+(.5+.5*d.y)*vec3(.154,.173,.195)
    +area*vec3(.694,.688,.67)+reflected*vec3(.185,.187,.189);
  light+=max(0.,-d.y)*vec3(.134,.091,.073);
  light+=power(d,rim,2.6)*vec3(.26,.28,.31);
  light+=power(d,normalize(vec3(-.86,.48,-.64)),3.4)*vec3(.22,.216,.22);
  float occ=clamp(vSky.a*.49+.53*dot(key,vSky.xyz)+.12*dot(fill,vSky.xyz),0.,.62);
  light*=1.-vec3(.67,.81,.86)*occ*(1.-lid*.6);
  light+=vec3(.047,.017,.012)*skin*(1.-view);
  float nose=oval(xy,vec2(0.,-40.),vec2(15.,10.))*front;
  float cheek=oval(xy,vec2(46.,-28.),vec2(25.,22.))*front;
  float lip=oval(xy,vec2(0.,-80.),vec2(26.,8.))*front;
  float ear=smoothstep(80.,98.,xy.x)*oval(vec2(q.z,q.y),vec2(-14.,-33.),vec2(28.,45.));
  light+=ear*vec3(.09,.026,.021)+cheek*vec3(.072,.055,.046);
  vec3 halfKey=normalize(v+key),halfFront=normalize(v+vec3(-.17,.38,.96));
  float gloss=.022*power(n,halfKey,22.)+.018*power(n,halfKey,57.)+.009*power(n,normalize(fill+v),34.);
  gloss+=(.043*nose+.031*lip+.012*cheek)*power(n,halfFront,63.);
  gloss+=.027*power(n,rim,3.);
  gloss*=skin*(1.-.77*occ)*(1.+clamp(grain.g*7.,-.27,.37))*(1.-.82*eyeMask);
  float silk=hair*(.026*power(n,halfKey,12.)+.042*power(n,rim,4.)+.015*horizon);
  vec3 result=max(color,vec3(0.))*light+vec3(.98,.953,.916)*gloss+vec3(.95,.951,1.)*silk;
  result+=vec3(.018,.017,.017)*skin*horizon*(1.-occ)+vec3(.99,.98,.964)*sparkle;
  vec3 excess=max(result-.85,vec3(0.));
  result=min(result,.85)+.15*excess/(.15+excess);
  vec3 rgb=srgb(result);

     float neck=smoothstep(-145.,-101.,vOriginal.y);
     vec3 cut=(vec3(abs(vOriginal.x),vOriginal.yz)-vec3(27.,-16.,74.))/vec3(51.,56.,44.);
     float weight=opacitySkin*(1.-uncover*exp(-dot(cut,cut))*.60);
     gl_FragColor=vec4(mix(vec3(.964706,.97647,.97647),rgb,neck*weight),1.);
   }`
 });
 const mesh=new T.Mesh(geo,material);
 mesh.position.copy(pivot);mesh.scale.setScalar(scale);
 // Nostril centers in the new mesh. Use the very same transform as the portrait.
 mesh.updateMatrix();
 const nostrils=[new T.Vector3(-8.6,-32.4,89.7),new T.Vector3(8.7,-31.9,89.2)]
   .map(pt=>pt.applyMatrix4(mesh.matrix));

 async function geometry(){
   const resp=await fetch(portraitAssets.geometry);
   if(!resp.ok)throw Error('Head geometry unavailable');
   const stream=resp.body.pipeThrough(new DecompressionStream('gzip'));
   const data=await new Response(stream).arrayBuffer();
   const [count,indices]=new Uint32Array(data,0,2);
   if(count!==121750||indices!==685902||data.byteLength!==8+count*17+indices*4)
     throw Error('Unexpected portrait data');
   let offset=8;
   function decode(Type,rows,cols){
     const n=rows*cols, src=new Type(data,offset,n),result=new Type(n);
     offset+=src.byteLength;
     for(let c=0;c<cols;c++){
       let sum=0;
       for(let j=0;j<rows;j++)result[j*cols+c]=sum+=src[c*rows+j];
     }
     return result;
   }
   geo.setIndex(new T.BufferAttribute(decode(Uint32Array,indices,1),1));
   const coords=decode(Int16Array,count,3);
   const p=new Float32Array(coords.length);
   for(let j=0;j<p.length;j++)p[j]=coords[j]/220;
   geo.setAttribute('position',new T.BufferAttribute(p,3));
   geo.setAttribute('normal',new T.BufferAttribute(decode(Int8Array,count,3),3,true));
   geo.setAttribute('uv',new T.BufferAttribute(decode(Uint16Array,count,2),2,true));
   geo.setAttribute('sky',new T.BufferAttribute(decode(Uint8Array,count,4),4));
   geo.computeBoundingSphere();
 }
 const loader=new T.TextureLoader();
 async function loadColor(url,target){
   const map=await loader.loadAsync(url);
   map.flipY=false;map.colorSpace=T.SRGBColorSpace;
   map.anisotropy=target===uniforms.uMap?4:1;
   target.value=map;
 }
 const ready=Promise.all([geometry(),loadColor(portraitAssets.skin,uniforms.uMap),loadColor(portraitAssets.lids,uniforms.uEye)]);
 return {mesh,ready,pivot,nostrils,
   apply(opacity,uncover,lids=0,act){
     uniforms.opacitySkin.value=opacity;
     uniforms.uncover.value=uncover;
     // Each response is a soft variation of the same resting portrait.
     const brow=[.95,1.2,-.82,1.62,.35,1.92,-1.04];
     const smile=[.14,0,0,.25,1,.08,.48];
     uniforms.uAct.value.set(lids,act?smile[act.index]*act.lower:0);
     uniforms.uBrow.value=act?brow[act.index]*act.upper:0;
     uniforms.uLook.value.set(act?act.gazeX:0,act?act.gazeY:0)
   }};
}

// The medial surfaces turn inward along the longitudinal fissure.
// All fold detail is modeled in head coordinates so it follows the orbit.
function buildBrain(surface,tube,oval){
 const {PI,sin,cos,abs,max,min,exp}=Math;
 const bell=t=>exp(-t*t);
 const ease=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
 for(const side of [-1,1]){
   const nu=172,nv=66;
   function cortex(u,v){
     const a=2*PI*u, b=PI*.5*(v*66-6)/60, medial=b<0;
     const l=medial?1+b*20/PI:1, dx=max(0,sin(b)),dy=sin(a)*cos(b)*l,dz=cos(a)*cos(b)*l;
     const x=.35+58.65*dx, z=-16+75*dz*(1+.05*dx*dx);
     const temporal=bell((x-39)/21)*bell((z+9)/34);
     const height=dy>0?55:41+25*temporal-15*ease((z-3)/26);
     const y=35+height*dy;
     // Warp the fold directions locally. The inferior temporal gyri follow
     // the lateral fissure, while the central folds sweep across the crown.
     const p=x+3.4*sin(.28*y+.10*z)+2.5*cos(.27*z+.1*x+side);
     const q=y+3.2*sin(.2*z+.12*y+side)+2.8*cos(.22*x-.12*z);
     const r=z+3.25*sin(.25*x-.15*y+side)+2.8*cos(.25*y+.07*x);
     const lane=q+.27*r+3*sin(.11*r);
     const lateral=ease((x-24)/16)*ease((r+60)/16)*ease((30-r)/10);
     const sylvian=lateral*bell((lane-13)/3.5);
     const inferior=lateral*ease((15-lane)/6);
     const central=ease((lane-8)/10)*bell((r+.48*(q-40)+.1*p+9)/28);
     const folds=sin(p*.25+.38*cos(r*.2)+side)+.85*sin(q*.25-.05*p)+.78*cos(.27*r+.06*q);
     let field=folds+.86*central*(1.6*sin(.24*(r+.48*(q-40)+.1*p+9))-folds);
     field+=inferior*(1.35*sin(.24*(lane-12))-field);
     const groove=max(sylvian,bell(field/.62));
     const relief=.95+3.8*groove+1.4*sylvian+.42*cos(.26*q+.16*r)+.37*sin(.32*p-.11*q);
     const seam=1-ease((x-.35)/7);
     return [side*(x-relief*dx),y-(relief+4*seam)*dy,z-(relief+4*seam)*dz,218-139*groove-46*seam];
   }
   // Attenuate aliasing of the fine folds at grazing angles.
   const stride=nv+1, grid=Array.from({length:nu*stride},(_,i)=>cortex(Math.floor(i/stride)/nu,(i%stride)/nv));
   surface(nu,nv,(u,v)=>{
     const j=Math.round(v*nv),i=Math.round(u*nu)%nu*stride+j, a=grid[i];
     if(j<=6||j===nv)return a;
     const b=grid[(i+stride)%grid.length],c=grid[(i+grid.length-stride)%grid.length];
     return a.map((z,k)=>.48*z+.13*(b[k]+c[k]+grid[i-1][k]+grid[i+1][k]));
   });
   // Closely spaced transverse folia curve around each cerebellar hemisphere.
   surface(44,40,(u,v)=>{
     const a=u*PI*2, b=PI*(v-.5), h=sin(b), w=cos(b), s=sin(a)*w, c=cos(a)*w;
     const fold=(.5+.5*cos(b*25+1.4*c+.74*sin(5*c+2*s)))*w;
     const k=1-.048*fold;
     return [side*(17+25*c*k),-9+23*h*k+3*c+3*s-2.4*c*c,-55+28*s*k+4*c,184-65*fold-22*c*c];
   });
 }
 oval([0,32,-15],[9,23,46],104);
 oval([0,-13,-58],[11,15,24],149);
 tube([[0,11,-14,12],[0,-4,-20,11],[0,-18,-27,10],[0,-31,-31,7],[0,-44,-34,6.2],[0,-69,-35,5.9],[0,-96,-32,5.6]],166,27,16);
 oval([0,-13,-23],[15,12,12],186);
}

// Context only. Coordinates use the same local frame as the portrait.
// The colored nasal lining, palate, turbinates and pharynx remain in makeAirway.
function buildPassages(surface,tube,oval){
 const {sin,cos,PI,exp}=Math, tau=2*PI;
 const ring=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
 const valley=x=>exp(-x*x);
 for(const s of [-1,1]){
  const path=(points,...args)=>tube(points.map(([x,y,z,r])=>[x*s,y,z,r]),...args);
  // Optical axis and the four muscle bellies tapering to the orbital apex.
  const eyeY=-4.8+(s>0?1.25:0);
  surface(28,20,(u,v)=>{
   const a=tau*u,b=PI*v,r=11.9*sin(b);
   const shade=192-47*valley(b/.47)-39*valley(b/.15)-13*valley((b-.47)/.08);
   return [s*(30.7+r*cos(a)),eyeY+r*sin(a),48.7+12*cos(b)+.9*valley(b/.43),shade]
  });
  path([[28,eyeY,39,2.1],[25,-4,32,2.4],[19,-5,23,2.25],[12,-2,12,2.1],[4,0,5,2.3],[0,0,4,2.4],[-7,1,-1,2.1],[-14,1,-12,1.6],[-17,3,-19,.8]],176);
  for(let i=0;i<4;i++){
   const dx=cos(PI*i/2),dy=sin(PI*i/2);
   path([[14+3*dx,-2+3*dy,13,.8],[22+8*dx,-4+8*dy,28,2.1],[29+11*dx,eyeY+11*dy,42,1.8],[30+11*dx,eyeY+11*dy,52,.55]],136,15,7)
  }
  // Lacrimal gland and drainage from the inner canthus to the inferior meatus.
  oval([s*41,eyeY+9,45],[4.8,3.1,6.8],163);
  path([[19,eyeY,59,.45],[16,eyeY-1,61,1.1],[15,-11,60,1.8],[14,-17,57,1.4],[12,-29,55,1.35],[9,-40,53,1.1]],157,18);
  // Medial to the middle ear. The orthogonal loops open into a shared vestibule.
  oval([s*35,-28,-25],[2.8,2.6,3.2],179);
  path([[36,-28,-24,1.5],[38,-29,-22,1.3],[40.5,-29.5,-21,.85]],190,9);
  const common=[[32,-24,-28,.77],[33,-26,-27,.82],[35,-28,-25,1]];
  path([[35,-28,-24,.9],[38,-26,-23,1.25],[38,-22,-23,.85],[36,-19.5,-25,.8],[33,-20,-27,.78],...common],208,26);
  path([[35,-29,-26,1],[36,-30,-29,1.18],[36,-29,-33,.77],[34,-26,-34,.73],[32,-24,-32,.76],...common],184,24);
  path([[35,-28,-24,1],[38,-27,-25,1.15],[40,-26,-28,.72],[39,-26,-31,.75],[36,-27,-32,.76],[33,-28,-29,.76],[35,-28,-25,1]],166,24);
  // A tapering spiral on a sloping axis, followed by the vestibular and cochlear nerves.
  path(ring(34,t=>{
   const a=t*5*PI,r=3.6*(1-.88*t),d=r*cos(a);
   return [33+3.6*t+.57*d,-31+r*sin(a),-20+2.7*t-.82*d,1.23-.75*t]
  }),194,62);
  path([[34,-28,-25,1.26],[28,-29,-26,1.35],[23,-30,-28,1.6],[15,-30,-32,1.7],[8,-29,-32,1.9]],164,18);
  path([[33,-31,-20,1.35],[29,-31,-23,1.45],[24,-31,-27,1.25],[13,-31,-32,1.5]],180,15);
  // Lobulated parotid and submandibular glands with their collecting ducts.
  function gland(x,y,z,w,h,d,tilt){
   surface(24,16,(u,v)=>{
    const a=tau*u,b=PI*v,q=cos(b),r=sin(b);
    const lobe=(.07*sin(5*a+2*b)+.055*cos(8*b+3*a)+.036*sin(9*a-7*b))*r;
    const f=r*(1+lobe)*(.92+.24*q);
    return [s*(x+w*f*cos(a)+tilt*q),y+h*q,z+d*f*sin(a)+tilt*q,161+135*lobe+10*q]
   })
  }
  gland(49,-58,0,9,23,16,4);
  gland(26,-94,27,9,10,15,2);
  path([[52,-54,9,1.35],[53,-56,21,1.15],[49,-58,35,1.1],[43,-60,46,1.1],[36,-62,48,1],[29,-62,47,.8]],197,20);
  path([[26,-94,27,1.2],[18,-91,36,1.2],[13,-88,53,.98],[5,-84,62,.85],[3,-80,63,.6]],186,18);
  // Tonsillar fossa flanked by the anterior and posterior pillars.
  oval([s*16,-72,20],[5.4,9.7,5.8],143);
  for(const k of [-1,1])path([[6,-60,23,1.2],[14,-63,21+4*k,2.1],[18,-72,20+7*k,1.9],[16,-80,18+9*k,1.3],[13,-84,17+11*k,.8]],176,14)
 }
 // Vary the section along the oral passage, tongue and laryngeal inlet.
 // Each station holds height, depth, transverse radius and section radius.
 function loft(rows,shape){
  const curves=[0,1,2,3].map(k=>rows.map(p=>p[k]));
  function sample(series,u){
   const f=u*(series.length-1),i=Math.min(series.length-2,Math.floor(f)),t=f-i;
   return cubic(series,i,t)
  }
  function cubic(p,i,t){
   const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(i+2,p.length-1)];
   return b+t*.5*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
  }
  surface(32,28,(u,v)=>shape(u,cos(tau*v),sin(tau*v),...curves.map(p=>sample(p,u))))
 }
 loft([[-70,79,.1,.1],[-68,73,13,3],[-66,62,20,5],[-64,48,24,6],[-65,33,22,6],[-70,21,16,7],[-75,13,11,6],[-78,6,7,3]],
  (u,x,h,y,z,w,r)=>[x*w,y+h*r,z,115+23*h]);
 loft([[-71,71,.1,.1],[-72,67,12,3],[-74,57,19,8],[-77,45,22,13],[-79,33,21,15],[-81,23,17,14],[-85,16,12,10],[-88,11,.1,.1]],
  (u,x,h,y,z,w,r)=>{
   const groove=valley(8*x)*Math.max(h,0)*sin(PI*u);
   return [x*w*(1+.14*h),y+r*h-1.5*groove,z,169+15*h-26*groove+3*sin(35*u+8*x)]
  });
 // The head ends at the jaw. Show the upper throat and epiglottis inside that cut.
 loft([[-78,3,8,3],[-85,8,11,7],[-94,11,10,7],[-104,12,8.5,6.5],[-112,12,8,6.3]],
  (u,x,h,y,z,w,r)=>[x*w,y,z+h*r,135+13*h]);
 loft([[-83,-6,8,2],[-91,-8,10,4],[-101,-9,9,4.4],[-110,-10,8,4]],
  (u,x,h,y,z,w,r)=>[x*w,y,z+h*r,157+10*h]);
 loft([[-78,6,.1,.1],[-80,7,6,1],[-85,10,7,1.3],[-91,14,4,1],[-96,16,1,.5]],
  (u,x,h,y,z,w,r)=>[x*w,y,z+h*r-2.5*x*x*sin(PI*u),197-18*x*x]);
 tube([[-17,-90,0,1.1],[-16,-92,11,1.6],[-12,-93,21,2.2],[0,-94,24,2.7],[12,-93,21,2.2],[16,-92,11,1.6],[17,-90,0,1.1]],212,28);
 surface(30,10,(u,v)=>{
  const a=(u-.5)*PI*1.18,k=cos(a);
  return [(14-3*v)*sin(a),-96-14*v+5*(1-k)*(1-v)-3*valley(a*6)*(1-v),7+(17-4*v)*k-2*sin(a)**2,184+13*k]
 });
}

// Selected superficial and intracranial vessels. Paths use the same head-local
// millimetres as the other structures. Nodes shared at a fork stay coincident.
function buildVessels(tube){
 const sinus=[[0,26,57,.2],[0,46,58,1.35],[0,68,46,1.65],[0,83,22,1.9],
  [0,90,-6,2.1],[0,89,-34,2.28],[0,78,-65,2.46],[0,61,-83,2.56],
  [0,39,-91,2.7],[0,17,-88,2.9],[0,3,-83,2.9]];
 tube(sinus,99,46,9);
 tube([[0,-36,-19,1.9],[0,-26,-15,1.75],[-.8,-16,-12,1.8],[0,-3,-11,1.65]],140,15);
 tube([[-4,3,15,1],[0,3,15.4,1],[4,3,15,1]],154,5);
 for(const sign of [-1,1]){
  // A low-frequency offset breaks the mirror symmetry without separating
  // tributaries from their parent vessels or moving midline joins.
  const path=(tone,...nodes)=>{
   const pts=nodes.map(([x,y,z,r])=>{
    const a=Math.min(x/25,1);
    return [sign*x+.66*a*Math.sin(.12*y+.082*z), y+sign*a*1.22*Math.cos(.073*x-.114*z),
      z+sign*a*.93*Math.sin(y*.129+.044*z), r];
   });
   tube(pts,tone,4*(pts.length-1),pts[0][3]>1.6?9:7);
  };
  // Transverse and sigmoid sinuses continue into the internal jugular.
  path(94,sinus[10],[17,2,-82,2.9],[35,3,-73,2.95],[47,1,-56,2.85],
   [47,-10,-46,2.9],[39,-22,-44,3.5],[32,-29,-36,4.35],[31,-44,-31,3.8],
   [33,-58,-24,3.65],[32,-74,-16,3.75],[31,-86,-13,3.8],[29,-94,-10,3.8]);
  // Cortical veins joining the sagittal sinus.
  path(93,[0,83,22,1.12],[12,82,24,1.08],[20,78,26,.88],[27,74,23,.78],
   [34,65,30,.64],[37,59,33,.37],[44,52,30,.07]);
  path(106,[20,78,26,.67],[18,74,34,.55],[23,66,41,.41],[25,61,44,.07]);
  path(87,[0,89,-34,1.45],[10,88,-34,1.21],[20,87,-28,1.08],[28,83,-23,.91],
   [36,79,-25,.8],[40,75,-15,.68],[47,69,-13,.55],[51,63,-4,.25],[55,55,1,.07]);
  path(101,[28,83,-23,.72],[26,85,-14,.63],[31,82,-2,.47],[30,80,7,.1]);
  path(92,[0,61,-83,1.16],[13,64,-78,.96],[22,62,-74,.85],[32,58,-72,.74],
   [41,57,-63,.68],[46,49,-60,.44],[49,45,-58,.07]);
  path(103,[32,58,-72,.59],[35,49,-74,.48],[35,40,-77,.1]);
  // Carotid bifurcation, internal carotid siphon and cerebral branches.
  path(137,[21,-95,-6,3.26],[22,-85,-6,3.1],[23,-76,-8,3.5],[22,-64,-13,2.63],
   [20,-46,-17,2.42],[21,-30,-20,2.58],[19,-21,-17,2.41],[12,-19,-6,2.32],
   [10,-11,-4,2.26],[11,-8,6,2.24],[11,-3,8,2.04],[12,1,5,1.94],
   [25,3,7,1.63],[39,5,13,1.45],[50,10,14,1.26],[55,14,2,1.17],
   [57,20,-8,.98],[59,24,-22,.87],[57,30,-39,.65],[53,38,-50,.58],
   [50,46,-56,.14]);
  path(144,[55,14,2,1.05],[56,24,9,.92],[53,32,18,.76],[50,36,27,.68],
   [45,42,34,.49],[42,52,34,.13]);
  path(152,[57,20,-8,.9],[58,29,-7,.72],[59,40,-10,.62],[57,51,-14,.51],[56,53,-21,.06]);
  path(145,[12,1,5,1.46],[9,2,12,1.35],[4,3,15,1.17],[3,9,26,1.1],
   [3,22,31,.98],[3,36,26,.79],[3,45,11,.62],[3,47,-17,.12]);
  // Vertebrals, basilar bifurcation and posterior communicating arteries.
  path(141,[13,-85,-26,1.87],[12,-62,-28,1.79],[14,-49,-31,1.73],[9,-41,-25,1.65],[0,-36,-19,1.49]);
  path(150,[0,-3,-11,1.47],[9,-3,-13,1.29],[17,-4,-21,1.16],[22,-4,-35,1.02],
   [20,-4,-49,.84],[24,-2,-63,.69],[24,5,-75,.08]);
  path(146,[9,-3,-13,.86],[11,-2,-4,.82],[12,1,5,.88]);
  // External carotid to the superficial temporal, maxillary and facial arteries.
  path(148,[23,-76,-8,2.16],[31,-65,-5,2.02],[41,-56,-10,1.91],[51,-43,-8,1.75],
   [58,-29,-6,1.51],[62,-14,-3,1.36],[62,-5,3,1.2],[64,8,3,1.09],
   [65,19,9,.97],[62,30,15,.86],[59,35,28,.76],[52,43,41,.58],[44,51,49,.42],[33,58,52,.11]);
  path(139,[65,19,9,.91],[66,31,-3,.81],[66,40,-18,.73],[61,49,-29,.62],
   [55,56,-30,.5],[48,63,-42,.12]);
  path(153,[62,30,15,.7],[59,41,17,.58],[56,50,22,.47],[48,61,23,.08]);
  path(153,[58,-29,-6,1.41],[46,-26,3,1.26],[41,-35,19,1.14],[34,-31,29,.92],
   [27,-27,30,.69],[16,-32,31,.14]);
  path(145,[31,-65,-5,1.48],[35,-74,15,1.37],[40,-83,32,1.28],[43,-76,41,1.32],
   [41,-63,51,1.19],[32,-58,63,1.12],[29,-51,67,.98],[21,-46,72,.9],
   [20,-39,73,.84],[16,-32,71,.77],[16,-23,70,.68],[13,-14,64,.57],[14,-7,61,.12]);
  path(151,[32,-58,63,.8],[28,-56,68,.74],[19,-56,76,.59],[12,-54,81,.51],
   [7,-53,86,.41],[1,-54,87,.09]);
  path(154,[41,-63,51,.75],[32,-69,62,.67],[22,-71,70,.58],[14,-71,80,.42],[4,-72,86,.12]);
  // Facial and retromandibular venous drainage.
  path(101,[32,-74,-16,2.03],[38,-72,2,2.02],[45,-72,22,1.79],[47,-66,38,1.58],
   [45,-52,51,1.49],[41,-39,62,1.28],[30,-26,68,1.1],[19,-17,62,.96],
   [16,-9,59,.86],[14,2,60,.77],[11,16,78,.67],[13,31,73,.52],[11,44,70,.12]);
  path(109,[38,-72,2,1.8],[46,-64,-9,1.65],[52,-50,-16,1.56],[56,-37,-14,1.39],
   [60,-22,-12,1.24],[63,-9,-6,1.07],[63,5,-3,.92],[64,17,-9,.12]);
 }
}

// The neutral illustration is a single indexed mesh, built once. Weld
// parametric seams and poles within a surface so their normals stay smooth.
function contextGeometry(){
 const T=THREE, xyz=[],tones=[],triangles=[];
 function surface(nu,nv,point){
   const ids=[],seams=new Map();
   for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
     const [x,y,z,value]=point(i/nu,j/nv);
     const boundary=!i||!j||i===nu||j===nv;
     const key=boundary&&[x,y,z].map(k=>Math.round(k*1e4)).join(',');
     let id=boundary?seams.get(key):undefined;
     if(id===undefined){
       id=tones.length;
       if(boundary)seams.set(key,id);
       xyz.push(x,y,z);tones.push(value/255)
     }
     const k=ids.length;
     ids.push(id);
     if(i&&j){
       const a=ids[k-nv-2],b=ids[k-nv-1],c=ids[k-1];
       if(a!==b&&a!==c&&b!==c)triangles.push(a,b,c);
       if(b!==id&&c!==id&&b!==c)triangles.push(b,id,c)
     }
   }
 }
 function oval([x,y,z],[rx,ry,rz],shade){
   surface(20,12,(u,v)=>{
     const a=2*Math.PI*u,b=Math.PI*v,s=Math.sin(b);
     return [x+rx*s*Math.cos(a),y+ry*Math.cos(b),z+rz*s*Math.sin(a),shade]
   })
 }
 function tube(nodes,shade,count=24,sides=8){
   const last=nodes.length-1;
   const curve=new T.CatmullRomCurve3(nodes.map(p=>new T.Vector3(...p)));
   // Parallel-transport a normal along the curve. Evaluate positions and
   // radii at matching knot parameters to preserve each vessel bifurcation.
   const tangent=new T.Vector3(),normal=new T.Vector3(),other=new T.Vector3(),turn=new T.Quaternion();
   let center,radius;
   surface(count,sides,(u,v)=>{
     if(!v){
       const next=curve.getTangent(u);
       if(!u)normal.set(Math.abs(next.x)<.85?1:0,Math.abs(next.x)<.85?0:1,0).cross(next).normalize();
       else normal.applyQuaternion(turn.setFromUnitVectors(tangent,next));
       tangent.copy(next);other.crossVectors(tangent,normal);
       center=curve.getPoint(u);
       const f=u*last,i=Math.min(last-1,Math.floor(f));
       radius=T.MathUtils.lerp(nodes[i][3],nodes[i+1][3],f-i)
     }
     const a=v*Math.PI*2,c=radius*Math.cos(a),s=radius*Math.sin(a);
     return [center.x+normal.x*c+other.x*s,center.y+normal.y*c+other.y*s,center.z+normal.z*c+other.z*s,shade]
   })
 }
 buildBrain(surface,tube,oval);
 buildPassages(surface,tube,oval);
 buildVessels(tube);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('shade',new T.Float32BufferAttribute(tones,1));
 geo.setIndex(triangles);geo.computeVertexNormals();
 return geo
}

function makeContext(renderer,head){
 const T=THREE,scene=new T.Scene(),overlay=new T.Scene();
 // R holds the lit gray value, G the coverage. Reserve B for the projected
 // outlines of the current tour subjects, including translucent surfaces.
 const target=new T.WebGLRenderTarget(1,1);
 const gray=new T.ShaderMaterial({
   side:T.DoubleSide,
   vertexShader:`
     attribute float shade;
     varying float tone,fade;
     varying vec3 n;
     void main(){
       tone=shade;n=normalMatrix*normal;
       fade=smoothstep(-110.,-72.,position.y);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying float tone,fade;
     varying vec3 n;
     void main(){
       vec3 N=normalize(n);
       if(N.z<0.)N=-N;
       float diffuse=max(0.,dot(N,normalize(vec3(-.43,.64,.78))));
       float soft=max(0.,dot(N,normalize(vec3(.86,-.1,.6))));
       float sheen=pow(max(0.,dot(N,normalize(vec3(-.23,.35,.95)))),18.);
       float lit=tone*(.53+.45*diffuse+.12*soft)+.07*sheen;
       gl_FragColor=vec4(lit*fade,fade,0.,1.);
     }`
 });
 const mesh=new T.Mesh(contextGeometry(),gray);
 // The context is expressed in tour coordinates, independently of the scan origin.
 mesh.position.set(0,1.92,.368);mesh.scale.set(.0208,.0222,.022);
 scene.add(mesh);
 const shield=new T.MeshBasicMaterial({color:0x0000ff,side:T.DoubleSide,depthTest:false,depthWrite:false});
 const pass=new T.ShaderMaterial({
   transparent:true,depthTest:false,depthWrite:false,
   uniforms:{layer:{value:target.texture},stepUV:{value:new T.Vector2()},strength:{value:0},wash:{value:0}},
   vertexShader:`
     varying vec2 st;
     void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`
     varying vec2 st;
     uniform sampler2D layer;
     uniform vec2 stepUV;
     uniform float strength,wash;
     float nearMask(vec2 d){
       return max(max(texture2D(layer,st+d.xy).b,texture2D(layer,st-d.xy).b),
                  max(texture2D(layer,st+vec2(d.x,-d.y)).b,texture2D(layer,st+vec2(-d.x,d.y)).b));
     }
     void main(){
       vec3 data=texture2D(layer,st).rgb;
       if(data.g<.001||data.b>0.)discard;
       // Leave a little breathing room beside the cutaways. No gray is
       // composited beneath even the transparent portions of the subject.
       float edge=nearMask(stepUV*.52);
       float halo=max(nearMask(stepUV*vec2(1.55,.42)),nearMask(stepUV*vec2(.42,1.55)));
       float a=(1.-smoothstep(0.,.14,edge))*(1.-.62*smoothstep(0.,.6,halo));
       gl_FragColor=vec4(vec3(mix(data.r/data.g,.962,wash)),strength*data.g*a);
     }`
 });
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),pass);
 quad.frustumCulled=false;overlay.add(quad);
 const clear=new T.Color();
 return function drawContext(camera,subjects,alpha,wash,width,height){
   if(alpha<.003)return;
   const scale=Math.min(renderer.getPixelRatio(),Math.sqrt(1550000/(width*height)));
   target.setSize(Math.round(width*scale),Math.round(height*scale));
   renderer.getClearColor(clear);
   const oldAlpha=renderer.getClearAlpha();
   renderer.setRenderTarget(target);
   renderer.setClearColor(0,1);renderer.clear();
   renderer.render(scene,camera);
   if(subjects){
     subjects.overrideMaterial=shield;
     renderer.render(subjects,camera);
     subjects.overrideMaterial=null
   }
   renderer.setRenderTarget(null);renderer.setClearColor(clear,oldAlpha);
   pass.uniforms.stepUV.value.set(1/target.width,1/target.height).multiplyScalar(Math.max(1.7,scale*1.85));
   pass.uniforms.strength.value=alpha;pass.uniforms.wash.value=wash;
   renderer.render(overlay,camera)
 }
}

function makeSinuses(){
 const T=THREE,root=new T.Group(),parts=[],V=(...a)=>new T.Vector3(...a);
 const pi=Math.PI, tau=2*pi;
 // The meniscus clips a continuous 3D surface bounded by each pocket's inner rim.
 // Only the phase, height, swelling and opacity uniforms change as the tour plays.
 const fluidVertex=`
   uniform float dilation;
   attribute float edgeRadius;
   varying vec3 samplePoint;
   void main(){
     samplePoint=vec3(uv,edgeRadius);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy*dilation,position.z,1.);
   }`;
 const fluidFragment=`
   uniform float level,time,phase,alpha;
   varying vec3 samplePoint;
   float glint(vec2 p, vec2 center, vec2 radii){
     vec2 q=(p-center)/radii;
     return pow(max(0.,1.-dot(q,q)),2.);
   }
   float bubble(vec2 p,float x,float off,float r){
     float f=fract(time*.087+off+phase*.13);
     float y=level*(.1+.77*f);
     vec2 c=vec2(x+.017*sin(time*1.66+off*10.),y);
     vec2 delta=(p-c)/r;
     float ring=1.-smoothstep(.04,.29,abs(dot(delta,delta)-.72));
     return (.33*ring + .8*glint(delta,vec2(-.26,.33),vec2(.59,.52)))
         *smoothstep(.0,.2,f)*(1.-smoothstep(.77,1.,f));
   }
   void main(){
     vec2 p=samplePoint.xy;
     float edge=samplePoint.z;
     float w=p.x;
     float x=phase+time*2.45;
     float ripple=.010*sin(x+w*5.7)+.006*sin(w*9.2-x*.71);
     float top=level+smoothstep(0.,.22,level)*(.026*smoothstep(.71,.995,edge)+ripple);
     float gap=top-p.y;
     if(gap<0.)discard;
     float d=gap/max(.075,level);
     float lamp=1.-smoothstep(.48,1.,edge);
     float h=clamp(1.-d,0.,1.);
     float cloud=.055*sin(16.*w+9.*p.y+phase)*cos(10.*p.y-x*.3);
     vec3 c=mix(vec3(.138,.321,.087),vec3(.555,.75,.165),clamp(.13+.63*h+.25*lamp+cloud,0.,1.));
     c+=vec3(.07,.057,.047)*lamp;
     c*=1.-.255*smoothstep(.83,1.,edge);
     c+=vec3(.17,.18,.12)*glint(p,vec2(.34,top-.084),vec2(.239,.10));
     float bead=1.-smoothstep(.001,.046,gap);
     float streak=.4+.6*pow(.5+.5*sin(phase+8.*w+time*.97),3.);
     c=mix(c,vec3(.79,.935,.402),bead*.81);
     c+=vec3(.24,.21,.26)*streak*(1.-smoothstep(.002,.013,abs(gap-.008)));
     #ifndef TINY_CELL
        float speck=bubble(p,.36,.18,.021)+bubble(p,.667,.83,.028)+bubble(p,.57,.46,.012);
        c+=vec3(.51,.43,.33)*speck*(1.-smoothstep(.75,.95,edge));
     #endif
     gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(2.2)),alpha);
     #include <colorspace_fragment>
   }`;
 function geo(rows,cols,fn,colors){
  const g=new T.BufferGeometry(),ps=[],cs=[],inds=[];
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   const a=i/rows,t=j/cols; ps.push(...fn(a,t).toArray());
   if(colors)cs.push(...colors(a,t));
   const k=i*(cols+1)+j;
   if(i<rows&&j<cols)inds.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)
  }
  g.setIndex(inds);g.setAttribute('position',new T.Float32BufferAttribute(ps,3));
  if(colors)g.setAttribute('color',new T.Float32BufferAttribute(cs,3));
  g.computeVertexNormals();
  return g
 }
 function shaped(c,r,k,b,seed,name,roll=0){
  const side=Math.sign(c[0]),center=V(...c),rim=V(-side*Math.sin(b),0,Math.cos(b)),normal=V(side*Math.cos(b),0,Math.sin(b)),up=V(0,1,0);
  const axes=[rim.clone().multiplyScalar(Math.cos(roll)).addScaledVector(up,Math.sin(roll)),up.clone().multiplyScalar(Math.cos(roll)).addScaledVector(rim,-Math.sin(roll))];
  let meshes=[];
  const focus=name==='frontal';
  const group=new T.Group();root.add(group);group.name=name+(side<0?' R':' L');group.position.copy(center);
  const sp=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p);
  function shape(a,rho,depth){
    let w=sp(Math.cos(a),k),h=sp(Math.sin(a),k);
    const o=1+.038*Math.cos(3*a+seed)+.027*Math.sin(5*a+seed*3.49)+.014*Math.sin(7*a+seed);
    if(name==='frontal'){w*=1-.32*h;w+=.15*Math.sin(2.2*h)-.17*h*h;h+=.045*Math.sin(w*4+.86)}
    if(name==='maxillary'){w*=1-.01*h;h+=.08*w-.087*w*w}
    if(name==='sphenoid'){h+=.07*w}
    return V(0,0,0).addScaledVector(axes[0],r[0]*w*rho*o).addScaledVector(axes[1],r[1]*h*rho*o).addScaledVector(normal,r[2]*(depth+.041*Math.sin(3*a)*rho))
  }
  function add(geometry,color,rough=.48,hasV=false,opacity=1){
    const mat=new T.MeshStandardMaterial({color,roughness:rough,vertexColors:hasV,side:T.DoubleSide});
    mat.forceSinglePass=true;
    let mesh=new T.Mesh(geometry,mat); group.add(mesh);mesh.userData.part=name;
    meshes.push([mesh,mat,opacity]);return mesh
  }
  const n=name==='ethmoid'?28:68;
  const cavity=add(geo(19,n,(u,v)=>shape(v*tau,.836*Math.sin(u*1.57),-.72*Math.cos(u*1.57)),(u,v)=>{
   let q=.53+.10*(1-u)+.21*Math.cos(v*tau+1.51)*u+.032*Math.cos(v*tau*3-1)*u-.11*u**4;
   q*=1.1-.23*Math.sin(u*pi);
   return [q+.115,q*.8,q*.85];
  }),0xe47e77,.42,true);
  const outer=add(geo(15,n,(u,v)=>shape(v*tau,1.01*Math.sin(u*1.57),-1.04*Math.cos(u*1.57)-.035), (u,v)=>{
   let q=.78+.14*u+.035*Math.cos(v*tau*4);return [q,q*.97,q*.93]}),0xe7a886,.56,true);
  const inside=add(geo(9,n,(u,v)=>shape(v*tau,.835+.103*u,-.02+.09*Math.sin(u*pi*.93)),(u,v)=>{
   let q=.75+.22*Math.sin(pi*u);return [q,q*.96,q*.94]}),0xffb59f,.4,true);
  {
    const thick=geo(9,n,(u,v)=>shape(v*tau,.64+.301*u,-.02+.174*Math.sin(u*pi*.93)));
    inside.geometry.morphAttributes.position=[thick.attributes.position];
    inside.updateMorphTargets()
  }
  const edge=add(geo(8,n,(u,v)=>shape(v*tau,.935+.077*u,-.005-.032*u+.048*Math.sin(u*pi))),0xffebc8,.48);
  parts.push({group,name,side,meshes,cavity,inside,focus});
  // Reuse the same polygon vertices as the mucosal edge. Polar triangles
  // stay inside a lobed opening even where a horizontal line cuts it twice.
  const tiny=name==='ethmoid',rows=tiny?3:7;
  const contour=Array.from({length:n},(_,i)=>{
    const q=shape(tau*i/n,1,0);return [q.dot(rim),q.y,q.dot(normal)];
  });
  const limit=k=>{const a=contour.map(p=>p[k]);return [Math.min(...a),Math.max(...a)]};
  const [xmin,xmax]=limit(0),[ymin,ymax]=limit(1);
  const verts=[],uv=[],indices=[],radial=[];
  for(let j=0;j<=rows;j++){
   const f=j/rows;
   for(let i=0;i<n;i++){
    const [x,y,z]=contour[i],depth=r[2]*(.081*(1-f*f)-.008)+z*f*.76;
    verts.push(x*f,y*f,depth);
    uv.push((x*f-xmin)/(xmax-xmin),(y*f-ymin)/(ymax-ymin));
    radial.push(f);
    if(j<rows){
     const a=n*j+i,l=n*j+(i+1)%n;
     if(j)indices.push(a,l,a+n);
     indices.push(l,l+n,a+n)
    }
   }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('edgeRadius',new T.Float32BufferAttribute(radial,1));
  geometry.setIndex(indices);
  const u={time:{value:0},level:{value:0},phase:{value:seed+(side<0?.312:1.06)},
           alpha:{value:1},dilation:{value:.84}};
  const liquid=new T.ShaderMaterial({side:T.DoubleSide,uniforms:u,defines:tiny?{TINY_CELL:1}:{},
    vertexShader:fluidVertex,fragmentShader:fluidFragment});
  liquid.forceSinglePass=true;
  const sheet=new T.Mesh(geometry,liquid);
  sheet.name='Retained mucus';sheet.matrixAutoUpdate=false;
  sheet.matrix.makeBasis(rim,up,normal);sheet.matrixWorldNeedsUpdate=true;
  sheet.visible=false;group.add(sheet);
  const target=focus?(side<0?.87:.74):
    name==='maxillary'?(side<0?.53:.42):
    name==='sphenoid'?(side<0?.40:.32):
    (side<0?.51:.403)+.126*Math.sin(seed*2.2+.83);
  const delay=focus?0:name==='maxillary'?.08:tiny?.13+.04*Math.sin(seed):.19;
  parts.at(-1).animate=(fill,t,alpha,swelling)=>{
    const step=Math.min(1,Math.max(0,(fill-delay)/(1-delay)));
    sheet.visible=step>.003&&alpha>.009;
    if(!sheet.visible)return;
    u.dilation.value=.838-.195*swelling;u.time.value=t;
    u.level.value=target*step;
    u.alpha.value=Math.min(1.,alpha*(1.36-.36*alpha));
    if(liquid.transparent!==(alpha<.999)){
      liquid.transparent=alpha<.999;liquid.depthWrite=!liquid.transparent;liquid.needsUpdate=true;
    }
  };
 }
 for(let s of [-1,1]){
  shaped([s*.378,2.36,1.98],[.345,.347,.186],.90,.965,1.87,'frontal',-.12);
  shaped([s*.635,1.209,1.542],[.443,.398,.32],.7,.72,.39,'maxillary',.05);
  shaped([s*.212,1.566,.784],[.271,.219,.195],.81,.26,2.8,'sphenoid',-.23);
  // The ethmoid is a labyrinth of small separate air cells.
  [[1.155,1.767,.13,.112],[1.383,1.801,.116,.124],[1.61,1.81,.116,.117],[1.822,1.84,.103,.113],[1.17,1.578,.121,.091],[1.347,1.601,.095,.092],[1.54,1.627,.113,.089],[1.744,1.639,.108,.114]].forEach(([z,y,w,h],i)=>{
    shaped([s*(.265+.04*Math.cos(i*2.51)),y,z],[w,h,.103],.85,(i%4===3?.925:i%4===2?.582:.29),i*1.1,'ethmoid',i*.37)
  })
 }
 const blush=new T.Color(0xffb59f),red=new T.Color(0xf64736),dark=new T.Color(0xbd2e30),normal=new T.Color(0xe47e77);
 function update(inflame,fill,t,alpha,far,cheek,viewSide){
  for(const item of parts){
   const {group,name,side,meshes,cavity,inside,focus}=item;
   let a=alpha*(side===viewSide?1:far)*(name==='maxillary'?cheek:1);
   group.visible=a>.006;
   if(!group.visible)continue;
   const swelling=inflame*(side<0?1:.83)*(focus?1:name==='ethmoid'?.72:name==='maxillary'?.61:.53);
   if(inside.morphTargetInfluences)inside.morphTargetInfluences[0]=swelling;
   inside.material.color.copy(blush).lerp(red,swelling);
   cavity.material.color.copy(normal).lerp(dark,swelling);
   for(let i=0;i<meshes.length;i++){
    const [o,m,k]=meshes[i];const opacity=a*k*(a<.92&&i===1?.44:1);
    m.opacity=opacity;const transparent=opacity<.999;
    if(m.transparent!==transparent){m.transparent=transparent;m.depthWrite=!transparent;m.needsUpdate=true}
    o.renderOrder=side===viewSide?0:-3;
   }
   if(item.animate)item.animate(fill,t,a,swelling)
  }
 }
 return {root,update}
}

/* Lateral nasal walls, turbinates, palate and upper pharynx.
   Rails contain the upper/posterior and lower/anterior contour, in Y,Z,
   then transverse radius and an optional lateral shift. */
function makeAirway(){
  const root=new THREE.Group(), parts=[];
  root.name='Nasal cavity and upper pharynx';
  const C=s=>new THREE.Color(s);
  function rail(points, kind, side, color1, color2, n=54, m=28){
    const get=(t,k)=>{
      const f=Math.min(points.length-1.0000001,t*(points.length-1)), i=Math.floor(f);
      const s=f-i, a=points[Math.max(0,i-1)][k]||0,b=points[i][k]||0,
            c=points[i+1][k]||0,d=points[Math.min(i+2,points.length-1)][k]||0;
      return b+s*.5*(c-a+s*(2*a-5*b+4*c-d+s*(3*(b-c)+d-a)));
    };
    const verts=[],colors=[],swollen=[],tri=[];
    for(let i=0;i<=n;i++){
      const u=i/n,[yt,zt,yb,zb,r,offset]=[0,1,2,3,4,5].map(k=>get(u,k));
      const avgY=(yt+yb)/2,avgZ=(zt+zb)/2;
      for(let j=0;j<m;j++){
        const a=2*Math.PI*j/m, b=Math.sin(a), c=Math.cos(a);
        let h=b,w=c,shade=1, swell=0, lift=0;
        if(kind==='wall'){
          // Emphasize the mucosal rim along the sectional contour.
          const q=Math.pow(Math.abs(b),5),floor=Math.max(0,-b), nose=Math.min(1,Math.max(0,(u-.32)*6));
          w=c*(1-.45*nose+.17*nose*q);
          shade=.66+.2*q+.14*floor-.23*nose*(1-q);
          shade*=1-.35*Math.pow(Math.max(0,(.16-u)*6.25),1.5);
          shade+=.07*Math.sin(3*a+.2)*Math.sin(u*12.5);
          swell=.055+.12*nose;
        }else if(kind==='fold'){
          // Tapered root, projecting rounded lip and shadow underneath.
          w=c*(1-.23*b);
          lift=-b*Math.min(.022,Math.max(0,r)*.41)*side;
          shade=.86+.12*c*side+.15*b-.13*b*b;
          shade*=.94+.06*Math.sin(3.14*u);
          swell=.37;
        }else if(kind==='palate'){
          h=b-.5*c*c;
          w=Math.sign(c)*Math.pow(Math.abs(c),.68);
          shade=.84+.14*b+.05*Math.cos(3*a);
        }else{
          shade=.81+.13*b+.05*Math.cos(2*a);
        }
        const x=offset+lift+w*Math.max(.001,r),dy=h*(yt-yb)/2,dz=h*(zt-zb)/2;
        verts.push(x,avgY+dy,avgZ+dz);
        swollen.push(x+swell*(x-offset)*.58,avgY+dy*(1+swell*.83),avgZ+dz*(1+swell*.51));
        colors.push(shade,shade,shade);
        if(i<n){
          const p=i*m+j,l=i*m+(j+1)%m;
          tri.push(p,l,p+m,l,l+m,p+m);
        }
      }
    }
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geom.morphAttributes.position=[new THREE.Float32BufferAttribute(swollen,3)];
    geom.setIndex(tri);
    geom.computeVertexNormals();
    const mat=new THREE.MeshStandardMaterial({color:color1,vertexColors:true,
       side:THREE.DoubleSide,roughness:kind==='palate'?.64:.43,metalness:0});
    mat.forceSinglePass=true;
    const mesh=new THREE.Mesh(geom,mat);
    mesh.name={wall:'Nasopharynx and nasal lining',fold:'Nasal turbinate',palate:'Hard palate',soft:'Soft palate'}[kind];
    mesh.userData.part='airway';
    root.add(mesh);parts.push({mesh,mat,hue:C(color1),red:C(color2),far:side>0});
  }
  rail([
    [-.56,.197,-.56,.476,.194],[-.25,.20,-.25,.52,.2],
    [.07,.214,.07,.565,.213],[.43,.225,.38,.605,.232],
    [.78,.256,.622,.652,.242],[1.047,.29,.722,.74,.231],
    [1.19,.42,.777,.853,.207],[1.253,.63,.78,.976,.194],
    [1.326,.844,.79,1.11,.181],[1.48,1.057,.80,1.252,.16],
    [1.633,1.24,.813,1.405,.153],[1.73,1.46,.848,1.555,.147],
    [1.726,1.702,.88,1.735,.142],[1.631,1.859,.898,1.897,.142],
    [1.51,2,.916,2.06,.152],[1.362,2.18,.94,2.21,.17],
    [1.215,2.338,.921,2.297,.16],[1.121,2.427,.969,2.382,.115],
    [1.082,2.442,1.0,2.421,.076],[1.042,2.44,1.04,2.438,.001]
  ],'wall',0,0xe4847b,0xe85a54,94,40);
  for(const side of [-1,1]){
    // [longitudinal position, center height, height, lateral extent, offset]
    const fold=(r,shade)=>rail(r.map(([z,y,h,w,x])=>[y+h,z,y-h,z,w,side*x]),'fold',side,shade,0xea6657,48,24);
    fold([
      [.795,.951,.001,.003,.124],[.803,.953,.029,.021,.131],[.853,.963,.064,.043,.14],
      [1.013,.986,.083,.068,.135],[1.294,1.027,.094,.085,.132],
      [1.545,1.047,.089,.091,.133],[1.79,1.06,.084,.08,.138],
      [1.943,1.084,.099,.084,.148],[2.058,1.126,.085,.079,.141],
      [2.103,1.132,.054,.047,.132],[2.116,1.133,.03,.025,.13],[2.121,1.134,.001,.002,.126]
    ],0xffad98);
    fold([
      [.919,1.151,.002,.002,.127],[.928,1.15,.031,.024,.131],[.972,1.148,.056,.041,.137],
      [1.125,1.181,.081,.063,.139],[1.389,1.224,.089,.079,.139],
      [1.603,1.26,.087,.074,.138],[1.77,1.303,.096,.082,.134],
      [1.86,1.36,.073,.06,.122],[1.897,1.371,.047,.042,.108],[1.909,1.373,.022,.022,.103],[1.912,1.374,.001,.002,.099]
    ],0xffae9a);
    fold([
      [1.085,1.344,.001,.002,.093],[1.153,1.365,.059,.047,.107],
      [1.324,1.407,.064,.06,.113],[1.522,1.45,.062,.056,.12],
      [1.642,1.49,.068,.061,.117],[1.684,1.498,.05,.045,.108],[1.698,1.5,.027,.025,.105],[1.702,1.5,.001,.002,.103]
    ],0xf2a08e);
  }
  rail([
    [.768,1.024,.754,1.017,.20],[.801,1.128,.72,1.11,.31],[.822,1.356,.719,1.35,.374],
    [.86,1.587,.756,1.576,.402],[.895,1.83,.771,1.81,.373],[.91,2.007,.745,1.975,.283],
    [.928,2.123,.683,2.105,.176],[.89,2.175,.701,2.159,.096],[.811,2.185,.81,2.185,.003]
  ],'palate',0,0xffe2b7,0xffdeb0,46);
  rail([
    [.369,.613,.37,.615,.004],[.401,.583,.384,.661,.043],
    [.505,.596,.443,.704,.092],[.699,.675,.536,.79,.17],
    [.804,.816,.64,.895,.247],[.821,.974,.687,1.013,.306],
    [.796,1.151,.707,1.155,.325],[.753,1.26,.739,1.26,.12]
  ],'soft',0,0xf5a48e,0xf28d7b,42);
  function update(swelling=0,alpha=1,far=1,t=0){
    const a=THREE.MathUtils.clamp(alpha,0,1);
    const s=THREE.MathUtils.clamp(swelling,0,1);
    root.visible=a>.005;
    for(const part of parts){
      const {mesh,mat,hue,red}=part;
      const opacity=a*(part.far?far:1);
      mesh.visible=opacity>.005;
      mesh.morphTargetInfluences[0]=s;
      mat.color.copy(hue).lerp(red,s);
      mat.opacity=opacity;
      const transparent=opacity<.998;
      if(mat.transparent!==transparent){mat.transparent=transparent;mat.depthWrite=!transparent;mat.needsUpdate=true;}
    }
  }
  update(0,1,1,0);
  return {root,update};
}

// Sections through the auditory tube, middle ear, membrane and auditory canal.
// Units and placement follow the reference head in this scene.
function makeEars(){
  const T=THREE, root=new T.Group(), V=(x,y,z)=>new T.Vector3(x,y,z), pi=Math.PI;
  const view=V(-.74,.04,.67).normalize(), up=V(0,1,0), u=V(.67,0,.74).normalize(), near=V(-.74,0,.67).normalize();
  const mul=(p,a,i,b,j,c,k)=>p.clone().addScaledVector(a,i).addScaledVector(b,j).addScaledVector(c,k);
  const side=new T.Group();
  root.add(side);
  const mat=(color,roughness=.46,opacity=1)=>new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1});
  const add=(g,m,part='ear')=>{
    const o=new T.Mesh(g,m);
    o.userData.part=part;
    side.add(o);
    return o;
  };
  const patch=(n,m,pos,material,part,motion)=>{
    const g=new T.BufferGeometry(), verts=[], target=[], idx=[];
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const p=pos(i/n,j/m,0);
      verts.push(p.x,p.y,p.z);
      if(motion){ const q=pos(i/n,j/m,1); target.push(q.x,q.y,q.z); }
      const k=i*(m+1)+j;
      if(i<n&&j<m)idx.push(k,k+m+1,k+1,k+1,k+m+1,k+m+2);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    g.setIndex(idx);g.computeVertexNormals();
    if(motion){
      g.morphAttributes.position=[new T.Float32BufferAttribute(target,3)];
      const h=new T.BufferGeometry();
      h.setIndex(idx);h.setAttribute('position',g.morphAttributes.position[0]);
      h.computeVertexNormals();g.morphAttributes.normal=[h.attributes.normal];
    }
    const o=add(g,material,part);
    if(motion)o.userData.motion=motion;
    return o;
  };
  const path=(a,b,r,c,part='ear',loop=false,n=20)=>{
    let pts=Array.isArray(a)?a:Array.from({length:b},(_,k)=>a(k/(b-(loop?0:1))));
    return add(new T.TubeGeometry(new T.CatmullRomCurve3(pts,loop),n,r,8,loop),c,part);
  };
  const ball=(p,x,y,z,m,part='ear')=>{
    let o=add(new T.SphereGeometry(1,20,14),m,part);
    o.position.copy(p);o.scale.set(x,y,z);return o;
  };
  const tau=2*pi;
  const cartilage=mat(0x268f94,.33), trim=mat(0x7cdbd1,.28), pink=mat(0xf29f92,.41), mucosa=mat(0xfbc8b1,.41), lumen=mat(0x235267,.54);
  const tubeCurve=new T.CatmullRomCurve3([V(-.25,.86,.57),V(-.406,.97,.45),V(-.602,1.066,.28),V(-.769,1.159,.124),V(-.901,1.219,.084)]);
  const frames=new Map();
  const frame=(s)=>{
    if(frames.has(s))return frames.get(s);
    const d=tubeCurve.getTangent(s), a=d.clone().cross(view).normalize(), b=a.clone().cross(d).normalize();
    const rim=.064+.044*Math.exp(-s*8)+.012*Math.exp(-Math.pow((s-1)/.12,2))+.007*Math.cos(pi*s);
    const f={p:tubeCurve.getPoint(s),a,b,d,rim};
    frames.set(s,f);return f;
  };
  function mount(s,angle,r){
    const f=frame(s);
    return mul(f.p,f.a,r*Math.cos(angle),f.b,-r*.93*Math.sin(angle),f.d,0);
  }
  function shellR(s){return frame(s).rim-.014}
  function airR(s,w){
    const rest=shellR(s)*(.61+.11*s);
    const occlusion=1/(1+Math.exp((s-.69)*19));
    return rest*(1-w*(.84+.13*Math.sin(pi*s))*occlusion);
  }
  const a0=-.245,a1=pi+.245;
  const theta=t=>a0+t*(a1-a0);
  patch(36,18,(s,v)=>mount(s,theta(v),frame(s).rim),cartilage,'tube');
  patch(36,18,(s,v,w)=>mount(s,theta(v),airR(s,w)),lumen,'tube','swell');
  for(const a of [a0,a1]){
    patch(36,4,(s,v)=>mount(s,a,shellR(s)+.014*v),cartilage,'tube');
    patch(36,9,(s,v,w)=>{
      const r=airR(s,w)*(1-v)+shellR(s)*v;
      const f=frame(s);
      return mount(s,a,r).addScaledVector(f.b,(.003+.011*w*(1-s))*Math.sin(pi*v));
    },pink,'tube','swell');
    patch(36,4,(s,v,w)=>{
      const r=airR(s,w)+.0035*v;
      return mount(s,a,r).addScaledVector(frame(s).b,.002);
    },mucosa,'tube','swell');
    path(s=>mount(s,a,frame(s).rim),35,.0031,trim,'tube',false,40);
  }
  for(const s of [0,1]){
    patch(24,6,(v,t,w)=>mount(s,theta(v),airR(s,w)*(1-t)+shellR(s)*t),pink,'tube','swell');
    patch(24,2,(v,t)=>mount(s,theta(v),shellR(s)+.014*t),cartilage,'tube');
    path(t=>mount(s,theta(t),frame(s).rim),24,.005,trim,'tube',false,28);
  }
  // Flared pharyngeal ostium in the lateral wall behind the nasal cavity.
  path(t=>mount(0,tau*t,frame(0).rim*.98),36,.009,cartilage,'tube',true,42);
  patch(42,5,(v,t,w)=>mount(0,tau*v,airR(0,w)*(1-t)+frame(0).rim*t).addScaledVector(frame(0).d,-.005*Math.sin(pi*t)),pink,'tube','swell');
  patch(42,3,(v,t,w)=>mount(0,tau*v,airR(0,w)*t),lumen,'tube','swell');
  // Middle ear in cut section, showing a shallow recess and the ossicles.
  const center=V(-.970,1.286,-.032);
  function middle(x,y,z){return mul(center,u,.159*x,up,.181*y,near,.141*z)}
  const shell=mat(0xf7ceaa),recess=mat(0x995654),edge=mat(0xffe6c5),bone=mat(0xfff1d5,.37);
  const ell=(a,t,r)=>middle(r*Math.cos(a)*Math.sin(t),r*Math.sin(a)*Math.sin(t),-r*Math.cos(t));
  
  const section=t=>-.014+t*(tau-.825);
  const socket=(a,t)=>ell(a, .001+t*(1.55-.59*Math.max(0,1-Math.pow((a+.4265)/.4125,2))**.45),1);
  for(const [r,m] of [[1.066,shell],[.978,recess]]) {
    patch(48,17,(a,t)=>ell(section(a),.001+t*1.55,r),m);
    patch(14,15,(a,t)=>socket(-.839+a*.825,t).sub(center).multiplyScalar(r).add(center),m);
  }
  patch(48,4,(a,t)=>ell(section(a),1.551,.978+.088*t),edge);
  path(t=>ell(section(t),1.552,1.025),42,.005,edge,'ear',false,48);
  const nerve=(arr,r)=>path(arr.map(([a,b,c])=>middle(a,b,c)),0,r,bone,'ear',false,16);
  const knob=(a,b,c,r)=>ball(middle(a,b,c),r,r*1.11,r*.96,bone);
  nerve([[-.65,-.14,.20],[-.58,.23,.1],[-.45,.52,.07],[-.28,.69,.02]],.013);
  knob(-.28,.69,.02,.029);
  nerve([[-.27,.66,.01],[-.055,.665,-.07],[.09,.50,-.16],[.134,.27,-.20],[.27,.23,-.23]],.011);
  knob(-.034,.65,-.055,.025);
  nerve([[.25,.22,-.225],[.43,.29,-.31],[.49,.17,-.33],[.43,.054,-.3],[.25,.22,-.225]],.006);
  nerve([[.47,.297,-.315],[.48,.047,-.323]],.008);
  const fluidMat=mat(0xf6a825,.18,.94), surface=mat(0xffd05d,.18,.97), glint=mat(0xffeba2,.22);
  for(const m of [fluidMat,surface])m.emissive.setHex(0x532900);
  // The exposed liquid surface stays horizontal as the volume rises.
  const wet=new T.Group();side.add(wet);
  const basin=(o,depth=1)=>{side.remove(o);wet.add(o);o.renderOrder=depth;return o};
  const pool=basin(patch(18,24,(a,b)=>middle((a-.5)*1.8,b,0),fluidMat),2);
  const meniscus=basin(patch(24,8,(a,b)=>middle((a-.5)*1.8,b,0),surface),3);
  const beads=[[-.25,.024,.009],[.35,.069,.016],[.51,.053,.008],[.12,.12,.006],[.07,.055,.01]].map(([x,h,r])=>{
    const b=basin(ball(center,r,r*.91,r,glint),4);b.userData.liquid=[x,h,r];return b;
  });
  let lastF=-1;
  function setFluid(f){
    if(f===lastF)return;lastF=f;
    wet.visible=f>.003;if(!wet.visible)return;
    const y=-.964+f*1.24;
    for(const [o,n,m] of [[pool,18,24],[meniscus,24,8]]){
      const g=o.geometry, v=g.attributes.position;
      for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
        const a=i/n,b=j/m;
        const Y=o===pool?-.964+(y+.964)*a:y;
        const r=Math.sqrt(Math.max(0,.949-Y*Y));
        const theta=(o===pool?b:a)*pi;
        const x=r*Math.cos(theta),z=r*Math.sin(theta)*(o===pool?.21:.21-1.18*b);
        const p=middle(x,Y,z);
        v.setXYZ(i*(m+1)+j,p.x,p.y,p.z);
      }
      v.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
    }
    for(const b of beads){
      const [x,h,r]=b.userData.liquid;
      b.visible=f>h+.22;
      b.position.copy(middle(x,y-h,.195));b.scale.setScalar(r);
    }
  }
  // The lateral canal is sectioned lengthwise, leaving the membrane visible.
  const drumC=V(-1.12,1.25,-.045);
  const canalPath=new T.CatmullRomCurve3([drumC,V(-1.24,1.253,-.062),V(-1.34,1.274,.001),V(-1.425,1.29,.055)]);
  const pearl=mat(0xc0dde8,.27,.91),rim=mat(0xffe0c6,.4),ring=mat(0xe7b292,.45),wall=mat(0xd08a76), blood=mat(0x972c29,.5);
  const canalP=(s,angle,offset=0)=>{
    const r=1-.11*Math.sin(s*pi)+.27*Math.pow(s,4);
    const p=canalPath.getPoint(s);
    return p.add(V(0,Math.cos(angle)*(.118*r+offset),-Math.sin(angle)*(.101*r+offset)));
  };
  patch(30,20,(s,a)=>canalP(s,a*pi,.02),ring);
  patch(30,20,(s,a)=>canalP(s,a*pi),wall);
  for(let a of [0,pi]){
    patch(30,3,(s,r)=>canalP(s,a,.02*r),rim);
    path(s=>canalP(s,a,.005),24,.004,rim,'ear',false,30);
  }
  path(a=>canalP(1,a*pi,.01),21,.012,rim,'ear',false,24);
  path(a=>canalP(0,a*tau,.003),36,.008,rim,'ear',true,48);
  function membrane(a,v,r){
    a*=tau;
    const jiggle=1+.16*Math.sin(3*a)+.11*Math.cos(5*a+.2)+.083*Math.cos(8*a);
    const Y=-.047+.027*r*jiggle*Math.cos(a),Z=-.037+.020*r*jiggle*Math.sin(a);
    const y=Y*(1-v)+v*.118*Math.cos(a),z=Z*(1-v)+v*.101*Math.sin(a);
    const d=Math.min(1,Math.hypot(y/.118,z/.101));
    return drumC.clone().add(V(.011*(1-d),y,z));
  }
  const drum=patch(64,12,membrane,pearl,'ear','tear');
  drum.renderOrder=5;
  const wound=patch(64,3,(a,v,r)=>membrane(a,.027*r*v,r).add(V(-.0015,0,0)),blood,'ear','tear');
  wound.renderOrder=6;
  const opening=patch(64,2,(a,v,r)=>{
    let p=membrane(a,0,r);
    return V(-1.109,1.203,-.082).lerp(p,v).add(V(.002,0,0));
  },mat(0x722818,.5),'ear','tear');
  const hammer=path([V(-1.120,1.341,-.05),V(-1.118,1.318,-.046),V(-1.114,1.26,-.033),V(-1.115,1.25,-.043)],0,.0067,bone);

  const umbo=ball(V(-1.114,1.251,-.043),.009,.009,.008,bone);
  // Gentle lateral displacement of the drum under pressure. Keep the
  // attachment fixed and move the malleus handle with the membrane.
  const press=[drum,wound,opening,hammer];
  for(const o of press){
    const g=o.geometry, source=g.attributes.position;
    const p=source.clone();
    const tones=[];
    for(let i=0;i<p.count;i++){
      const z=(p.getZ(i)+.045)/.101,y=(p.getY(i)-1.25)/.118;
      const d=Math.hypot(z,y);
      p.setX(i,p.getX(i)-.053*Math.max(0,1-d*d));
      if(o===drum){
        const gloss=Math.exp(-Math.pow((Math.atan2(y,z)+.83)/.21,2)-Math.pow((d-.48)/.33,2));
        const shade=.90+.16*Math.cos(1.8*d)+.33*gloss;
        tones.push(shade-.1*d,shade-.16*d,shade-.18*d);
      }
    }
    if(o===drum){
      g.setAttribute('color',new T.Float32BufferAttribute(tones,3));
      pearl.vertexColors=true;
    }
    const h=new T.BufferGeometry();
    h.setAttribute('position',p);h.setIndex(g.index);h.computeVertexNormals();
    if(!g.morphAttributes.position)g.morphAttributes.position=[];
    if(!g.morphAttributes.normal)g.morphAttributes.normal=[];
    g.morphAttributes.position.push(p);
    g.morphAttributes.normal.push(h.attributes.normal);
    o.updateMorphTargets();
  }
  const rivulet=ball(V(-1.122,1.202,-.084),.011,.02,.013,surface);
  rivulet.renderOrder=7;
  const other=side.clone();other.scale.x=-1;root.add(other);
  const farMaterials=new Map();
  other.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material;
    let f=farMaterials.get(m);
    if(!f){
      f=m.clone();f.transparent=true;f.depthWrite=false;f.opacity=0;
      farMaterials.set(m,f);
    }
    o.material=f;
    o.renderOrder=-1;
    o.userData.far=true;
  });
  other.children[side.children.indexOf(wet)].visible=false;
  for(const hidden of [opening,wound,rivulet])other.children[side.children.indexOf(hidden)].visible=false;
  const active=side.children.filter(o=>o.userData.motion);
  const rose=new T.Color(0xf49b8d),inflamed=new T.Color(0xde2921),pearlBase=pearl.color.clone(),drumRed=new T.Color(0xf58477);
  // Fade the two cutaways independently as the camera turns to the face.
  const startOpacity=new Map([...farMaterials.keys()].map(m=>[m,m.opacity]));
  function update(swelling=0,fluid=0,tear=0,detail=0,t=0,far=0,nearOpacity=1){
    const w=T.MathUtils.clamp(swelling,0,1),f=T.MathUtils.clamp(fluid,0,1),r=T.MathUtils.clamp(tear,0,1);
    other.visible=far>.005;
    side.visible=nearOpacity>.003;
    if(!side.visible&&!other.visible)return;
    for(const mesh of active)mesh.morphTargetInfluences[0]=mesh.userData.motion==='swell'?w:r;
    const bulge=f*(1-.8*r);
    for(const o of press)o.morphTargetInfluences[o.morphTargetInfluences.length-1]=bulge;
    umbo.position.x=-1.114-.053*bulge;
    pink.color.copy(rose).lerp(inflamed,w);
    mucosa.color.setRGB(.99,.59-w*.37,.49-w*.31);
    pearl.color.copy(pearlBase).lerp(drumRed,.68*f);
    startOpacity.set(pearl,.9-.085*detail);
    for(const [m,fm] of farMaterials){
      const base=startOpacity.get(m);
      fm.opacity=base*far;fm.depthWrite=far>=.999&&base===1;
      m.opacity=base*nearOpacity;
      const alpha=m.opacity<.999;
      if(m.transparent!==alpha){m.transparent=alpha;m.depthWrite=!alpha;m.needsUpdate=true}
      m.forceSinglePass=fm.forceSinglePass=true;
    }
    opening.visible=wound.visible=r>.005;
    rivulet.visible=r>.09;
    if(rivulet.visible){
      const fall=(.79*t)%1;
      const s=.016*r*(1-.70*fall)*Math.min(1,6*(1-fall));
      rivulet.position.set(-1.125-.115*fall-.035*bulge,1.204-.059*fall,-.079+.011*fall);
      rivulet.scale.set(s,s*1.66,s);
    }
    setFluid(f);
  }
  update();
  return {root,update};
}

function makeSpray(){
  // A single draw call for the elastic jets and their detached satellite drops.
  // Use the same camera space and depth as the head, but let each drop keep
  // moving independently once its stretch of liquid separates from the nose.
  const T=THREE,V=()=>new T.Vector3(),root=new T.Group(),g=new T.BufferGeometry();
  const mat=new T.ShaderMaterial({
    vertexShader:`
      varying vec3 N;
      void main(){
        N=normal;
        gl_Position=projectionMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 N;
      float shine(vec3 n, vec3 c, float p){
        return pow(max(dot(n,normalize(c)),0.),p);
      }
      void main(){
        vec3 n=normalize(N);
        float rim=1.-clamp(n.z,0.,1.);
        float sun=dot(n,vec3(-.43,.71,.55));
        vec3 c=mix(vec3(.106,.29,.032),vec3(.66,.834,.124),smoothstep(-.64,.96,sun));
        c+=vec3(.151,.127,.048)*shine(n,vec3(.04,-.72,1.),5.);
        c+=vec3(.22,.27,.104)*rim*rim;
        c+=vec3(.084,.085,.056)*shine(n,vec3(-.44,.52,1.),10.);
        c=mix(c,vec3(.995,1.,.895),min(1.,1.48*shine(n,vec3(-.47,.46,1.),39.)));
        c+=vec3(.31,.32,.26)*shine(n,vec3(.79,-.39,.55),28.);
        c*=1.-.29*smoothstep(.70,1.,rim);
        gl_FragColor=vec4(clamp(c,0.,1.),1.);
      }`
  });
  const mesh=new T.Mesh(g,mat);
  mesh.frustumCulled=false;
  root.add(mesh);
  const sides=10,steps=28,capacity=15000;
  const pos=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  const norms=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',pos);g.setAttribute('normal',norms);
  const indices=[],circle=[];
  for(let k=0;k<sides;k++)circle.push([Math.cos(k*Math.PI*2/sides),Math.sin(k*Math.PI*2/sides)]);
  for(let k=0;k<capacity-sides;k++){
    const l=k%sides===sides-1?k+1-sides:k+1;
    indices.push(k,l,k+sides,l,l+sides,k+sides);
  }
  g.setIndex(indices);
  const radii=new Float32Array(steps+1),center=V(),dir=V(),cross=V(),u=V(),v=V(),ref=V();
  const A=V(),B=V(),bend=V(),diff=V(),flow=V();
  const clamp=x=>Math.max(0,Math.min(1,x)),s=x=>(x=clamp(x),x*x*(3-2*x));
  let row=0;
  // Close a fluid volume around a curved centerline. The radius derivative
  // turns the normals around the rim of each bulb for a continuous highlight.
  function volume(a,b,curve,width,large,phase){
    const n=large?steps:10;
    if(width<(large?.012:.003)||sides*(row+n+1)>capacity)return;
    diff.subVectors(b,a);
    const length=diff.length();
    if(length<.003)return;
    const radial=large?Math.min(.27,width/length):.5;
    for(let j=0;j<=n;j++){
      const x=j/n;
      if(!large)radii[j]=width*Math.sqrt(4*x*(1-x))*(.84+.31*x);
      else {
        const f=(1-x)/Math.max(.07,radial);
        const bulb=f<1?Math.sqrt(Math.max(0,f*(2-f))):Math.exp(-.54*(f-1)*(f-1));
        const neck=.33+.075*Math.sin(phase+x*19)+.16*Math.exp(-120*(x-.18)*(x-.18));
        const base=Math.sqrt(Math.max(0,1-Math.pow(1-clamp(x/(radial*.73)),2)));
        radii[j]=width*(f<1?bulb:neck+(1-neck)*bulb)*base;
      }
    }
    ref.set(0,0,1);
    if(Math.abs(diff.z)>.8*length)ref.set(0,1,0);
    // A zero-radius ring at each end also separates successive volumes.
    // Degenerate caps can be bridged without introducing visible faces.
    for(let j=0;j<=n;j++,row++){
      const x=j/n,rad=radii[j];
      center.copy(a).addScaledVector(diff,x).addScaledVector(curve,4*x*(1-x));
      dir.copy(diff).addScaledVector(curve,4-8*x);
      const dr=j===0?50:j===n?-50:(radii[j+1]-radii[j-1])*n/(2*Math.max(.002,dir.length()));
      dir.normalize();u.crossVectors(dir,ref).normalize();v.crossVectors(dir,u);
      const inv=1/Math.sqrt(1+dr*dr);
      for(let k=0;k<sides;k++){
        const [c,h]=circle[k];
        cross.copy(u).multiplyScalar(c).addScaledVector(v,h);
        const idx=row*sides+k;
        pos.setXYZ(idx,center.x+cross.x*rad,center.y+cross.y*rad,center.z+cross.z*rad);
        cross.addScaledVector(dir,-dr).multiplyScalar(inv);
        norms.setXYZ(idx,cross.x,cross.y,cross.z);
      }
    }
  }
  const jets=[],prev=[V(),V()],now=[V(),V()],axis=V(),motion=V();
  let last,next,id,seed,facing;
  function reset(){
    seed=124061;last=-1;facing=false;next=0;id=0;row=0;jets.length=0;root.visible=false;g.setDrawRange(0,0)
  }
  function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  function launch(which,time,frac,amount,delta,big=0){
    const base=V().lerpVectors(prev[which],now[which],frac);
    const side=which?1:-1;
    motion.subVectors(now[which],prev[which]).multiplyScalar(1/Math.max(.012,delta));
    const speed=motion.length();
    motion.clampLength(0,10);
    const sideways=side*(3.50+random()*1.95);
    const vertical=-1.06-3.42*random()+Math.sin(id*1.9)*2.10;
    // Outward spray plus a fraction of the head's tangential velocity.
    const vel=V().set(sideways,vertical,1.1+random()*2.1)
      .addScaledVector(axis,4.9).addScaledVector(motion,.37);
    if(Math.hypot(vel.x,vel.y)<3.6)vel.x+=3.9*Math.sign(vel.x||side);
    if(big)vel.set(side*(big===1?7.34:6.45),big===1?(-1.3+side*2.6):(-2.4-side*2.8),4.15).addScaledVector(axis,2.);
    const width=(.11+.046*random())*Math.sqrt(amount)*(big?1.28:1);
    const jet={base,vel,which,time,width,tip:base.clone(),duration:big?.253:(.156+.03*random())/(1+speed*.085),
      life:.51+.17*random(),phase:random()*6.28,curve:random()-.5,drops:[]};
    for(let d=0;d<6;d++){
      const alt=d%2?1:-1,spread=alt*(.16+.63*random());
      const spd=vel.clone().multiplyScalar(.58+.67*random());
      spd.x-=spread*vel.y;spd.y+=spread*vel.x;spd.z+=random()*3-1.5;
      jet.drops.push({vel:spd,delay:random()*.09,width:width*(.145+random()*.30),
                      life:.38+.30*random(),stretch:.45+1.29*random()});
    }
    jets.push(jet)
  }
  function point(out,p,vel,t){
    out.copy(p).addScaledVector(vel,t);
    out.y-=5.9*t*t;
  }
  function update(t,dt,camera,nostrils,amount){
    if(last>t)reset();
    row=0;
    for(let i=0;i<2;i++){
      now[i].copy(nostrils[i]).applyMatrix4(camera.matrixWorldInverse);
      if(last<0||t-last>.20)prev[i].copy(now[i]);
    }
    const delta=last<0?0:t-last;
    axis.set(0,0,1).transformDirection(camera.matrixWorldInverse);
    if(amount>.02&&axis.z>-.47&&t<4.68){
      // Alternate nostrils in slightly staggered pairs. Interpolate releases
      // between rendered frames so a slower phone keeps the same trajectory.
      if(last<0||t-last>.26)next=t-.10;
      else if(next<Math.max(0,last-.005))next=t;
      const front=axis.z>.75;
      if(front&&!facing&&next-t>.058)next=t;
      facing=front;
      while(t>=next){
        launch(id%2,next,delta>0?clamp(1-(t-next)/delta):1,amount,delta);
        const fast=clamp(motion.length()/8);
        id++;next+=((id%2?.073:.165)+random()*.053)*(1-.39*fast);
      }
    }else{next=t;facing=false}
    // The last two pulses fan out to both sides as the face slows down.
    for(let k=0;k<2;k++){
      const burst=3.98+k*.35;
      if(last>=0&&last<burst&&t>=burst&&t<burst+.3&&axis.z>.45){
       for(let j=0;j<2;j++)launch(j,burst,delta>0?clamp(1-(t-burst)/delta):1,1,delta,k+1)
      }
    }
    for(let k=jets.length-1;k>=0;k--){
      const j=jets[k],a=t-j.time;
      if(a>.80){jets.splice(k,1);continue}
      // The tail follows the actual nostril, then pinches off and falls.
      if(a-delta<j.duration){
        j.tip.lerpVectors(prev[j.which],now[j.which],delta>0?clamp(1-(a-j.duration)/delta):1);
        if(j.tip.distanceToSquared(j.base)>.78)j.duration=Math.max(.014,a);
      }
      const fade=(1-s((t-4.74)/.64));
      if(a<j.life){
        const tail=Math.max(0,a-j.duration);
        point(A,j.tip,j.vel,tail);point(B,j.base,j.vel,a);
        const w=j.width*s(a/.04)*(1-s((a/j.life-.48)/.52))*fade;
        A.lerp(B,.84*s((a/j.life-.38)/.62));
        const arc=Math.min(1,A.distanceTo(B)*1.1);
        bend.set(j.curve*.19,.046+.026*Math.sin(j.phase+a*18),.045).multiplyScalar(arc);
        volume(A,B,bend,w,true,j.phase-a*24);
      }
      for(const b of j.drops){
        const q=a-b.delay;
        if(q<=0||q>=b.life)continue;
        const w=b.width*s(q/.036)*(1-s((q/b.life-.50)*2))*fade;
        point(A,j.base,b.vel,q);
        flow.copy(b.vel);flow.y-=11.8*q;flow.normalize().multiplyScalar(w*(1+b.stretch*(1-q/b.life)));
        B.copy(A).add(flow);A.sub(flow);
        volume(A,B,bend.set(0,0,0),w,false,0);
      }
    }
    root.visible=row>0;
    if(row){
      g.setDrawRange(0,(row-1)*sides*6);
      for(const attribute of [pos,norms]){
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0,row*sides*3);
        attribute.needsUpdate=true
      }
    }
    for(let i=0;i<2;i++)prev[i].copy(now[i]);
    last=t;
  }
  reset();return {root,reset,update}
}

// Orbiting beveled stars, rendered in camera space against the portrait depth buffer.
function makeHalo(){
 const T=THREE,root=new T.Group(),orbit=new T.Group(),satellites=[];
 root.matrixAutoUpdate=false;
 root.add(orbit);
 const gold=new T.MeshStandardMaterial({color:0xffbc21,emissive:0x6c2c00,roughness:.28,metalness:.24}),
   pale=new T.MeshStandardMaterial({color:0xffec80,emissive:0xf08517,emissiveIntensity:.35,roughness:.34}),
   aqua=new T.MeshStandardMaterial({color:0x37c2bd,emissive:0x0b6867,roughness:.3});
 const key=new T.DirectionalLight(0xfffbdf,2.6);key.position.set(-3,5,3);
 const fill=new T.HemisphereLight(0xfffdff,0xffcd72,1.56);
 root.add(key,key.target,fill);
 function star(tips){
  const a=new T.Shape();
  for(let i=0;i<2*tips;i++){
   const t=i*Math.PI/tips,r=i%2?(tips===5?.43:.29):1;
   a[i?'lineTo':'moveTo'](Math.sin(t)*r,Math.cos(t)*r)
  }
  a.closePath();
  const g=new T.ExtrudeGeometry(a,{steps:1,depth:.16,bevelEnabled:true,bevelThickness:.10,bevelSize:.065,bevelSegments:3});g.center();return g
 }
 const big=star(5),little=star(4);
 for(let i=0;i<6;i++){
   const odd=i%2,body=new T.Mesh(odd?little:big,odd?(i===3?pale:aqua):gold);
   const tail=new T.BufferGeometry(),v=new Float32Array(20*6),idx=[];
   for(let j=1;j<20;j++){
     const a=j*2;idx.push(a-2,a-1,a,a-1,a+1,a)
   }
   tail.setAttribute('position',new T.BufferAttribute(v,3));
   tail.setIndex(idx);
   const line=new T.Mesh(tail,new T.MeshBasicMaterial({transparent:true,opacity:odd?.46:.79,depthWrite:false,side:T.DoubleSide,color:odd?0x3aa49f:0xe9a52e}));
   line.frustumCulled=false;
   satellites.push({body,line,tail,v,odd});
   orbit.add(body,line);
 }
 function update(t,strength,cam,direction,subtle){
   root.visible=strength>.003;if(!root.visible)return;
   root.matrix.copy(cam.matrixWorld);root.matrixWorldNeedsUpdate=true;
   orbit.position.set(.10*Math.sin(6*t),3.15+.083*Math.sin(6.9*t),-14);
   orbit.rotation.z=.087*Math.sin(5.3*t);
   orbit.scale.setScalar(.76+.24*strength);
   satellites.forEach(({body,line,tail,v,odd},i)=>{
     const a=(subtle?.7*t:3.82*t+.4*Math.sin(t*2))*direction+i*Math.PI/3;
     const z=Math.cos(a),size=(odd?.108:.219)*strength*(1+.22*z);
     body.position.set(Math.sin(a)*1.9,-z*.44,z*1.91);
     body.scale.setScalar(size);body.rotation.set(.28*Math.sin(4*t+i),.55*Math.sin(t*5+i),a*1.5);
     for(let j=0;j<20;j++){
       const b=a-direction*((odd?.084:.142)+j*.031),w=(odd?.011:.021)*(1-j/19)*strength;
       const x=1.9*Math.sin(b),y=-Math.cos(b)*.44,depth=1.91*Math.cos(b);
       v.set([x,y+w,depth,x,y-w,depth],j*6);
     }
     tail.attributes.position.needsUpdate=true;
   })
 }
 root.visible=false;
 return {root,update}
}

(function(){
 const T=THREE,$=s=>document.querySelector(s),stage=$('#stage'),canvas=$('#model'),svg=$('#pointers'),buttons=[...document.querySelectorAll('nav button')];
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 let renderer;
 try{
   renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'low-power'});
 }catch(e){
  $('#loading')?.remove();$('#failure').style.display='block';canvas.hidden=true;canvas.style.display='none';return;
 }
 renderer.setClearColor(0xf6f9f9,1);renderer.autoClear=false;
 const camera=new T.PerspectiveCamera(29,1,.1,60), backdrop=new T.Scene(),organs=new T.Scene();
 const head=makeHead(), sinuses=makeSinuses(),air=makeAirway(),ears=makeEars();
 const drawContext=makeContext(renderer,head);
 backdrop.add(head.mesh);organs.add(air.root,sinuses.root,ears.root);
 const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion(),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
 const sun=new T.DirectionalLight(0xfff7f0,2.12),fill=new T.DirectionalLight(0xedfaff,.79),rim=new T.DirectionalLight(0xffeddc,1.48);
 organs.add(new T.HemisphereLight(0xfffbf7,0xfbe0dd,1.43),sun,fill,rim);
 const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)),lerp=(a,b,v)=>a+(b-a)*v;
 function smooth(t){t=clamp(t);return t*t*(3-2*t)}
 const ramp=(t,a,b)=>smooth((t-a)/(b-a));
 const tau=2*Math.PI;
 function pose(p,yaw,pitch,w,h,skin=1,sin=1,air=1,cheek=1,portrait=0){
   return {target:V(...p),yaw,pitch,w,h,skin,sin,air,cheek,portrait,zoom:1,ox:0,oy:0}
 }
 const overview=pose([.045,1.50,.13],-.056,-.014,4.63,7.04,1,1,1,1,1);
 const shots=[
   overview,
   pose([0,1.73,1.64],.095,.028,2.8,3.41,.48,1,.82,1),
   pose([-.73,1.06,.206],-.825,.035,2.12,1.86,.28,0,.64,.15),
   pose([-1.005,1.222,.023],-.831,.032,1.21,1.23,.19,0,.22,.20)
 ];
 const duration=[0,7.1,5.35,5.5], entrance=1.1;
 const copy=p=>({...p,target:p.target.clone()});
 const blend=(a,b,u)=>{
  const d=copy(a);
  for(const k of ['w','h','skin','sin','air','cheek','portrait','pitch','zoom','ox','oy'])d[k]=lerp(a[k],b[k],u);
  const turn=b.yaw-a.yaw;
  d.yaw=a.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*u;
  d.target.lerp(b.target,u);
  return d;
 };
 const messages=[
   ['Jordan’s Head','Tap his face to get a reaction. Pinch to zoom, swipe to turn, or swipe twice quickly to spin.'],
   ['Where pressure can build','Swelling can trap mucus in all four sinus groups. Here, the buildup is greatest above the eyes, especially on the right.'],
   ['Why the ear can feel blocked','The Eustachian tube opens behind the nose. When its lining swells, fluid can get trapped behind the eardrum.'],
   ['How a tear can happen','Pressure can push the eardrum outward. If a tear opens, fluid can drain into the ear canal and the pressure may ease.']
 ];
 const profile=[
  ['Frontal sinus',[-.38,2.35,1.99],'tr'],['Ethmoid sinuses',[-.277,1.83,1.43],'tl'],
  ['Sphenoid sinus',[-.212,1.499,.78],'bl'],['Maxillary sinus',[-.65,1.08,1.56],'br']
 ];
 const annotations=[
  profile,
  [['Right frontal sinus',[-.393,2.283,1.998],'tl'],['Left frontal sinus',[.393,2.259,1.998],'tr'],
   ['Ethmoid sinuses',[-.28,1.792,1.822],'bl'],['Maxillary sinus',[.632,1.069,1.575],'br']],
  [['Middle ear',[-.917,1.36,.018],'tl'],['Swollen lining',[-.582,1.09,.314],'tr'],
   ['Eustachian tube',[-.688,1.066,.19],'bl'],['Behind the nose',[-.25,.86,.57],'br']],
  [['Eardrum',[-1.129,1.293,-.090],'tl'],['Middle ear',[-.917,1.355,.013],'tr'],
   ['Possible tear',[-1.122,1.203,-.082],'bl'],['Trapped fluid',[-.95,1.183,-.018],'br']]
 ];
 const ns='http://www.w3.org/2000/svg';
 const node=(tag,attrs,p)=>{const a=document.createElementNS(ns,tag);for(let k in attrs)a.setAttribute(k,attrs[k]);p.appendChild(a);return a};
 const tags=$('#callouts'),plus=$('#plus'),minus=$('#minus'),toggle=$('#play'),bars=[...document.querySelectorAll('#track span')];
 const proj=new T.Vector3(),q=Q(),tilt=Q(),d=V(0,0,1);
 let current=copy(overview),origin=copy(overview),stageId=1,age=reduce.matches?0:-1.62,frame=0,last=null,mode='loop',W=0,H=0,ratio=1;
 let drag=null,velocity=0,axis='',manual=false,returning=null,labels=[],labelKey=-1,first=true;
 const running=()=>mode!=='paused';
 const introTime=()=>reduce.matches?0:entrance+(first?.83:0);
 function clockTime(){return stageId?(reduce.matches?3.1:Math.max(0,age-introTime()+.1)):0}
 function setMode(next){
  mode=next;
  const label=running()?'Pause tour':'Play tour';
  toggle.setAttribute('aria-label',label);toggle.title=label;toggle.dataset.running=String(running());
  $('#words').setAttribute('aria-live',running()?'off':'polite')
 }
 function setText(){
  const show=first&&age<.83&&!reduce.matches?0:stageId;
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.view===show)));
  stage.classList.toggle('focus',!!show);
  $('#words h1').textContent=messages[show][0];
  $('#words p').textContent=messages[show][1];
  bars.forEach((b,i)=>b.parentNode.classList.toggle('active',show===i+1));
  labelKey=-1;
 }
 function makeLabels(key){
   labelKey=key;svg.replaceChildren();tags.replaceChildren();
   labels=annotations[key].map(([txt,point,lane],idx)=>{
     const wrapper=node('g',{},svg);
     const lineAttrs={fill:'none','stroke-linecap':'round','stroke-linejoin':'round','pathLength':1};
     const back=node('path',{...lineAttrs,stroke:'#f6f9f9','stroke-width':3.5,opacity:.94},wrapper);
     const lead=node('path',{...lineAttrs,stroke:'#254f58','stroke-width':1.4},wrapper);
     const tip=node('path',{fill:'#164751',stroke:'#f6f9f9','stroke-width':.85,'stroke-linejoin':'round'},wrapper);
     const text=document.createElement('span');text.textContent=txt;tags.append(text);
     return {wrapper,back,lead,tip,text,txt,anchor:V(...point),lane,idx};
   });
 }
 function projectLabels(fade,t){
   const profileView=stageId<=1&&Math.abs(d.x)>.64;
   const key=profileView?0:(stageId<=1?1:stageId);
   if(key!==labelKey)makeLabels(key);
   let readable;
   if(stageId<=1){
    readable=profileView?ramp(d.z,-.12,.23)*ramp(Math.abs(d.x),.64,.76):1-ramp(Math.abs(d.x),.43,.64);
    if(d.z<-.1)readable=0;
    readable*=1-ramp(Math.abs(d.y),.37,.74);
   }else readable=ramp(d.dot(V(-.74,.036,.671)),.74,.88);
   svg.style.opacity=tags.style.opacity=String(fade*readable);
   if(fade*readable<.001)return;
   const wide=W/H>1.32,small=W<500||H<350,full=Math.min(W,H*(key===0?1.34:key===1?1.33:1.68));
   const size=H<350?12:clamp(.0336*W,12,15);
   const sets={t:[],b:[]};
   labels.forEach(a=>{
      proj.copy(a.anchor);
      if(profileView&&d.x>0)proj.x*=-1;
      proj.project(camera);a.x=W*(1+proj.x)/2;a.y=H*(1-proj.y)/2;
      sets[a.lane[0]].push(a);
   });
   for(const lane of ['t','b']){
     const row=sets[lane],top=lane==='t';
     row.sort((a,b)=>a.x-b.x);
     row.forEach((a,j)=>{
       let index=a.idx;
       const txt=key===2&&index===1&&t<.63?'Tube lining':a.txt;
       if(a.text.textContent!==txt)a.text.textContent=txt;
       let delay=(key===3?[.01,.08,1.34,.30]:key===2?[.15,.26,0,.34]:[0,.1,.2,.31])[index];
       const v=manual?(key===3&&index===2?ramp(t,1.36,1.53):1):
          stageId&&!reduce.matches?ramp(t,delay,delay+.355):1;
       a.wrapper.style.opacity=a.text.style.opacity=String(Math.min(1,v*3.5));
       if(!v)return;
       let tx=W/2+(j?1:-1)*full*(wide?.35:key===1?.266:.286);
       const pad=txt.length*size*.26+10;
       tx=clamp(tx,pad,W-pad);
       let ty=H/2+(top?-1:1)*H*(key===0?.334:key===1?.345:.301);
       if(key===0&&!top&&!j)ty=H*(wide?.783:.755);
       if(key===0&&top&&!j)ty=H*.197;
       if(key===1&&!top&&!j){ty=H*(wide?.89:.836);tx=W*.255}
       if(key===2&&wide&&top&&j)tx=W/2+full*.202;
       if(key===3&&wide&&!top&&j)tx=W/2+full*.11;
       if(key===1&&wide)tx=W/2+(j?1:-1)*full*(top?.31:.294);
       const ax=a.x,ay=a.y;
       if(ax<2||ax>W-2||ay<H*.04||ay>H*.96){a.wrapper.style.opacity=a.text.style.opacity='0';return}
       if(!a.width||a.last!==txt){
         a.width=a.text.offsetWidth;a.height=a.text.offsetHeight;a.last=txt
       }
       const hw=a.width*.5,hh=a.height*.5;
       tx=clamp(tx,hw+6,W-hw-6);
       if(Math.abs(ty-ay)<hh+23&&Math.abs(ax-tx)<hw+26){
         ty=top?ay-hh-30:ay+hh+30;
       }
       ty=clamp(ty,hh+7,H-hh-7);
       if(Math.abs(ty-ay)<hh+8&&Math.abs(ax-tx)<hw+10){
         a.wrapper.style.opacity=a.text.style.opacity='0';return
       }
       const left=Math.round(tx-hw),topPx=Math.round(ty-hh);
       if(left!==a.left||topPx!==a.topPx){
          a.text.style.left=left+'px';a.text.style.top=topPx+'px';a.left=left;a.topPx=topPx
       }
       const sy=ty+(ay>ty?1:-1)*(hh+2.5);
       const my=sy+(ay-sy)*(small?.19:.14),mx=tx;
       const len=Math.max(.001,Math.hypot(ax-mx,ay-my)),u=(ax-mx)/len,l=(ay-my)/len;
       const ll=small?8:10,wing=small?3.7:4.5;
       const path='M'+tx+' '+sy+'L'+mx+' '+my+'L'+(ax-u*(ll-.5))+' '+(ay-l*(ll-.5));
       for(const line of [a.back,a.lead]){
         line.setAttribute('d',path);
         line.setAttribute('stroke-dasharray',v===1?'none':v+' 1');
       }
       a.tip.setAttribute('opacity',ramp(v,.73,1));
       a.tip.setAttribute('d','M'+ax+','+ay+'l'+(-u*ll-l*wing)+','+(-l*ll+u*wing)+'l'+2*l*wing+','+(-2*u*wing)+'Z');
     });
   }
 }
 // All camera poses use yaw about world Y followed by pitch about local X.
 // Rebuilding the orientation prevents roll, including after any number of swipes.
 function guided(){
   if(!stageId)return copy(overview);
   const shot=copy(shots[stageId]),t=clockTime();
   if(reduce.matches)return shot;
   const pan=smooth(t/(duration[stageId]-introTime()+.1));
   if(stageId===1){
     // Show the filling from the front, then rotate to expose the sinus behind the eyes.
     const close=ramp(t,0,2.95);
     shot.yaw-=.247*close;
     shot.pitch+=.036*Math.sin(close*Math.PI);
     shot.target.x=lerp(.032,-.018,close);
     shot.target.y+=.10*close;
     shot.w-=.37*close;shot.h-=.38*close;
     const side=pose([-.35,1.657,1.365],-1.175,.046,3.04,3.56,.40,1,.91,1);
     const sweep=ramp(t,3.07,4.71);
     Object.assign(shot,blend(shot,side,sweep));
     shot.yaw-=.083*ramp(t,4.71,6.15);
   }else{
     const push=stageId===2?ramp(t,.03,1.6):ramp(t,.04,1.36);
     const release=ramp(t,1.59,3.88);
     const amount=push*(stageId===2?.133:.25)-release*(stageId===2?.059:.12);
     shot.yaw-=pan*.091;
     shot.target.y+=.013*Math.sin(pan*Math.PI);
     shot.target.z-=push*(stageId===2?.024:.041);
     shot.w*=1-amount;shot.h*=1-amount;
   }
   const u=clamp((age-(first?.83:0))/entrance);
   if(u>=1)return shot;
   const full=copy(overview);
   full.w*=.957;full.h*=.957;
   // Pull away from the old target before entering the next cutaway.
   if(u<.355)return blend(origin,full,smooth(u/.355));
   return blend(full,shot,ramp(u,.355,1));
 }
 function begin(v,how){
   if(gag)return;
   streak=null;
   settle();
   origin=copy(current);age=0;first=false;stageId=v;
   fingers.clear();pinch=null;zoomTween=null;lastTap=null;
   drag=null;velocity=0;manual=false;returning=null;last=null;
   setMode(how);setText();request()
 }
 function home(){
   begin(0,'paused');
   returning={from:copy(current),time:0,length:.54,home:true};
 }
 function togglePlay(){
   cancelTap();
   if(gag)return;
   streak=null;
   if(running()){
     setMode('paused');last=null;request();return;
   }
   if(stageId===0||age>=duration[stageId]-.01){begin(stageId%3+1,'loop');return}
   if(manual){
     zoomTween=null;manual=false;returning={from:copy(current),time:0,length:.52,home:false};
   }
   drag=null;velocity=0;last=null;setMode('loop');request()
 }
 buttons.forEach(b=>b.addEventListener('click',()=>begin(+b.dataset.view,mode==='loop'?'loop':'once')));
 toggle.addEventListener('click',togglePlay);
 $('#center').addEventListener('click',home);
 document.addEventListener('keydown',e=>{
   if(gag||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.key==='+'||e.key==='='||e.key==='-'){e.preventDefault();stepZoom(e.key==='-'?-1:1);return}
   if(e.repeat||e.target.closest('button'))return;
   if(e.code==='Space'){e.preventDefault();togglePlay()}
   if(e.key==='Home'){e.preventDefault();home()}
 });
 let ready=false,idleTimer=0;
 function request(){
   if(idleTimer){clearTimeout(idleTimer);idleTimer=0}
   if(ready&&!frame&&!document.hidden)frame=requestAnimationFrame(paint)
 }
 // A spin is an interruption. Keep the user's current shot, playback clock,
 // magnification and position intact so the last frame can hand it back exactly.
 const main=$('main'),spinButton=$('#spin'),controls=[...document.querySelectorAll('button')];
 const spray=makeSpray(),halo=makeHalo(),fx=new T.Scene();
 fx.add(spray.root,halo.root);
 let gag=null,streak=null;
 const SPIN_SECONDS=6.85;
 function bookmark(){
   return {view:copy(current),manual,mode,age,returning:returning?{...returning}:null};
 }
 function startSpin(direction='x',sign=-1,save=bookmark(),flick=false){
   if(gag)return;
   settle();
   const speed=reduce.matches;
   gag={time:0,axis:direction,sign,from:copy(current),save,flick,quiet:speed,len:speed?5.3:SPIN_SECONDS};
   spray.reset();halo.root.visible=false;
   manual=false;returning=null;zoomTween=null;
   fingers.clear();lastTap=null;pinch=null;drag=null;axis='';streak=null;velocity=0;
   last=null;setMode('paused');
   main.classList.add('spinning');
   for(const el of controls)el.disabled=true;
   $('#words').setAttribute('aria-hidden','true');
   request()
 }
 function endSpin(){
   const save=gag.save;
   gag=null;current=copy(save.view);manual=save.manual;
   age=save.age;returning=save.returning;
   spray.reset();halo.root.visible=false;
   main.classList.remove('spinning');
   for(const el of controls)el.disabled=false;
   $('#words').removeAttribute('aria-hidden');
   setMode(save.mode);last=null;labelKey=-1;
 }
 spinButton.addEventListener('click',()=>startSpin());
 function fling(e){
   const elapsed=Math.max(28,e.timeStamp-drag.began),travel=drag.travel;
   const len=Math.max(245,Math.min(W,H));
   if(e.type!=='pointerup'||!axis||travel<len*.20||travel/elapsed<.56||e.timeStamp-drag.t>150||elapsed>620)return false;
   const count=streak&&streak.axis===axis&&e.timeStamp-streak.when<1150?streak.count+1:1;
   const save=count===1?drag.save:streak.save;
   streak={when:e.timeStamp,count,save,axis};
   if(count<2)return false;
   startSpin(axis,drag.sign,save,true);return true
 }
 function spinFrame(g){
   const t=g.time*(SPIN_SECONDS/g.len),out=ramp(t,0,.77),back=ramp(t,5.84,SPIN_SECONDS);

   const hero=pose([.045,1.50,.13],0,0,6.82,8.45,1,1,1,1,1);
   const state=back>0?blend(hero,g.save.view,back):blend(g.from,hero,out);
   const cycle=t<.38?t*t/.76:t<1.02?t-.19:.83+Math.min(3.58,t-1.02)-Math.pow(Math.min(3.58,t-1.02),2)/7.16;
   let a=cycle/2.62;
   if(g.flick)a=.76*a+.24*(1-Math.pow(1-clamp(t/4.6),2));
   // Integrate a rising speed into a long coast, then let the last
   // quarter turn overshoot and settle with a damped roll and nod.
   const wobble=ramp(t,.51,2.93)*(1-ramp(t,4.44,5.98));
   const intensity=g.quiet?.32:1;
   if(!back){
     const k=g.axis==='x'?'yaw':'pitch';
     let delta=Math.atan2(-Math.sin(g.from[k]),Math.cos(g.from[k]));
     if(g.quiet)a=smooth(t/4.6);
     state[k]=g.from[k]+a*(g.sign*tau*(g.quiet?1:4)+delta);
   }
   state.yaw+=intensity*wobble*(.40*Math.sin(t*7.23)+.077*Math.sin(t*10.53));
   state.pitch+=intensity*wobble*(.186*Math.cos(t*7.4)+.091*Math.sin(t*5.2));
   state.target.x+=intensity*wobble*.235*Math.sin(6.7*t);
   state.target.y+=intensity*wobble*.09*Math.sin(8.7*t);
   g.roll=intensity*wobble*(.293*Math.sin(7.83*t+.24)+.12*Math.sin(4.52*t));
   g.blink=ramp(t,.41,.65)*(1-ramp(t,5.29,5.55))+.85*ramp(t,5.59,5.70)*(1-ramp(t,5.71,5.84));
   g.halo=ramp(t,.63,1.04)*(1-ramp(t,4.92,5.56));
   g.emit=ramp(t,.89,1.15)*(1-ramp(t,4.23,4.61));
   g.phase=t;
   return state;
 }

 // The portrait uses the same camera and skin as the tour. The idle offsets
 // never feed back into the saved pose, zoom anchor or inertia calculation.
 const picker=new T.Raycaster();
 const face={time:0,nextBlink:.76,double:false,glanceAt:1.24,x:0,y:0,gx:0,gy:0,
   index:0,upper:0,lower:0,flush:0,gazeX:0,gazeY:0,blink:0,roll:0,nod:0,lift:0,yaw:0,
   active:null,pending:null,heat:0,count:0,lastReaction:0,fast:false,idle:false};
 let pendingTap=0;
 function cancelTap(){clearTimeout(pendingTap);pendingTap=0}
 function settle(){
   cancelTap();
   face.active=face.pending=null;
   face.upper=face.lower=face.flush=face.heat=face.count=face.blink=0;
   face.nextBlink=face.time+1.05;
   face.gx=face.gy=face.x=face.y=0;
 }
 function hitHead(e){
   const box=stage.getBoundingClientRect();
   if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)return false;
   const p=local(e.clientX,e.clientY);
   picker.setFromCamera({x:p.x*2-1,y:1-p.y*2},camera);
   return picker.intersectObject(head.mesh,false).length>0
 }
 function react(tapped,side){
   if(gag||pinch||current.zoom>1.52)return;
   const f=face;
   const now=performance.now();
   if(now-f.lastReaction>6500)f.heat=0;
   f.lastReaction=now;
   if(f.heat<.04)f.count=0;
   // Touch starts with surprise, turning starts with concern.
   const steps=tapped?[3,0,2,6,5,1,4]:[0,6,2,3,5,1,4];
   let index=steps[f.count++%steps.length];
   if(index===f.active?.index)index=steps[f.count++%steps.length];
   f.heat=Math.min(1,f.heat+(tapped ? .45:.34));
   const strength=[.90,.94,.92,.84,1,.97,.96][index];
   const next={index,side:Math.sign(side)||1,time:0,
     scale:clamp(strength+.05*f.heat)*(reduce.matches ? .68:1),
     hold:reduce.matches ? .62:index===4 ? .69:.76+.48*f.heat};
   // Let a previous response ease back before changing gestures.
   if(f.active&&Math.max(f.upper,f.lower)>.045){
     f.pending=next;
     if(f.active.release===undefined)f.active.release=f.active.time;
   }else{f.active=next;f.pending=null}
   f.nextBlink=f.time+2.34;
   request()
 }
 function tapPortrait(e){
   if(!ready||zoomTween||current.zoom>1.52||(!running()&&current.portrait<.72)||!hitHead(e))return;
   const side=local(e.clientX,e.clientY).x-.5;
   if(!stageId||(!running()&&current.portrait>.96)){react(true,side);return}
   // Wait out the double-tap window before leaving an automatic shot.
   // An inspected close-up always stays where the viewer put it.
   pendingTap=setTimeout(()=>{
     pendingTap=0;
     if(gag||pinch||fingers.size||document.hidden)return;
     home();react(true,side)
   },345)
 }
 function animatePortrait(dt){
   const f=face,still=reduce.matches;
   const visible=gag?0:ramp(current.portrait,.52,.98)*(1-ramp(current.zoom,1.1,1.58));
   f.idle=!still&&visible>0&&!pinch;
   f.fast=false;
   f.blink=f.roll=f.nod=f.yaw=f.lift=f.upper=f.lower=f.gazeX=f.gazeY=0;
   if(!visible&&!f.active){f.flush=0;return f}
   const step=Math.min(.105,dt);
   const t=f.time+=step;
   f.heat=Math.max(0,f.heat-step*.145);
   const a=f.active;
   let nod=0,tilt=0;
   if(a){
     // Let the eyes lead the mouth. If arriving from a cutaway, wait for
     // the portrait to come back into view before starting the response.
     if(visible>.45||!returning)a.time+=step;
     const s=a.time,relax=a.release===undefined?1-ramp(s,a.hold,a.hold+.62):1-ramp(s,a.release,a.release+.135);
     const peak=a.scale*visible*relax;
     f.index=a.index;
     f.upper=peak*ramp(s,0,.155);
     f.lower=peak*ramp(s,.046,.244);
     if(a.index===4||a.index===6)f.blink=visible*relax*ramp(s,0,.108)*(1-ramp(s,.135,.30));
     f.gazeX=a.side*f.upper*.79;
     f.gazeY=(a.index===3?.36:-.18)*f.upper;
     f.fast=true;
     const surprise=a.index===3||a.index===5;
     nod=(surprise?-.055:a.index===6 ? .035:.023)*f.upper*(.44+Math.exp(-s*3.3));
     tilt=a.side*(a.index===0 ? .062:.033)*f.upper;
     if(relax<=0){
       f.active=f.pending;f.pending=null;
       f.nextBlink=t+.6+Math.random()*1.85
     }
   }else if(f.idle){
     const u=t-f.nextBlink;
     if(u>-.075&&u<.272){
       f.fast=true;
       f.blink=visible*ramp(u,0,.079)*(1-ramp(u,.117,.27))
     }else if(u>=.272){
       f.double=!f.double&&Math.random()<.13;
       f.nextBlink=t+(f.double ? .124:2.48+Math.random()*2.93)
     }
     if(t>=f.glanceAt){
       const look=f.gx===0;
       f.gx=look?(Math.random()>.5 ? .78:-.78):0;
       f.gy=look?Math.random()*.57-.34:0;
       f.glanceAt=t+(look ? .45+Math.random()*.82:1.52+Math.random()*2.8)
     }
     const k=1-Math.exp(-step*21);
     f.x+=k*(f.gx-f.x);f.y+=k*(f.gy-f.y);
     f.gazeX=f.x*visible;f.gazeY=f.y*visible
   }
   const blush=a&&a.index!==4&&!still?f.heat*visible:0;
   f.flush+=((blush>f.flush?5:2.1)*step)*(blush-f.flush);
   if(f.flush<.003||still)f.flush=0;
   if(f.idle&&!zoomTween){
     const ease=(drag&&axis) ? .23 : 1;
     const motion=visible*ease;
     f.nod=motion*(.009*Math.sin(t*1.55)+.006*Math.sin(t*.83)+nod);
     f.yaw=motion*(.018*Math.sin(t*.86)+.008*Math.sin(t*1.59));
     f.roll=motion*(.011*Math.sin(t*.92+.31)+tilt);
     f.lift=motion*.014*Math.sin(t*1.55)
   }
   return f
 }

 function turn(axis,amount){
  if(axis==='x'){current.yaw=(current.yaw-amount)%tau}
  else{
    current.pitch=clamp(current.pitch+amount,-1.19,1.19);
    if(Math.abs(current.pitch)>=1.19)velocity=0;
  }
 }
 // Avoid queuing stale head poses on slower GPUs.
 const gl=renderer.getContext();
 let fence=null,submitted=0;
 function paint(ts){
  frame=0;
  if(fence){
    if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED && performance.now()-submitted<3500){
       request();return;
    }
    gl.deleteSync(fence);fence=null;
  }
  let dt=last===null?0:clamp((ts-last)/1000,0,.55);last=ts;
  if(W<4||H<4)return;
  if(gag){
    gag.time+=dt;
    if(gag.time>=gag.len){endSpin();dt=0}
  }
  if(!returning&&running()){
   const intro=first&&age<.83;
   age+=dt;
   if(intro&&age>=.83)setText();
   if(age>=duration[stageId]){
     if(mode==='loop')begin(stageId%3+1,'loop');
     else{age=duration[stageId];setMode('paused')}
   }
  }
  let fade=stageId&&!reduce.matches?ramp(age,introTime()-.15,introTime()+.05):1;
  if(gag){current=spinFrame(gag);fade=0}
  else if(returning){
    if(returning.home||running())returning.time+=dt;
    const u=reduce.matches?1:smooth(returning.time/returning.length);
    current=blend(returning.from,guided(),u);fade*=ramp(u,.68,1);
    if(u===1)returning=null;
  }else if(manual){
    if(!drag&&Math.abs(velocity)>.028){
      const damp=Math.exp(-dt*4.25);
      turn(axis,velocity*(1-damp)/4.25);velocity*=damp
    }else if(!drag)velocity=0
  }else current=guided();
  if(zoomTween){
    const z=zoomTween;
    z.time+=dt;
    const f=reduce.matches?1:smooth(z.time/.22);
    current.zoom=lerp(z.start.zoom,z.end.zoom,f);
    current.ox=lerp(z.start.ox,z.end.ox,f);current.oy=lerp(z.start.oy,z.end.oy,f);
    if(f>=1){current.zoom=z.end.zoom;current.ox=z.end.ox;current.oy=z.end.oy;zoomTween=null}
  }
  const act=animatePortrait(dt);
  q.setFromAxisAngle(Y,current.yaw+act.yaw).multiply(tilt.setFromAxisAngle(X,-current.pitch-act.nod));
  q.multiply(tilt.setFromAxisAngle(Z,gag?gag.roll:act.roll));
  d.set(0,0,1).applyQuaternion(q);
  plus.disabled=!!gag||current.zoom>=MAX_ZOOM-.0001;minus.disabled=!!gag||current.zoom<=MIN_ZOOM+.0001;
  const scl=Math.max(current.h,current.w/ratio)/current.zoom;
  // Keep a portrait lens at a fixed distance so zoom never changes nose proportions.
  camera.aspect=ratio;
  camera.fov=2*Math.atan(scl/28)*180/Math.PI;
  camera.quaternion.copy(q);
  camera.position.set(0,act.lift,14).applyQuaternion(q).add(current.target);
  camera.updateProjectionMatrix();
  // Off-axis projection preserves the point under a pinch, including at oblique angles.
  camera.projectionMatrix.elements[8]=2*current.ox*current.zoom;
  camera.projectionMatrix.elements[9]=2*current.oy*current.zoom;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld(true);
  sun.position.set(4.5,7,5.5).applyQuaternion(q);fill.position.set(-6,.8,4).applyQuaternion(q);rim.position.set(-2,4,-4).applyQuaternion(q);
  const t=clockTime(),enter=reduce.matches?1:ramp(age,.23,.955);
  let swelling=0,earFill=0,sinusFill=0,tear=0,red=0;
  if(stageId===1){red=ramp(t,.02,.76);sinusFill=.17+.83*ramp(t,.12,1.55)}
  if(stageId===0){red=1;sinusFill=1}
  if(stageId===2&&age<.78&&!reduce.matches){red=1;sinusFill=1-ramp(age,.34,.78)}
  if(stageId===2){swelling=ramp(t,.12,1.12);earFill=.58*ramp(t,.71,1.77);red=enter}
  if(stageId===3){
    swelling=enter;earFill=.58*enter+.42*ramp(t,.05,1.27)-.36*ramp(t,1.55,2.7);
    tear=ramp(t,1.36,1.53);red=enter
  }
  const nearSide=d.x>.001?1:-1,other=1-ramp(Math.abs(d.x),.266,.642),both=stageId<2;
  // The zoom control, wheel and pinch all drive the same cutaway.
  // Keep labels out of the resting portrait and make the spin fully opaque.
  const tour=1-ramp(current.portrait,.015,.87);
  const facing=ramp(d.z,-.28,.21)*(1-ramp(Math.abs(d.y),.62,.97));
  const quiet=gag ? (1-ramp(gag.phase,0,.57)+ramp(gag.phase,5.97,SPIN_SECONDS)) : 1-.88*Math.max(act.upper,act.lower);
  const closer=1-Math.pow(1-clamp((current.zoom-1)/1.58),1.45);
  const detail=closer*facing*quiet;
  const reveal=lerp(detail,1,tour);
  const ghost=(1-tour)*facing*quiet*closer;
  const skin=current.skin*(1-ghost*.50);
  head.apply(skin,1-skin+ghost*.05,gag?gag.blink:act.blink,gag?null:act);

  renderer.clear(true,true,true);renderer.render(backdrop,camera);
  if(reveal>.0001){
  const blendHome=current.portrait*quiet;
  sinuses.update(lerp(red,1,blendHome),lerp(sinusFill,stageId===1?.17:1,blendHome),t,current.sin*reveal,other*(both?1:.22),current.cheek,both?nearSide:-1);
  const deep=lerp(closer*closer,1,tour);
  air.update(.66*red,current.air*reveal*deep,other,t);
  const frontMask=both?1:ramp(current.w,2.2,2.56);
  const rightAlpha=1-frontMask*(1-ramp(-d.x,.239,.538));
  const leftAlpha=frontMask*ramp(d.x,.239,.538);
  ears.update(swelling,earFill,tear,both?0:1,Math.max(0,t-1.37)*1.6,leftAlpha*reveal*deep,rightAlpha*reveal*deep);
  }
  // Emphasize the internal landmarks when the viewer moves in or
  // rotates to the back. Keep the resting portrait and spin readable.
  const around=1-ramp(d.z,-.84,.41);
  const focus=1-ramp(current.h,1.24,3.4);
  const contextAlpha=quiet*lerp(.946*ramp(closer,0,.91),.82-.11*focus,tour);
  const wash=lerp(.31-.16*around,.49+.13*focus,tour);
  drawContext(camera,reveal>.0001?organs:null,contextAlpha,wash,W,H);
  if(reveal>.0001){
    renderer.clearDepth();renderer.render(organs,camera)
  }
  if(gag){
    const g=gag;
    spray.update(g.phase,dt*(SPIN_SECONDS/g.len),camera,head.nostrils,g.emit);
    halo.update(g.phase,g.halo,camera,g.sign,g.quiet);
    if(spray.root.visible||halo.root.visible)renderer.render(fx,camera)
  }
  if(gl.fenceSync&&!gl.isContextLost()){
    fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);submitted=performance.now();gl.flush()
  }
  projectLabels(tour*(manual?1:fade),t);
  for(let i=0;i<3;i++){
   const k=gag?clamp(3*gag.time/gag.len-i):i+1<stageId?1:i+1===stageId?clamp(age/duration[stageId]):0;
   bars[i].style.transform='scaleX('+k+')'
  }
  if(gag||running()||returning?.home||zoomTween||(!drag&&velocity)||act.fast)request();
  else if(act.idle&&!document.hidden)idleTimer=setTimeout(request,38);
 }
 function resize(){
   const nw=stage.clientWidth,nh=stage.clientHeight;
   if(!nw||!nh)return;
   W=nw;H=nh;ratio=W/H;labels.forEach(a=>a.width=0);
   const pixel=Math.min(devicePixelRatio||1,2,Math.sqrt(2340000/(W*H)));
   renderer.setPixelRatio(pixel);renderer.setSize(W,H,false);
   svg.setAttribute('viewBox','0 0 '+W+' '+H);request()
 }
 // Screen offsets are fractions of the unzoomed view. Anchoring to the
 // midpoint makes the spot between two fingertips stay beneath those fingers.
 const MIN_ZOOM=.55,MAX_ZOOM=4.5,fingers=new Map();
 let pinch=null,zoomTween=null,lastTap=null;
 function inspect(){
   cancelTap();
   if(running())setMode('paused');
   manual=true;returning=null;velocity=0;
 }
 function zoomAt(p,z,fromX=.5,fromY=.5,toX=fromX,toY=fromY){
   const next=clamp(z,MIN_ZOOM,MAX_ZOOM);
   const limit=.505*Math.max(0,1-1/next);
   p.ox=clamp(p.ox+(fromX-.5)/p.zoom-(toX-.5)/next,-limit,limit);
   p.oy=clamp(p.oy+(.5-fromY)/p.zoom-(.5-toY)/next,-limit,limit);
   p.zoom=next;
 }
 function animateZoom(value,x=.5,y=.5){
   if(gag)return;
   streak=null;
   settle();inspect();
   const end=copy(current);
   zoomAt(end,value,x,y);
   zoomTween={time:0,start:copy(current),end};
   last=null;request()
 }
 function stepZoom(n){
   const base=zoomTween?.end.zoom??current.zoom;
   animateZoom(base*Math.pow(1.34,n))
 }
 plus.addEventListener('click',()=>stepZoom(1));minus.addEventListener('click',()=>stepZoom(-1));
 const local=(x,y)=>{
   const box=stage.getBoundingClientRect();
   return {x:clamp((x-box.left)/W),y:clamp((y-box.top)/H)}
 };
 function pair(){
   const [a,b]=[...fingers.values()];
   const center=local((a.x+b.x)/2,(a.y+b.y)/2);
   return {...center,dist:Math.max(6,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 function down(e){
   if(gag||e.target.closest('button,nav,#transport')||(e.pointerType!=='touch'&&e.button!==0)||fingers.size>=2)return;
   cancelTap();
   stage.setPointerCapture(e.pointerId);
   fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   velocity=0;axis='';
   if(fingers.size===2){
     settle();streak=null;inspect();zoomTween=null;drag=null;lastTap=null;pinch=pair();
   }else{
     drag={began:e.timeStamp,travel:0,save:bookmark(),x:e.clientX,y:e.clientY,t:e.timeStamp,id:e.pointerId};
   }
   request()
 }
 function move(e){
   if(!fingers.has(e.pointerId))return;
   fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(pinch&&fingers.size===2){
     const next=pair();
     zoomAt(current,current.zoom*next.dist/pinch.dist,pinch.x,pinch.y,next.x,next.y);
     pinch=next;request();return
   }
   if(!drag||drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!axis){
    if(Math.max(Math.abs(dx),Math.abs(dy))<4)return;
    axis=Math.abs(dx)>=Math.abs(dy)?'x':'y';
    inspect();zoomTween=null;lastTap=null;
   }
   const scale=Math.PI/(Math.max(260,Math.min(W,H))*Math.sqrt(Math.max(1,current.zoom)));
   const angle=axis==='x'?dx*scale*1.08:dy*scale*.85;
   drag.travel+=Math.abs(axis==='x'?dx:dy);
   if(current.portrait>.82&&drag.travel>=(drag.reactAt||13)){
     react(false,angle);
     drag.reactAt=drag.travel+Math.max(96,Math.min(W,H)*.38)
   }
   if(angle!==0)drag.sign=axis==='x'?-Math.sign(angle):Math.sign(angle);
   const dt=clamp((e.timeStamp-drag.t)/1000,.009,.096);
   velocity=lerp(velocity,clamp(angle/dt,-8.2,8.2),.54);
   turn(axis,angle);
   drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;
   request()
 }
 function finish(e){
   if(!fingers.delete(e.pointerId))return;
   if(pinch){
    if(fingers.size<2)pinch=null;
    drag=null;velocity=0;request();return
   }
   if(!drag||drag.id!==e.pointerId)return;
   if(fling(e))return;
   if(!axis&&e.type==='pointerup'&&e.timeStamp-drag.t<280){
    if(lastTap&&e.timeStamp-lastTap.t<335&&Math.hypot(lastTap.x-e.clientX,lastTap.y-e.clientY)<28){
      const loc=local(e.clientX,e.clientY);
      animateZoom(current.zoom>1.05?1:2.1,loc.x,loc.y);lastTap=null
    }else{
      lastTap={x:e.clientX,y:e.clientY,t:e.timeStamp};
      tapPortrait(e)
    }
   }
   if(e.timeStamp-drag.t>75||reduce.matches||e.type==='pointercancel')velocity=0;
   drag=null;last=null;request()
 }
 stage.addEventListener('wheel',e=>{
   if(!e.deltaY)return;
   e.preventDefault();if(gag)return;settle();streak=null;inspect();zoomTween=null;
   const f=e.deltaMode===1?16:e.deltaMode===2?H:1;
   const loc=local(e.clientX,e.clientY);
   zoomAt(current,current.zoom*Math.exp(clamp(-e.deltaY*f*(e.ctrlKey?.008:.0022),-.5,.5)),loc.x,loc.y);
   request()
 },{passive:false});
 $('main').addEventListener('pointerdown',down);
 stage.addEventListener('pointermove',move);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,finish);
 for(const name of ['gesturestart','gesturechange','gestureend','contextmenu'])stage.addEventListener(name,e=>e.preventDefault(),{passive:false});

 window.addEventListener('resize',resize);
 if('ResizeObserver' in window)new ResizeObserver(resize).observe(stage);
 document.addEventListener('visibilitychange',()=>{last=null;if(!document.hidden)request()});
 canvas.addEventListener('webglcontextrestored',()=>{fence=null;last=null;request()});
 reduce.addEventListener?.('change',()=>{settle();setText();request()});
 document.fonts?.ready.then(()=>{labels.forEach(a=>a.width=0);request()});
 setText();setMode('loop');resize();
 head.ready.then(()=>{
    ready=true;resize();request();
    requestAnimationFrame(()=>$('#loading')?.remove());
 }).catch(error=>{
    console.error(error);$('#loading')?.remove();
    $('#failure').textContent='The portrait could not load. Reload the page in a browser with WebGL 2 and gzip support.';
    $('#failure').style.display='block'
 });
})();


;
(()=>{
  try{
    const ctx=document.createElement('canvas').getContext('2d');
    ctx.font='32px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",emoji';
    const w=ctx.measureText('😮‍💨').width;
    if(w<20||w>45||w>ctx.measureText('😮💨').width*.62)document.querySelector('#spin .emoji').classList.add('fallback')
  }catch{}
})();

/*

An educational composite, not based on a patient scan. Anatomy is simplified and some parts are enlarged.
The exterior uses the supplied Model Complete GLB with a 4K color texture and fitted eyelid animation.
Meshoptimizer decoder by Jasper St. Pierre
MIT License

Copyright (c) 2016-2025 Arseny Kapoulkine

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

References for anatomy and the illustrative sequence
https://www.hopkinsmedicine.org/health/conditions-and-diseases/anatomy-of-the-brain
https://www.ncbi.nlm.nih.gov/books/NBK542313/
https://www.nidcd.nih.gov/health/how-do-we-hear
https://my.clevelandclinic.org/health/body/paranasal-sinuses
https://my.clevelandclinic.org/health/symptoms/24690-sinus-pressure
https://www.kenhub.com/en/library/anatomy/eustachian-tube
https://www.hopkinsmedicine.org/health/conditions-and-diseases/otitis-media-middle-ear-infection-in-adults
https://www.mayoclinic.org/diseases-conditions/ruptured-eardrum/symptoms-causes/syc-20351879
The MIT License

Copyright © 2010-2024 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

Inter by Rasmus Andersson and the Inter Project Authors.
Google Inc.

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


==========================================================-
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
==========================================================-

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting == in part or in whole == any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.


*/

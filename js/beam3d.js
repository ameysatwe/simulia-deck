/* 3D beam visualization — WebGL, stress-coloured, orbit control */
(function(){
  'use strict';

  const canvas=document.getElementById('beam');
  if(!canvas||canvas.tagName!=='CANVAS')return;

  const gl=canvas.getContext('webgl',{antialias:true,alpha:true});
  if(!gl)return;

  /* ── matrix helpers ─────────────────────────────────────────────── */
  const m4=()=>new Float32Array(16);
  function id(m){m.fill(0);m[0]=m[5]=m[10]=m[15]=1;return m;}
  function mul(a,b){
    const r=m4();
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      let s=0;for(let k=0;k<4;k++)s+=a[k*4+i]*b[j*4+k];
      r[j*4+i]=s;
    }return r;
  }
  function persp(fov,asp,n,f){
    const t=1/Math.tan(fov/2),r=m4();
    r[0]=t/asp;r[5]=t;r[10]=(f+n)/(n-f);r[11]=-1;r[14]=2*f*n/(n-f);return r;
  }
  function lookAt(e,c,u){
    const f=nv(dv(c,e)),s=nv(cv(f,u)),up=cv(s,f),r=id(m4());
    r[0]=s[0];r[4]=s[1];r[8]=s[2];
    r[1]=up[0];r[5]=up[1];r[9]=up[2];
    r[2]=-f[0];r[6]=-f[1];r[10]=-f[2];
    r[12]=-dv(s,e)[0]-dv(s,e)[1]-dv(s,e)[2]; // dot inline below
    r[12]=-(s[0]*e[0]+s[1]*e[1]+s[2]*e[2]);
    r[13]=-(up[0]*e[0]+up[1]*e[1]+up[2]*e[2]);
    r[14]= (f[0]*e[0]+f[1]*e[1]+f[2]*e[2]);
    return r;
  }
  function dv(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
  function cv(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function nv(a){const l=Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];}

  /* ── shaders ────────────────────────────────────────────────────── */
  const VS=`
    attribute vec3 aP;attribute vec3 aN;attribute float aS;
    uniform mat4 uMVP;uniform mat3 uNM;
    varying vec3 vN;varying float vS;
    void main(){gl_Position=uMVP*vec4(aP,1.);vN=normalize(uNM*aN);vS=aS;}`;
  const FS=`
    precision mediump float;
    varying vec3 vN;varying float vS;
    uniform vec3 uL;
    void main(){
      float d=max(dot(vN,normalize(uL)),0.);
      float l=.28+.72*d;
      vec3 lo=vec3(.50,.72,.93),hi=vec3(.95,.38,.26);
      gl_FragColor=vec4(mix(lo,hi,clamp(vS,0.,1.))*l,1.);
    }`;

  function mkShader(type,src){
    const s=gl.createShader(type);
    gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  const prog=gl.createProgram();
  gl.attachShader(prog,mkShader(gl.VERTEX_SHADER,VS));
  gl.attachShader(prog,mkShader(gl.FRAGMENT_SHADER,FS));
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  const aP =gl.getAttribLocation(prog,'aP');
  const aN =gl.getAttribLocation(prog,'aN');
  const aS =gl.getAttribLocation(prog,'aS');
  const uMVP=gl.getUniformLocation(prog,'uMVP');
  const uNM =gl.getUniformLocation(prog,'uNM');
  const uL  =gl.getUniformLocation(prog,'uL');

  const pBuf=gl.createBuffer(),nBuf=gl.createBuffer(),sBuf=gl.createBuffer(),iBuf=gl.createBuffer();

  /* ── camera / interaction ───────────────────────────────────────── */
  let az=-0.55,el=0.38,autoRot=true,drag=false,mx=0,my=0;

  canvas.addEventListener('mousedown',e=>{drag=true;autoRot=false;mx=e.clientX;my=e.clientY;e.preventDefault();});
  window.addEventListener('mousemove',e=>{
    if(!drag)return;
    az+=(e.clientX-mx)*0.012;
    el=Math.max(-1.1,Math.min(1.1,el+(e.clientY-my)*0.009));
    mx=e.clientX;my=e.clientY;
    if(meshReady)draw();
  });
  window.addEventListener('mouseup',()=>{drag=false;});

  /* ── mesh ───────────────────────────────────────────────────────── */
  const NS=32;
  let meshReady=false,idxCount=0;

  function buildAndUpload(p,sol,ease){
    const{L,bw,ht}=p;
    const sc=2/L;
    const H=ht*sc,D=bw*sc;
    const dmax=sol.dmax||1e-9;
    const ratio=dmax/L;
    // Visual amplitude: maps deflection ratio to scene units
    const amp=Math.min(0.55,Math.max(0.12,ratio*85000))*sc*L;

    function yAt(t){
      const fi=t*(sol.d.length-1);
      const lo=Math.floor(fi),hi=Math.min(lo+1,sol.d.length-1);
      const d=sol.d[lo]+(sol.d[hi]-sol.d[lo])*(fi-lo);
      return -ease*d/dmax*amp;
    }

    // 4 flat-shaded faces (duplicate vertices per face for hard normals)
    // Cross-section corners: 0=TL, 1=TR, 2=BR, 3=BL
    // y_local: TL=+H/2, TR=+H/2, BR=-H/2, BL=-H/2
    // z_local: TL=-D/2, TR=+D/2, BR=+D/2, BL=-D/2
    const CS=[[+H/2,-D/2],[+H/2,+D/2],[-H/2,+D/2],[-H/2,-D/2]];

    // Each face: [corner-A idx, corner-B idx, normal (ny,nz)]
    const FACES=[
      [0,1, 1, 0],  // top
      [3,2,-1, 0],  // bottom
      [1,2, 0, 1],  // front (z+)
      [0,3, 0,-1],  // back  (z-)
    ];

    const pos=[],nor=[],str=[],idx=[];

    FACES.forEach(([ca,cb,ny,nz])=>{
      const base=pos.length/3;
      for(let i=0;i<=NS;i++){
        const t=i/NS,x=t*2-1,dy=yAt(t);
        const[ya,za]=CS[ca],[yb,zb]=CS[cb];
        // vertex A
        pos.push(x,dy+ya,za); nor.push(0,ny,nz); str.push(Math.abs(ya)/(H/2));
        // vertex B
        pos.push(x,dy+yb,zb); nor.push(0,ny,nz); str.push(Math.abs(yb)/(H/2));
      }
      for(let i=0;i<NS;i++){
        const b=base+i*2;
        idx.push(b,b+1,b+2, b+1,b+3,b+2);
      }
    });

    // End caps
    function cap(t,flip){
      const x=t*2-1,dy=yAt(t),b=pos.length/3;
      CS.forEach(([cy,cz])=>{pos.push(x,dy+cy,cz);nor.push(flip?-1:1,0,0);str.push(Math.abs(cy)/(H/2));});
      flip?idx.push(b,b+2,b+1,b,b+3,b+2):idx.push(b,b+1,b+2,b,b+2,b+3);
    }
    cap(0,true); cap(1,false);

    const pa=new Float32Array(pos),na=new Float32Array(nor),sa=new Float32Array(str),ia=new Uint16Array(idx);
    gl.bindBuffer(gl.ARRAY_BUFFER,pBuf);gl.bufferData(gl.ARRAY_BUFFER,pa,gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,nBuf);gl.bufferData(gl.ARRAY_BUFFER,na,gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,sBuf);gl.bufferData(gl.ARRAY_BUFFER,sa,gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,iBuf);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ia,gl.DYNAMIC_DRAW);
    idxCount=ia.length;meshReady=true;
  }

  /* ── render ─────────────────────────────────────────────────────── */
  function draw(){
    const dpr=window.devicePixelRatio||1;
    const cw=Math.max(1,canvas.clientWidth*dpr)|0;
    const ch=Math.max(1,canvas.clientHeight*dpr)|0;
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    gl.viewport(0,0,cw,ch);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    if(!meshReady)return;

    // Camera
    const asp=cw/ch;
    const eye=[Math.sin(az)*Math.cos(el)*3.4, Math.sin(el)*3.4, Math.cos(az)*Math.cos(el)*3.4];
    const view=lookAt(eye,[0,0,0],[0,1,0]);
    const proj=persp(Math.PI/4,asp,0.1,100);
    const mvp=mul(proj,view);
    gl.uniformMatrix4fv(uMVP,false,mvp);

    // Normal matrix = upper-left 3×3 of view (model=identity, view is rotation+translation)
    gl.uniformMatrix3fv(uNM,false,new Float32Array([
      view[0],view[1],view[2],
      view[4],view[5],view[6],
      view[8],view[9],view[10]
    ]));
    gl.uniform3fv(uL,[0.6,1.0,0.7]);

    // Bind and draw
    gl.bindBuffer(gl.ARRAY_BUFFER,pBuf);gl.enableVertexAttribArray(aP);gl.vertexAttribPointer(aP,3,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,nBuf);gl.enableVertexAttribArray(aN);gl.vertexAttribPointer(aN,3,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,sBuf);gl.enableVertexAttribArray(aS);gl.vertexAttribPointer(aS,1,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,iBuf);
    gl.drawElements(gl.TRIANGLES,idxCount,gl.UNSIGNED_SHORT,0);
  }

  /* ── auto-rotation loop ─────────────────────────────────────────── */
  (function loop(){
    if(autoRot&&meshReady){az+=0.0035;draw();}
    requestAnimationFrame(loop);
  })();

  /* ── public API ─────────────────────────────────────────────────── */
  window.updateBeam3D=function(p,sol,ease=1){
    buildAndUpload(p,sol,ease);
    draw();
  };

})();

import * as T from 'three';
import { buildWorld } from './scene/world';
import { motion } from './scene/motion';

export function mount(canvas: HTMLCanvasElement, onSlow:()=>void) {
  const gl = new T.WebGLRenderer({canvas, alpha:false, antialias:true, powerPreference:'low-power'});
  gl.toneMapping = T.ACESFilmicToneMapping;
  const camera = new T.PerspectiveCamera(40,1,0.12,75);
  const world = buildWorld(gl, false);
  const scene = new T.Scene();
  scene.add(world.scene);
  scene.environment = world.environment;
  scene.environmentIntensity = 0.65;
  scene.fog = new T.FogExp2('#09121c',0.047);
  scene.background = new T.Color('#09121c');
  let last=0, frame=0, active=false, w=0, h=0, budget:number[]=[];
  gl.setPixelRatio(Math.min(1.35, devicePixelRatio));
  function stop(){active=false; cancelAnimationFrame(frame); last=0;}
  function tick(now:number) {
    if (!active) return;
    const dt=last ? (now-last)/1000 : 0;
    last=now;
    if (w!==canvas.clientWidth || h!==canvas.clientHeight) {
      w=canvas.clientWidth; h=canvas.clientHeight;
      gl.setSize(w,h,false);
      camera.aspect=w/Math.max(h,1);
      camera.updateProjectionMatrix();
      budget=[];
    }
    if (dt>0 && dt<1) budget.push(dt);
    if (budget.length===14) {
      const median=budget.sort((a,b)=>a-b)[7];budget=[];
      if (median>0.05){
        if(gl.getPixelRatio()<=0.76){stop();onSlow();return}
        gl.setPixelRatio(0.75);
      }
    }
    try {
      world.tick(camera,dt,w,h);
      gl.render(scene,camera);
      canvas.classList.add('ready');
      frame=requestAnimationFrame(tick);
    } catch { stop(); onSlow() }
  }
  return {
    update(p:number,x:number,y:number){motion.progress=p;motion.x=x;motion.y=y},
    run(visible:boolean) {
      if (!visible) stop();
      else if(!active){active=true;frame=requestAnimationFrame(tick)}
    },
    destroy(){stop();world.dispose();gl.dispose()}
  };
}

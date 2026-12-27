import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { paperGeometry, documentTexture, randomStream } from "./paper";
import { easeBetween, motion } from "./motion";

function lanePoint(lane: number, u: number, out: T.Vector3) {
  // All lanes start at the slot, separating as they leave the review core.
  const spread = lane - 1;
  return out.set(
    spread * (0.34 + 2.18 * u * u) + 0.54 * u * u,
    -0.08 - 0.53 * Math.sin(Math.min(1, u * 2) * Math.PI * 0.5),
    1.01 + 4.5 * u,
  );
}

export function buildWorld(renderer: T.WebGLRenderer, compact: boolean) {
  const scene = new T.Group();
  const resources: (
    | T.Material
    | T.BufferGeometry
    | T.Texture
    | T.WebGLRenderTarget
  )[] = [];
  const own = <
    R extends T.Material | T.BufferGeometry | T.Texture | T.WebGLRenderTarget,
  >(
    r: R,
  ): R => {
    resources.push(r);
    return r;
  };
  const paper = own(paperGeometry());
  const distantPaper = own(paperGeometry(true));
  const paperMats = [0, 1, 2].map((k) =>
    own(
      new T.MeshLambertMaterial({
        map: own(documentTexture(k)),
        color: "#a6b5c8",
        side: T.DoubleSide,
      }),
    ),
  );
  const focalMat = own(
    new T.MeshStandardMaterial({
      map: own(documentTexture(0, true)),
      roughness: 0.94,
      envMapIntensity: 0.26,
      side: T.DoubleSide,
    }),
  );
  const positions = new T.Object3D();
  const coordinate = new T.Vector3();
  const worldFrame = new T.Group();
  const hero = new T.Group();
  const lead = new T.Mesh(paper, focalMat);
  hero.add(lead);
  const amber = own(
    new T.MeshStandardMaterial({
      color: "#fd971c",
      roughness: 0.54,
      metalness: 0.14,
      side: T.DoubleSide,
    }),
  );
  const tab = new T.Mesh(own(new T.BoxGeometry(0.18, 0.24, 0.019)), amber);
  tab.position.set(0.36, 0.57, 0.058);
  tab.rotation.z = -0.05;
  hero.add(tab);
  // A blue carbon copy sits behind the lead sheet and reveals its curvature in silhouette.
  const carbon = new T.Mesh(
    paper,
    own(
      new T.MeshStandardMaterial({
        color: "#66819b",
        roughness: 0.9,
        side: T.DoubleSide,
      }),
    ),
  );
  carbon.position.set(0.044, -0.045, -0.048);
  carbon.rotation.z = 0.034;
  hero.add(carbon);
  worldFrame.add(hero);
  const machine = new T.Group();
  const alloy = own(
    new T.MeshStandardMaterial({
      color: "#394452",
      metalness: 0.84,
      roughness: 0.29,
    }),
  );
  const graphite = own(
    new T.MeshStandardMaterial({
      color: "#29333e",
      metalness: 0.7,
      roughness: 0.4,
    }),
  );
  const black = own(
    new T.MeshStandardMaterial({
      color: "#090f18",
      metalness: 0.35,
      roughness: 0.66,
    }),
  );
  function block(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: T.Material,
    round = 0,
  ) {
    const geo = round
      ? new RoundedBoxGeometry(w, h, d, 2, round)
      : new T.BoxGeometry(w, h, d);
    const mesh = new T.Mesh(own(geo), mat);
    mesh.position.set(x, y, z);
    machine.add(mesh);
    return mesh;
  }
  block(3.8, 0.86, 1.9, 0, -0.04, 0, graphite, 0.1);
  block(3.72, 0.08, 1.83, 0, 0.39, 0, alloy, 0.035);
  block(3.5, 0.2, 0.07, 0, -0.055, 0.956, black, 0.045);
  const signal = own(
    new T.MeshBasicMaterial({ color: "#86cdff", toneMapped: false }),
  );
  block(3.16, 0.039, 0.044, 0, 0.022, 1.003, signal);
  const vents = own(new T.BoxGeometry(0.035, 0.32, 0.035));
  const grooves = new T.InstancedMesh(vents, black, 19);
  for (let i = 0; i < 19; i++) {
    positions.position.set(-1.68 + i * 0.055, -0.08, 0.967);
    positions.rotation.set(0, 0, 0);
    positions.scale.setScalar(1);
    positions.updateMatrix();
    grooves.setMatrixAt(i, positions.matrix);
  }
  machine.add(grooves);
  const bolts = own(new T.CylinderGeometry(0.038, 0.038, 0.026, 8));
  for (const x of [-1.68, 1.68])
    for (const z of [-0.72, 0.72]) {
      const m = new T.Mesh(bolts, alloy);
      m.position.set(x, 0.44, z);
      machine.add(m);
    }
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 256;
  labelCanvas.height = 72;
  const g = labelCanvas.getContext("2d")!;
  g.fillStyle = "#c0d1dc";
  g.font = "bold 52px sans-serif";
  g.fillText("PCS", 7, 55);
  const labelTex = own(new T.CanvasTexture(labelCanvas));
  labelTex.colorSpace = T.SRGBColorSpace;
  const label = new T.Mesh(
    own(new T.PlaneGeometry(0.8, 0.23)),
    own(
      new T.MeshBasicMaterial({
        map: labelTex,
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  label.rotation.x = -Math.PI / 2;
  label.position.set(0.96, 0.435, 0.47);
  machine.add(label);

  const routing = new T.Group();
  routing.add(machine);
  for (let lane = 0; lane < 3; lane++) {
    const pts = Array.from({ length: 18 }, (_, i) =>
      lanePoint(lane, i / 17, new T.Vector3()),
    );
    const curve = new T.CatmullRomCurve3(pts);
    const light = new T.Mesh(
      own(new T.TubeGeometry(curve, 32, 0.012, 5, false)),
      signal,
    );
    const halo = new T.Mesh(
      own(new T.TubeGeometry(curve, 32, 0.055, 5, false)),
      own(
        new T.MeshBasicMaterial({
          color: "#297bff",
          transparent: true,
          opacity: 0.14,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    routing.add(light, halo);
  }
  const floor = new T.Mesh(
    own(new T.PlaneGeometry(140, 140)),
    own(
      new T.MeshStandardMaterial({
        color: "#080e17",
        metalness: 0.23,
        roughness: 0.62,
      }),
    ),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.72, 2);
  routing.add(floor);
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 128;
  const gg = glowCanvas.getContext("2d")!;
  const fade = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, "rgba(57,144,255,0.65)");
  fade.addColorStop(0.35, "rgba(25,102,255,0.26)");
  fade.addColorStop(1, "rgba(0,37,110,0)");
  gg.fillStyle = fade;
  gg.fillRect(0, 0, 128, 128);
  const pool = new T.Mesh(
    own(new T.PlaneGeometry(7, 5)),
    own(
      new T.MeshBasicMaterial({
        map: own(new T.CanvasTexture(glowCanvas)),
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, -0.705, 1.7);
  routing.add(pool);
  const blobs = new T.Group();
  worldFrame.add(blobs, routing);
  const rand = randomStream(2021);
  const drifts = paperMats.map((mat, kind) => {
    const count = compact ? 14 : 70;
    const mesh = new T.InstancedMesh(distantPaper, mat, count);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    blobs.add(mesh);
    const items = Array.from({ length: count }, (_, i) => {
      const phase = rand() * Math.PI * 2,
        z = -2.7 - rand() * 21;
      return {
        x: (rand() - 0.51) * (compact ? 9 : 22),
        y: (rand() - 0.48) * 11,
        z,
        phase,
        rx: (rand() - 0.5) * 2.8,
        ry: (rand() - 0.5) * 3.9,
        rz: (rand() - 0.5) * 3.1,
        size: 0.32 + rand() * 0.69,
        speed: 0.17 + rand() * 0.29,
        offset: (i * 0.392 + kind * 0.236) % 1,
        lane: (i + kind) % 3,
      };
    });
    return { mesh, items };
  });
  scene.add(worldFrame);
  scene.add(new T.HemisphereLight("#b9d4ee", "#273543", 0.45));
  const key = new T.DirectionalLight("#ffedcf", 1.75);
  key.position.set(-4, 6, 3);
  scene.add(key);
  const rim = new T.DirectionalLight("#408eff", 4.3);
  rim.position.set(5, 2, -4);
  scene.add(rim);
  const soft = new T.DirectionalLight("#86baff", 0.43);
  soft.position.set(-5, -1, 1);
  scene.add(soft);
  const pmrem = new T.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  const environment = own(pmrem.fromScene(studio, 0));
  studio.dispose();
  pmrem.dispose();
  let p = motion.progress,
    t = 0,
    mx = 0,
    my = 0;
  const focus = new T.Vector3(),
    targetCamera = new T.Vector3();
  return {
    scene,
    environment: environment.texture,
    tick(
      camera: T.PerspectiveCamera,
      dt: number,
      width: number,
      height: number,
    ) {
      t += Math.min(dt, 0.06);
      const damping = 1 - Math.exp(-Math.min(dt, 0.15) * 6);
      p = T.MathUtils.lerp(p, motion.progress, damping);
      mx = T.MathUtils.lerp(mx, motion.x, damping);
      my = T.MathUtils.lerp(my, motion.y, damping);
      const enter = easeBetween(p, 0, 0.5),
        order = easeBetween(p, 0.5, 0.95),
        rise = easeBetween(p, 0.52, 0.94);
      const aspect = width / height,
        portrait = aspect < 0.9;
      const z = 11.4 - 3.45 * enter + 3.1 * order;
      const h = 2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * z;
      const xAnchor = portrait ? 0 : h * aspect * 0.225;
      const yAnchor = portrait ? h * 0.205 : -0.04;
      targetCamera.set(
        0.42 * enter - 0.66 * order + (compact ? 0 : mx * 0.115),
        0.28 + 0.27 * enter + 4.9 * rise + (compact ? 0 : my * 0.075),
        z,
      );
      camera.position.copy(targetCamera);
      focus.set(0, 0.12 + 0.18 * enter - 0.4 * order, 0);
      camera.lookAt(focus);
      worldFrame.position.set(xAnchor, yAnchor, 0);
      const leadScale =
        (portrait ? Math.min(2.95, h * aspect * 0.64) : 3.48) *
        (1 - 0.22 * enter) *
        (1 - 0.72 * order);
      hero.scale.setScalar(leadScale);
      hero.position.set(
        0.19 * Math.sin(t * 0.43) * (1 - order),
        0.18 * Math.cos(t * 0.42) * (1 - order) + 0.4 * enter - 0.48 * order,
        0.42 + 1.5 * enter - 0.13 * order,
      );
      hero.rotation.set(
        -0.2 + 0.15 * Math.sin(t * 0.27) * (1 - order) - 1.17 * order,
        -0.4 + 0.16 * Math.cos(t * 0.3) * (1 - order) + 0.46 * enter,
        0.23 + 0.065 * Math.sin(t * 0.41) * (1 - order) - 0.25 * enter,
      );
      routing.visible = order > 0.012;
      routing.scale.setScalar(
        (portrait ? Math.min(1, (h * aspect) / 5.3) : 1) *
          Math.max(0.001, order),
      );
      routing.position.y = -1.32 * (1 - order);
      routing.rotation.y = -0.22 * order;
      const routingScale = routing.scale.x;
      for (const { mesh, items } of drifts) {
        for (let i = 0; i < items.length; i++) {
          const d = items[i],
            q = t * d.speed + d.phase;
          const driftX = d.x + 0.48 * Math.sin(q),
            driftY = d.y + 0.38 * Math.cos(q * 0.77),
            driftZ = d.z + 0.43 * Math.sin(q * 0.58);
          const u = (d.offset + t * 0.043) % 1;
          lanePoint(d.lane, u, coordinate)
            .multiplyScalar(routingScale)
            .applyQuaternion(routing.quaternion);
          const laneVisible = i < (compact ? 4 : 7);
          positions.position.set(
            T.MathUtils.lerp(driftX, coordinate.x, order),
            T.MathUtils.lerp(driftY, coordinate.y + 0.1, order),
            T.MathUtils.lerp(driftZ, coordinate.z, order),
          );
          positions.rotation.set(
            T.MathUtils.lerp(d.rx + 0.2 * Math.sin(q), -1.49, order),
            T.MathUtils.lerp(d.ry + 0.3 * Math.cos(q), 0, order),
            T.MathUtils.lerp(d.rz + 0.14 * q, -0.12 * (d.lane - 1) * u, order),
          );
          positions.scale.setScalar(
            T.MathUtils.lerp(
              d.size,
              laneVisible ? 0.3 * routingScale : 0.001,
              order,
            ),
          );
          positions.updateMatrix();
          mesh.setMatrixAt(i, positions.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      for (const { mesh } of drifts) mesh.dispose();
      grooves.dispose();
      for (const res of resources) res.dispose();
    },
  };
}

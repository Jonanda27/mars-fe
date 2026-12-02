import * as THREE from 'three';
import * as maplibregl from 'maplibre-gl';

export type AircraftModelKind =
  | 'jet'
  | 'turboprop'
  | 'helicopter'
  | 'vehicle-follow-me'
  | 'vehicle-fire'
  | 'vehicle-fuel'
  | 'vehicle-patrol';

export interface Aircraft3DInstance {
  id: string;
  kind: AircraftModelKind;
  lng: number;
  lat: number;
  altitudeMeters: number;
  headingDeg: number;
  pitchDeg?: number;
  bankDeg?: number;
  liveryColor?: string;
  isParked?: boolean;
  scaleMultiplier?: number;
}

function buildSweptWingGeometry(
  rootChord: number,
  tipChord: number,
  halfSpan: number,
  sweepBack: number,
  thickness: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Local 2D shape in XY, extruded along thickness, then rotated flat into XZ
  shape.moveTo(0, rootChord * 0.5);
  shape.lineTo(halfSpan, tipChord * 0.5 - sweepBack);
  shape.lineTo(halfSpan, -tipChord * 0.5 - sweepBack);
  shape.lineTo(0, -rootChord * 0.5);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.3,
    bevelSize: 0.15,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createJetlinerModel(liveryHex = '#0284c7'): THREE.Group {
  const group = new THREE.Group();

  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    metalness: 0.25,
    roughness: 0.3,
  });
  const liveryMat = new THREE.MeshStandardMaterial({
    color: liveryHex,
    metalness: 0.35,
    roughness: 0.35,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.65,
    roughness: 0.35,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.85,
    roughness: 0.12,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.3,
    roughness: 0.4,
  });

  // Main fuselage along Z (nose at -Z, tail at +Z), length ~36m
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 24, 20), whiteMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.set(0, 2.2, 0);
  group.add(fuselage);

  // Belly livery stripe
  const belly = new THREE.Mesh(new THREE.CylinderGeometry(1.87, 1.87, 23.5, 20, 1, false, Math.PI * 0.65, Math.PI * 0.7), liveryMat);
  belly.rotation.x = Math.PI / 2;
  belly.position.set(0, 2.18, 0);
  group.add(belly);

  // Tapered nose cone (-Z)
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.85, 6.2, 20), whiteMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.set(0, 2.05, -15.1);
  group.add(nose);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 12), darkMetalMat);
  noseTip.position.set(0, 1.95, -18.0);
  group.add(noseTip);

  // Cockpit windshield
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.75, 1.8), glassMat);
  cockpit.position.set(0, 3.05, -13.1);
  cockpit.rotation.x = 0.25;
  group.add(cockpit);

  // Passenger window strip along both sides of fuselage
  [-1.84, 1.84].forEach((xPos) => {
    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 18.5), glassMat);
    winStrip.position.set(xPos, 2.55, -0.5);
    group.add(winStrip);
  });

  // Tapered tail cone (+Z)
  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.85, 7.5, 20), whiteMat);
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.set(0, 2.45, 15.7);
  group.add(tailCone);

  // Swept main wings (right wing -X, left wing +X)
  const rightWingGeo = buildSweptWingGeometry(6.2, 2.1, 16.5, 5.2, 0.35);
  const rightWing = new THREE.Mesh(rightWingGeo, wingMat);
  rightWing.position.set(0, 1.4, -1.5);
  rightWing.scale.x = -1;
  group.add(rightWing);

  const leftWingGeo = buildSweptWingGeometry(6.2, 2.1, 16.5, 5.2, 0.35);
  const leftWing = new THREE.Mesh(leftWingGeo, wingMat);
  leftWing.position.set(0, 1.4, -1.5);
  group.add(leftWing);

  // Winglets
  [-1, 1].forEach((side) => {
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.9, 1.4), liveryMat);
    winglet.position.set(side * 16.4, 2.35, 3.7);
    winglet.rotation.z = side * -0.22;
    group.add(winglet);

    // Navigation lights (Red port +X, Green starboard -X)
    const navMat = new THREE.MeshBasicMaterial({ color: side === 1 ? 0xef4444 : 0x22c55e });
    const navLight = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), navMat);
    navLight.position.set(side * 16.6, 1.6, 3.6);
    group.add(navLight);
  });

  // Twin under-wing turbofan engines
  [-5.8, 5.8].forEach((xPos) => {
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 4.2, 16), whiteMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(xPos, 0.75, -1.2);
    group.add(nacelle);

    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.35, 16), darkMetalMat);
    intake.rotation.x = Math.PI / 2;
    intake.position.set(xPos, 0.75, -3.35);
    group.add(intake);

    const exhaust = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.1, 14), darkMetalMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(xPos, 0.75, 1.25);
    group.add(exhaust);
  });

  // Vertical tail fin
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(4.6, 0);
  tailShape.lineTo(6.2, 5.8);
  tailShape.lineTo(3.4, 5.8);
  tailShape.closePath();

  const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.35, bevelEnabled: false });
  tailGeo.rotateY(-Math.PI / 2);
  const vTail = new THREE.Mesh(tailGeo, liveryMat);
  vTail.position.set(0.175, 3.0, 12.6);
  group.add(vTail);

  // Horizontal stabilizers
  [-1, 1].forEach((side) => {
    const hStabGeo = buildSweptWingGeometry(2.8, 1.1, 6.0, 2.0, 0.22);
    const hStab = new THREE.Mesh(hStabGeo, wingMat);
    hStab.position.set(0, 2.75, 15.2);
    if (side === -1) hStab.scale.x = -1;
    group.add(hStab);
  });

  return group;
}

function createTurbopropModel(liveryHex = '#0ea5e9'): THREE.Group {
  const group = new THREE.Group();

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.2, roughness: 0.35 });
  const liveryMat = new THREE.MeshStandardMaterial({ color: liveryHex, metalness: 0.3, roughness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 });
  const propMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.45, side: THREE.DoubleSide });

  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.2, 18, 16), whiteMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.set(0, 1.8, 0);
  group.add(fuselage);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.3, 4.2, 16), whiteMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.set(0, 1.75, -11.1);
  group.add(nose);

  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 1.4), darkMat);
  cockpit.position.set(0, 2.45, -9.6);
  cockpit.rotation.x = 0.25;
  group.add(cockpit);

  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.2, 5.5, 16), whiteMat);
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.set(0, 2.0, 11.7);
  group.add(tailCone);

  // High wing
  const wing = new THREE.Mesh(new THREE.BoxGeometry(24, 0.35, 3.2), whiteMat);
  wing.position.set(0, 3.1, -0.5);
  group.add(wing);

  // Twin wing-mounted turboprops + spinning prop discs
  [-4.4, 4.4].forEach((xPos) => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 3.4, 12), liveryMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(xPos, 2.8, -1.2);
    group.add(pod);

    const prop = new THREE.Mesh(new THREE.CircleGeometry(1.65, 16), propMat);
    prop.position.set(xPos, 2.8, -3.05);
    group.add(prop);
  });

  // T-Tail
  const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.2, 2.8), liveryMat);
  vTail.position.set(0, 4.2, 12.2);
  vTail.rotation.x = -0.25;
  group.add(vTail);

  const hTail = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.22, 1.6), whiteMat);
  hTail.position.set(0, 6.0, 13.0);
  group.add(hTail);

  return group;
}

function createHelicopterModel(liveryHex = '#f59e0b'): THREE.Group {
  const group = new THREE.Group();

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.25, roughness: 0.28 });
  const accentMat = new THREE.MeshStandardMaterial({ color: liveryHex, metalness: 0.35, roughness: 0.32 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.15 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.35 });
  const tipMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.28, side: THREE.DoubleSide });

  // Ground shadow pad under skids
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(0.85, 1.5, 1);
  shadow.position.set(0, 0.05, 0.2);
  group.add(shadow);

  // Cabin (Pearl White for crisp contrast on blue Hanggar/Apron)
  const cabin = new THREE.Mesh(new THREE.SphereGeometry(2.15, 18, 16), whiteMat);
  cabin.scale.set(0.88, 0.88, 1.9);
  cabin.position.set(0, 2.0, -0.5);
  group.add(cabin);

  // Twin-turbine top engine cowling + exhausts
  const cowling = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 3.4), whiteMat);
  cowling.position.set(0, 3.45, 0.4);
  group.add(cowling);

  [-0.42, 0.42].forEach((xPos) => {
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.9, 10), darkMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(xPos, 3.45, 2.25);
    group.add(exhaust);
  });

  // Colored accent band
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.2, 16), accentMat);
  band.rotation.x = Math.PI / 2;
  band.position.set(0, 1.95, 0.4);
  group.add(band);

  // Glass canopy + side cabin windows
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.68, 14, 12), glassMat);
  canopy.scale.set(0.84, 0.74, 1.28);
  canopy.position.set(0, 2.15, -1.95);
  group.add(canopy);

  // Tail boom + horizontal stabilizers + tail rotor
  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.58, 8.2, 12), whiteMat);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 2.3, 6.2);
  group.add(tailBoom);

  const tailStab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.85), accentMat);
  tailStab.position.set(0, 2.25, 7.6);
  group.add(tailStab);

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.3, 1.3), accentMat);
  tailFin.position.set(0, 3.05, 9.9);
  tailFin.rotation.x = -0.3;
  group.add(tailFin);

  const tailRotor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 0.24), bladeMat);
  tailRotor.position.set(0.26, 3.7, 10.2);
  group.add(tailRotor);

  // Skids + vertical skid struts
  [-1.35, 1.35].forEach((xPos) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6.4, 8), darkMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(xPos, 0.35, -0.5);
    group.add(skid);

    [-1.6, 1.1].forEach((zStrut) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8), darkMat);
      strut.position.set(xPos * 0.82, 0.9, zStrut);
      strut.rotation.z = xPos > 0 ? 0.32 : -0.32;
      group.add(strut);
    });
  });

  // Main rotor mast & 4 crisp blades with yellow safety tips (no ghostly translucent circle!)
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.0, 10), darkMat);
  mast.position.set(0, 3.95, -0.3);
  group.add(mast);

  const rotorGroup = new THREE.Group();
  rotorGroup.name = 'main-rotor';
  rotorGroup.position.set(0, 4.45, -0.3);
  rotorGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.28, 12), darkMat));

  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.08, 0.44), bladeMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 15.2), bladeMat);
  rotorGroup.add(blade1, blade2);

  // Yellow safety blade tips
  [-7.35, 7.35].forEach((pos) => {
    const tipX = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.46), tipMat);
    tipX.position.set(pos, 0, 0);
    const tipZ = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.55), tipMat);
    tipZ.position.set(0, 0, pos);
    rotorGroup.add(tipX, tipZ);
  });

  group.add(rotorGroup);
  return group;
}

function addVehicleWheels(group: THREE.Group, zPositions: number[], trackHalfWidth: number, radius = 0.55) {
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.1 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.75 });
  for (const z of zPositions) {
    [-trackHalfWidth, trackHalfWidth].forEach((x) => {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.42, 14), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(x, radius, z);
      group.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.55, radius * 0.55, 0.44, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(x, radius, z);
      group.add(rim);
    });
  }
}

function createFollowMeVehicleModel(): THREE.Group {
  const group = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.35, roughness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.15 });
  const signMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // SUV / Pickup chassis (nose at -Z)
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.05, 5.2), yellowMat);
  body.position.set(0, 1.05, 0);
  group.add(body);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.95, 2.7), yellowMat);
  cabin.position.set(0, 2.0, -0.2);
  group.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.72, 2.75), glassMat);
  windshield.position.set(0, 2.02, -0.2);
  group.add(windshield);

  // Roof Follow-Me Lightbar
  const lightbar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.32, 0.45), signMat);
  lightbar.position.set(0, 2.62, 0.1);
  group.add(lightbar);

  [-0.75, 0.75].forEach((x) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.12), headlightMat);
    hl.position.set(x, 1.05, -2.62);
    group.add(hl);
  });

  addVehicleWheels(group, [-1.55, 1.55], 1.12, 0.52);
  return group;
}

function createFireTruckModel(): THREE.Group {
  const group = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.3, roughness: 0.35 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.2, roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.15 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  // Heavy Crash Tender 6x6 body
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.1, 8.6), redMat);
  chassis.position.set(0, 1.75, 0.3);
  group.add(chassis);

  // White safety stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.94, 0.35, 8.65), stripeMat);
  stripe.position.set(0, 1.55, 0.3);
  group.add(stripe);

  // Sloped panoramic cab (-Z)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.9, 2.4), redMat);
  cab.position.set(0, 1.65, -3.5);
  group.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.1, 0.25), glassMat);
  windshield.position.set(0, 1.9, -4.65);
  windshield.rotation.x = -0.18;
  group.add(windshield);

  // Roof water cannon monitor
  const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.55, 12), metalMat);
  turretBase.position.set(0, 3.05, -2.6);
  group.add(turretBase);

  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.4, 10), metalMat);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.set(0, 3.25, -3.35);
  group.add(nozzle);

  // Emergency lightbar
  const beacon = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.26, 0.4), beaconMat);
  beacon.position.set(0, 2.75, -3.5);
  group.add(beacon);

  addVehicleWheels(group, [-3.1, 0.6, 2.9], 1.48, 0.68);
  return group;
}

function createFuelTruckModel(): THREE.Group {
  const group = new THREE.Group();
  const cabMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.35, roughness: 0.3 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.55, roughness: 0.25 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.3, roughness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.15 });

  // Truck cab (-Z)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 2.2), cabMat);
  cab.position.set(0, 1.65, -2.9);
  group.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 0.2), glassMat);
  windshield.position.set(0, 2.0, -3.95);
  group.add(windshield);

  // Cylindrical Avtur tank
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 5.4, 18), tankMat);
  tank.rotation.x = Math.PI / 2;
  tank.position.set(0, 2.0, 1.1);
  group.add(tank);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, 1.1, 18), bandMat);
  band.rotation.x = Math.PI / 2;
  band.position.set(0, 2.0, 1.1);
  group.add(band);

  // Rear pump cabinet
  const rearBox = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.2, 0.8), cabMat);
  rearBox.position.set(0, 1.25, 4.0);
  group.add(rearBox);

  addVehicleWheels(group, [-2.8, 1.0, 2.7], 1.25, 0.58);
  return group;
}

function createPatrolVehicleModel(): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.35, roughness: 0.3 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.15 });
  const lightMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.95, 4.9), bodyMat);
  body.position.set(0, 1.0, 0);
  group.add(body);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.9, 2.8), darkMat);
  cabin.position.set(0, 1.9, 0.1);
  group.add(cabin);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.65, 2.6), glassMat);
  glass.position.set(0, 1.92, 0.1);
  group.add(glass);

  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.24, 0.35), lightMat);
  bar.position.set(0, 2.48, 0.0);
  group.add(bar);

  addVehicleWheels(group, [-1.45, 1.45], 1.1, 0.5);
  return group;
}

export class Aircraft3DLayer implements maplibregl.CustomLayerInterface {
  id: string;
  type: 'custom' = 'custom';
  renderingMode: '3d' = '3d';

  private map: maplibregl.Map | null = null;
  private camera: THREE.Camera;
  private scene: THREE.Scene;
  private renderer: THREE.WebGLRenderer | null = null;
  private meshes = new Map<string, THREE.Group>();
  private dropLines = new Map<string, THREE.Line>();
  private getInstances: () => Aircraft3DInstance[];

  constructor(id: string, getInstances: () => Aircraft3DInstance[]) {
    this.id = id;
    this.getInstances = getInstances;
    this.camera = new THREE.Camera();
    this.scene = new THREE.Scene();

    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    this.scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.65);
    sun.position.set(80, 160, 100).normalize();
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rim.position.set(-80, 40, -100).normalize();
    this.scene.add(rim);
  }

  onAdd(map: maplibregl.Map, gl: WebGLRenderingContext) {
    this.map = map;
    this.renderer = new THREE.WebGLRenderer({
      canvas: map.getCanvas(),
      context: gl,
      antialias: true,
    });
    this.renderer.autoClear = false;
  }

  onRemove() {
    this.meshes.forEach((m) => this.scene.remove(m));
    this.meshes.clear();
    this.dropLines.forEach((l) => this.scene.remove(l));
    this.dropLines.clear();
    this.renderer?.dispose();
    this.renderer = null;
    this.map = null;
  }

  private getOrCreateMesh(inst: Aircraft3DInstance): THREE.Group {
    let group = this.meshes.get(inst.id);
    if (!group) {
      if (inst.kind === 'helicopter') {
        group = createHelicopterModel(inst.liveryColor || '#f59e0b');
      } else if (inst.kind === 'turboprop') {
        group = createTurbopropModel(inst.liveryColor || '#0ea5e9');
      } else if (inst.kind === 'vehicle-follow-me') {
        group = createFollowMeVehicleModel();
      } else if (inst.kind === 'vehicle-fire') {
        group = createFireTruckModel();
      } else if (inst.kind === 'vehicle-fuel') {
        group = createFuelTruckModel();
      } else if (inst.kind === 'vehicle-patrol') {
        group = createPatrolVehicleModel();
      } else {
        group = createJetlinerModel(inst.liveryColor || '#0284c7');
      }
      group.matrixAutoUpdate = false;
      this.meshes.set(inst.id, group);
      this.scene.add(group);
    }
    return group;
  }

  private getOrCreateDropLine(id: string): THREE.Line {
    let line = this.dropLines.get(id);
    if (!line) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, 0),
      ]);
      const mat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
      });
      line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      this.dropLines.set(id, line);
      this.scene.add(line);
    }
    return line;
  }

  render(_gl: WebGLRenderingContext, args: maplibregl.CustomRenderMethodInput) {
    if (!this.renderer || !this.map) return;

    const instances = this.getInstances();
    const activeIds = new Set(instances.map((i) => i.id));

    // Remove stale meshes
    this.meshes.forEach((mesh, id) => {
      if (!activeIds.has(id)) {
        this.scene.remove(mesh);
        this.meshes.delete(id);
      }
    });
    this.dropLines.forEach((line, id) => {
      if (!activeIds.has(id)) {
        this.scene.remove(line);
        line.geometry.dispose();
        this.dropLines.delete(id);
      }
    });

    const zoom = this.map.getZoom();
    // Keep 3D aircraft life-size near runway (zoom >= 15.2) and gently scaled when zoomed out
    const zoomScaleBoost = Math.min(18, Math.pow(1.75, Math.max(0, 15.2 - zoom)));
    const nowSec = performance.now() * 0.001;

    for (const inst of instances) {
      const group = this.getOrCreateMesh(inst);
      const merc = maplibregl.MercatorCoordinate.fromLngLat([inst.lng, inst.lat], inst.altitudeMeters);
      const meterScale =
        merc.meterInMercatorCoordinateUnits() * zoomScaleBoost * (inst.scaleMultiplier ?? 1);

      const rotor = group.getObjectByName('main-rotor');
      if (rotor) {
        rotor.rotation.y = inst.isParked ? 0.45 : nowSec * 16;
      }

      const rx = new THREE.Matrix4().makeRotationX(Math.PI / 2);
      const ry = new THREE.Matrix4().makeRotationY((-inst.headingDeg * Math.PI) / 180);
      const pitch = new THREE.Matrix4().makeRotationX(((inst.pitchDeg || 0) * Math.PI) / 180);
      const bank = new THREE.Matrix4().makeRotationZ(((inst.bankDeg || 0) * Math.PI) / 180);

      const m = new THREE.Matrix4()
        .makeTranslation(merc.x, merc.y, merc.z)
        .scale(new THREE.Vector3(meterScale, -meterScale, meterScale))
        .multiply(rx)
        .multiply(ry)
        .multiply(pitch)
        .multiply(bank);

      group.matrix.copy(m);

      // Update vertical altitude drop-line for flying aircraft only
      const dropLine = this.getOrCreateDropLine(inst.id);
      if (!inst.isParked && inst.altitudeMeters > 5) {
        const groundMerc = maplibregl.MercatorCoordinate.fromLngLat([inst.lng, inst.lat], 0);
        const posAttr = dropLine.geometry.getAttribute('position') as THREE.BufferAttribute;
        posAttr.setXYZ(0, merc.x, merc.y, merc.z);
        posAttr.setXYZ(1, groundMerc.x, groundMerc.y, groundMerc.z);
        posAttr.needsUpdate = true;
        dropLine.visible = true;
      } else {
        dropLine.visible = false;
      }
    }

    const projectionMatrix = new THREE.Matrix4().fromArray(
      args.defaultProjectionData.mainMatrix as unknown as number[]
    );
    this.camera.projectionMatrix = projectionMatrix;

    this.renderer.resetState();
    this.renderer.clearDepth();
    this.renderer.render(this.scene, this.camera);

    const hasMovingUnits = instances.some((i) => !i.isParked || i.id.startsWith('gse-'));
    if (hasMovingUnits) {
      this.map.triggerRepaint();
    }
  }
}

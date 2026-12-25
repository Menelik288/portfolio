import * as THREE from 'three'

/**
 * A skeleton for astronaut.glb, which ships as one frozen statue. The suit is
 * built around ball joints, so every vertex can belong to a single bone: the
 * balls hide the seams. Coordinates are the model's own: facing +z, about 2
 * units tall, x > 0 is the astronaut's left. Tied to that one file.
 */
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

type Side = 1 | -1
const JOINT = {
  head: v(0, 0.3, 0),
  shoulder: v(0.31, 0.13, 0),
  elbow: v(0.56, 0.26, 0.06),
  hand: v(0.97, 0.37, 0.2),
  hip: v(0.11, -0.41, 0),
  knee: v(0.2, -0.74, 0.14),
  ankle: v(0.24, -1.05, 0.05),
}
const HELMET = v(0, 0.44, 0)
const at = (p: THREE.Vector3, s: Side) => v(p.x * s, p.y, p.z)
const along = (a: THREE.Vector3, b: THREE.Vector3, s: Side) => at(b, s).sub(at(a, s)).normalize()

// Bone order: torso, head, then upper arm, forearm, thigh and shin of each side
const limb = (s: Side) => (s === 1 ? 2 : 6)
const upperArm = JOINT.elbow.clone().sub(JOINT.shoulder).length()
const forearm = JOINT.hand.clone().sub(JOINT.elbow).length()

function boneFor(p: THREE.Vector3): number {
  const s: Side = p.x >= 0 ? 1 : -1
  const m = v(Math.abs(p.x), p.y, p.z)
  if (m.distanceTo(HELMET) < 0.21) return 1
  if (m.y > -0.1 && (m.x > 0.26 || m.distanceTo(JOINT.shoulder) < 0.105)) {
    return limb(s) + (m.clone().sub(JOINT.elbow).dot(along(JOINT.shoulder, JOINT.hand, 1)) > 0 ? 1 : 0)
  }
  if (m.y < -0.54 || m.distanceTo(JOINT.hip) < 0.135) {
    return limb(s) + (m.y < JOINT.knee.y ? 3 : 2)
  }
  return 0
}

export type AstronautRig = ReturnType<typeof rigAstronaut>

/** Rebuilds the model as skinned meshes sharing one skeleton. The caller disposes it. */
export function rigAstronaut(scene: THREE.Object3D) {
  const bones = Array.from({ length: 10 }, () => new THREE.Bone())
  const [torso, head] = bones
  head.position.copy(JOINT.head)
  torso.add(head)
  for (const s of [1, -1] as Side[]) {
    const [arm, fore, thigh, shin] = bones.slice(limb(s), limb(s) + 4)
    arm.position.copy(at(JOINT.shoulder, s))
    fore.position.copy(at(JOINT.elbow, s)).sub(arm.position)
    thigh.position.copy(at(JOINT.hip, s))
    shin.position.copy(at(JOINT.knee, s)).sub(thigh.position)
    torso.add(arm, thigh)
    arm.add(fore)
    thigh.add(shin)
  }
  const root = new THREE.Group()
  root.add(torso)
  root.updateMatrixWorld(true)
  const skeleton = new THREE.Skeleton(bones)

  scene.updateMatrixWorld(true)
  const meshes: THREE.SkinnedMesh[] = []
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    const from = mesh.geometry
    const count = from.attributes.position.count
    // The file stores compact integers; moving points around needs floats
    const position = new Float32Array(count * 3)
    const normal = new Float32Array(count * 3)
    const index = new Uint16Array(count * 4)
    const weight = new Float32Array(count * 4)
    const turn = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld)
    const p = v(0, 0, 0)
    for (let i = 0; i < count; i++) {
      p.fromBufferAttribute(from.attributes.position, i).applyMatrix4(mesh.matrixWorld).toArray(position, i * 3)
      index[i * 4] = boneFor(p)
      weight[i * 4] = 1
      p.fromBufferAttribute(from.attributes.normal, i).applyMatrix3(turn).normalize().toArray(normal, i * 3)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setIndex(from.index)
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
    geometry.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4))
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4))
    const skinned = new THREE.SkinnedMesh(geometry, (mesh.material as THREE.Material).clone())
    skinned.bind(skeleton, new THREE.Matrix4())
    // Its bounds are those of the standing statue
    skinned.frustumCulled = false
    meshes.push(skinned)
    root.add(skinned)
  })

  const parent = new THREE.Quaternion()
  const world = new THREE.Quaternion()
  /** Points a limb's two bones along two directions, both given in body space. */
  function aim(s: Side, first: 0 | 2, a: THREE.Vector3, b: THREE.Vector3) {
    const [j0, j1, j2] = first ? [JOINT.hip, JOINT.knee, JOINT.ankle] : [JOINT.shoulder, JOINT.elbow, JOINT.hand]
    parent.setFromUnitVectors(along(j0, j1, s), a)
    world.setFromUnitVectors(along(j1, j2, s), b)
    bones[limb(s) + first].quaternion.copy(parent)
    bones[limb(s) + first + 1].quaternion.copy(parent.invert().multiply(world))
  }

  return {
    root,
    head,
    meshes,
    /** Puts a hand at a point in body space; the elbow bends toward `pole`. */
    reach(s: Side, hand: THREE.Vector3, pole: THREE.Vector3) {
      const line = hand.clone().sub(at(JOINT.shoulder, s))
      const d = THREE.MathUtils.clamp(line.length(), Math.abs(forearm - upperArm) + 0.02, upperArm + forearm - 0.01)
      line.normalize()
      const out = pole.clone().addScaledVector(line, -pole.dot(line)).normalize()
      const cos = THREE.MathUtils.clamp((upperArm ** 2 + d ** 2 - forearm ** 2) / (2 * upperArm * d), -1, 1)
      const a = line.clone().multiplyScalar(cos).addScaledVector(out, Math.sqrt(1 - cos * cos))
      const b = line.multiplyScalar(d).addScaledVector(a, -upperArm).normalize()
      aim(s, 0, a, b)
    },
    legs(s: Side, thigh: THREE.Vector3, shin: THREE.Vector3) {
      aim(s, 2, thigh.normalize(), shin.normalize())
    },
    dispose() {
      skeleton.dispose()
      for (const m of meshes) {
        m.geometry.dispose()
        ;(m.material as THREE.Material).dispose()
      }
    },
  }
}

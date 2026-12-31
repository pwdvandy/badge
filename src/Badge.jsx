import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  DoubleSide,
  EllipseCurve,
  Euler,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  MeshStandardMaterial,
  Path,
  Quaternion,
  Shape,
  ShapeGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { CuboidCollider, Physics, RigidBody, useBeforePhysicsStep, useImpulseJoint, useRapier, useRopeJoint } from '@react-three/rapier'
import { BLACK, CARD_H, CARD_W, ICON_SIZE, makeTextures, socialAt } from './cardTexture.js'
import { drawIntro, endIntro } from './intro.js'
import { hidePreview, showPreview } from './linkPreview.js'
import { createStrap, moveStrap } from './strap.js'

const textures = await makeTextures((done) => drawIntro(0.5 + done * 0.35))
drawIntro(0.95, 800) // shaders compile next, which has no steps to follow
// Dark polished metal. It reflects a studio of its own, because the card's lights are too dark and thin for metal.
const nickel = { color: '#e6e6e6', metalness: 1, roughness: 0.34, envMap: textures.studio, envMapIntensity: 0.35, roughnessMap: textures.wear }
const metal = new MeshStandardMaterial(nickel)
// A plain round part looks still while it turns, so the clasp's collar has lighter and darker sides that turn with it.
const turningMetal = new MeshStandardMaterial({ ...nickel, map: textures.sides })
turningMetal.color.multiplyScalar(1.2) // the map only darkens, so lift the whole part back to the clasp's tone
// Three.js adds the scene's flat ambient light to metal too, which turns its dark reflections grey.
for (const m of [metal, turningMetal]) {
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>', 'radiance = vec3(0.0);\n#include <lights_fragment_maps>')
  }
}
// Cloth: the threads' relief catches the light, and sheen adds the soft fuzz of fibres.
const cloth = { roughness: 1, bumpScale: 2.5, sheen: 1, sheenRoughness: 0.6, sheenColor: '#3a3a3a', envMapIntensity: 0.2 }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

const DEPTH = 0.045
const BEVEL = 0.008
const HOLE_Y = CARD_H / 2 - 0.17
const HOLE_R = 0.09
const STRAP_W = 0.32
const STRAP_STEPS = 48
const LENGTH = 2.4 // from the strap's hidden top end down to the joint
const JOINT = 0.068 // from the ring's lowest point down to the gap between the two collars, where it all pivots
const DROP = 0.555 // from that gap down to where the card rests in the hook
const RING_TOP = 0.25 // height of the ring's straight bar above its lowest point
const FOLD_H = 0.27 // length of the sewn strap end
const FOLD = FOLD_H - 0.06 // from the ring's bar up to where the plain strap starts
const HOLE_TOP = HOLE_Y + HOLE_R
const PLAY = 0.09 // how far the card can rise in the hook before it hits the metal
const HOOK = HOLE_TOP + DROP // the joint, from the card's centre
const REACH = LENGTH + DROP - 0.03 // how far the card's hole can be dragged from the anchor
const NECK = JOINT + RING_TOP + FOLD // from the joint up to where the plain strap starts
const STRAP_LENGTH = LENGTH - NECK
const SLACK = 1.01 // the drawn strap is this much longer than the rope, so it can curve a little in a swing
const UP = new Vector3(0, 1, 0)
const HALF_TURN = new Quaternion(0, 1, 0, 0)
const TAP_PX = 8
const GRAVITY = 40
const HOOK_FRICTION = 0.9 // share of the clasp's own rocking that is lost each physics step
const STEP = 1 / 60 // seconds per physics step
const CAMERA_Z = 13
const VIEW_H = 5.172 // how much of the scene fits in the window's height
const LIFT = 4.4 // how far above its resting place everything starts, enough to hide the card
const THROW_STEPS = 5 // a throw is as fast as the card was over this many physics steps, so a short stall before letting go doesn't stop it
const FADE = 120 // ms to fade out, and in again, when a flip can't spin
const MAX_SPEED = 10 // of a card that was let go, enough to swing it a little over one unit higher

function roundedRect(w, h, r) {
  const target = new Shape()
  const x = -w / 2
  const y = -h / 2
  target.moveTo(x + r, y)
  target.lineTo(x + w - r, y)
  target.absarc(x + w - r, y + r, r, -Math.PI / 2, 0)
  target.lineTo(x + w, y + h - r)
  target.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2)
  target.lineTo(x + r, y + h)
  target.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI)
  target.lineTo(x, y + r)
  target.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5)
  return target
}

function cardShape(inset = 0) {
  const shape = roundedRect(CARD_W - 2 * inset, CARD_H - 2 * inset, 0.1 - inset)
  shape.holes.push(new Path().absarc(0, HOLE_Y, HOLE_R + inset, 0, Math.PI * 2))
  return shape
}

// A slab of the given thickness, centred on z = 0, bevelled inwards so its outline stays exact.
function slab(shape, thickness, bevel = BEVEL) {
  const depth = thickness - 2 * bevel
  return new ExtrudeGeometry(shape, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 5,
    curveSegments: 24,
  }).translate(0, 0, -depth / 2)
}

function cardGeometry() {
  const face = new ShapeGeometry(cardShape(BEVEL), 24)
  const { position, uv } = face.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / CARD_W + 0.5, position.getY(i) / CARD_H + 0.5)
  }
  return {
    face,
    layer: slab(cardShape(), DEPTH * 0.36),
    core: slab(cardShape(0.006), DEPTH * 0.3, 0.002),
    ring: ringGeometry(),
    fold: foldGeometry(),
    ...claspGeometry(),
  }
}

// Strap end wrapped around the ring's bar: a teardrop profile pushed out to the strap's width.
function foldGeometry() {
  const w = STRAP_W + 0.008
  const profile = new Shape()
  profile.moveTo(-0.014, FOLD_H)
  profile.bezierCurveTo(-0.016, 0.12, -0.044, 0.08, -0.044, 0.035)
  profile.absarc(0, 0.035, 0.044, Math.PI, Math.PI * 2)
  profile.bezierCurveTo(0.044, 0.08, 0.016, 0.12, 0.014, FOLD_H)
  profile.closePath()
  const g = new ExtrudeGeometry(profile, {
    depth: w - 0.016,
    bevelSize: 0.006,
    bevelThickness: 0.008,
    bevelOffset: -0.006,
    bevelSegments: 3,
    curveSegments: 24,
  })
    .translate(0, 0, -w / 2 + 0.008)
    .rotateY(Math.PI / 2)
  const { position, uv } = g.attributes
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / FOLD_H)
  return toCreasedNormals(g, 0.7)
}

// D-ring: straight bar on top for the strap, half ellipse below. Its lowest point is the origin.
// It is cast in one piece with the upper collar, so its wire thickens where the two meet.
function ringGeometry() {
  const [rx, corner] = [STRAP_W / 2 + 0.055, 0.05]
  const arc = (cx, cy, ax, ay, from, to, n) => new EllipseCurve(cx, cy, ax, ay, from, to).getPoints(n)
  const points = [
    ...arc(0, 0.17, rx, 0.17, Math.PI, Math.PI * 2, 24),
    ...arc(rx - corner, RING_TOP - corner, corner, corner, 0, Math.PI / 2, 6),
    ...arc(corner - rx, RING_TOP - corner, corner, corner, Math.PI / 2, Math.PI, 6),
  ].map((p) => new Vector3(p.x, p.y, 0))
  const curve = new CatmullRomCurve3(points, true)
  const [along, around] = [200, 24]
  const g = new TubeGeometry(curve, along, 0.024, around, true)
  const { position } = g.attributes
  const v = new Vector3()
  for (let i = 0; i <= along; i++) {
    const c = curve.getPointAt((i % along) / along)
    const t = c.y < 0.1 ? Math.max(0, 1 - Math.abs(c.x) / 0.13) : 0
    for (let j = 0; j <= around; j++) {
      const k = i * (around + 1) + j
      v.fromBufferAttribute(position, k)
        .sub(c)
        .multiplyScalar(1 + 0.7 * t * t)
        .add(c)
      position.setXYZ(k, v.x, v.y, v.z)
    }
  }
  return g
}

// Cast metal: a silhouette with fully rounded edges and dead flat faces. Normals come from the bevel's
// own circle, because averaged ones smear the reflections across the flat parts.
function cast(shape, thickness, bevel) {
  const flat = thickness / 2 - bevel
  const g = toCreasedNormals(
    new ExtrudeGeometry(shape, {
      depth: 2 * flat,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: 12,
      curveSegments: 48,
    }).translate(0, 0, -flat),
    0.7,
  )
  const { position, normal } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i)
    const nz = Math.min(1, Math.max(0, (Math.abs(z) - flat) / bevel))
    const [x, y] = [normal.getX(i), normal.getY(i)]
    const k = Math.sqrt(1 - nz * nz) / (Math.hypot(x, y) || 1)
    normal.setXYZ(i, x * k, y * k, Math.sign(z) * nz)
  }
  return g
}

// A turned part: straight sides, rounded rims. Runs from y0 up to y1.
function turned(radius, y0, y1, rim) {
  const arc = (cy, from) => new EllipseCurve(radius - rim, cy, rim, rim, from, from + Math.PI / 2).getPoints(10)
  return new LatheGeometry([new Vector2(0, y0), ...arc(y0 + rim, -Math.PI / 2), ...arc(y1 - rim, 0), new Vector2(0, y1)], 64)
}

// Lanyard trigger clasp, modelled on the common zinc-cast kind. The joint is the origin, the hook's bed is at -DROP.
function claspGeometry() {
  const at = (points) => points.map(([x, y]) => new Vector2(x, y))
  const [outer, inner] = [0.139, 0.071] // hook radii
  const cy = inner - DROP // hook centre

  // Flat tapered shield that runs into a round hook, open on the left where the gate sits
  const body = new Shape()
  body.moveTo(-0.06, -0.08)
  body.lineTo(0.06, -0.08)
  body.splineThru(
    at([
      [0.068, -0.17],
      [0.09, -0.27],
      [0.122, -0.38],
      [outer, cy],
    ]),
  )
  body.absarc(0, cy, outer, 0, 0.12 - Math.PI, true)
  body.absarc(0, cy, inner, 0.3 - Math.PI, 0, false)
  body.splineThru(
    at([
      [0.064, -0.43],
      [0.04, -0.388],
      [0, -0.358],
      [-0.045, -0.338],
    ]),
  )
  body.lineTo(-0.102, -0.3)
  body.splineThru(
    at([
      [-0.086, -0.24],
      [-0.068, -0.16],
      [-0.06, -0.08],
    ]),
  )

  // Spring gate between the shield and the hook's tip
  const gate = new Shape()
  gate.moveTo(-0.098, -0.309)
  gate.lineTo(-0.044, -0.345)
  gate.splineThru(
    at([
      [-0.064, -0.4],
      [-0.073, -0.45],
      [-0.074, -0.508],
    ]),
  )
  gate.lineTo(-0.134, -0.494)
  gate.splineThru(
    at([
      [-0.132, -0.44],
      [-0.12, -0.375],
      [-0.098, -0.309],
    ]),
  )

  // Thumb lever, from the rivet outwards: a slim tab, slightly wider at its round end
  const lever = new Shape()
  lever.moveTo(0.02, -0.026)
  lever.lineTo(0.148, -0.033)
  lever.absarc(0.148, 0, 0.033, -Math.PI / 2, Math.PI / 2)
  lever.lineTo(0.02, 0.026)
  lever.closePath()

  // Eyelet rivet: a raised rim around a dished centre
  const eyelet = new LatheGeometry(
    at([
      [0.038, 0],
      [0.038, 0.005],
      [0.035, 0.01],
      [0.029, 0.012],
      [0.023, 0.01],
      [0.019, 0.004],
      [0.017, -0.004],
      [0, -0.004],
    ]).reverse(),
    48,
  ).rotateX(Math.PI / 2)

  return {
    boss: turned(0.064, 0.013 - JOINT, 0.05, 0.012),
    pin: turned(0.042, 0.04, 0.098, 0.012),
    collar: turned(0.066, -0.098, -0.013, 0.012),
    body: cast(body, 0.082, 0.029),
    gate: cast(gate, 0.066, 0.023),
    lever: cast(lever, 0.036, 0.017),
    eyelet,
  }
}

function strapGeometry() {
  const n = STRAP_STEPS + 1
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 6), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n * 6), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(n * 4), 2))
  const index = []
  for (let i = 0; i < STRAP_STEPS; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2)
  g.setIndex(index)
  return g
}

function openLink(url) {
  if (/^https?:/.test(url)) window.open(url, '_blank', 'noopener')
  else location.href = url // mailto:, tel:
}

function Badge() {
  const anchor = useRef(),
    card = useRef(),
    clasp = useRef()
  // Drawn objects. Unlike the bodies, these are interpolated between physics steps.
  const top = useRef(),
    hookEnd = useRef()
  const ringEnd = useRef(),
    strapEnd = useRef(),
    cardView = useRef()
  const [grab, setGrab] = useState(null) // grabbed point in the card's own space while dragging
  const press = useRef(null) // the one pointer that holds the card, others are ignored
  const glow = useRef(),
    glowView = useRef() // material and mesh of the light on a pressed link
  const trail = useRef([]) // where the card was in the last few steps of a drag
  const thrown = useRef(null) // speed to let the card go with
  const fading = useRef() // timer of a flip that fades
  const flipped = useRef(false)
  const touched = useRef(false)
  const reach = useRef(REACH) // eases down to REACH, because a hanging card stretches the strap a little further
  // The holding pointer now, in the last frame and in this one, and how far the physics is behind this frame
  const [aim] = useState(() => ({ now: new Vector2(), from: new Vector2(), to: new Vector2(), at: new Vector2(), delta: STEP, behind: 0 }))
  const fall = useRef(0) // speed of the strap's top end on its way back down
  const geo = useMemo(cardGeometry, [])
  const strapGeo = useMemo(strapGeometry, [])
  const strap = useMemo(() => createStrap(STRAP_LENGTH * SLACK), [])
  const size = useThree((s) => s.size)
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)

  // Phones zoom in until the card fills 90% of the width, or less on short ones so the clasp still fits.
  const phone = size.width < 768 && size.width < size.height
  const height = phone ? Math.min(VIEW_H, Math.max(4.5, (CARD_W / 0.9) * (size.height / size.width))) : VIEW_H
  useLayoutEffect(() => {
    camera.fov = 2 * Math.atan(height / 2 / CAMERA_Z) * (180 / Math.PI)
    camera.updateProjectionMatrix()
  }, [camera, height])

  // The closer the view, the more of the strap hides above the window, which keeps the card near the middle
  const anchorY = height / 2 + 1.15 + (VIEW_H - height) * 0.8
  const [startY] = useState(anchorY) // the bodies' first position must not change when the window resizes

  const curve = useMemo(() => new CatmullRomCurve3(strap.points), [strap])
  const widths = useMemo(() => new CatmullRomCurve3(strap.wide), [strap])
  // What the strap has to stay in front of, padded by half its width
  const boxes = useMemo(
    () =>
      [
        { x: CARD_W / 2 + STRAP_W / 2, y0: -CARD_H / 2, y1: CARD_H / 2 + 0.05, z: DEPTH / 2 + 0.03 },
        { x: 0.2 + STRAP_W / 2, y0: -DROP, y1: NECK, z: 0.16, clasp: true },
      ].map((box) => ({ ...box, inverse: new Matrix4() })),
    [],
  )
  const tmp = useMemo(
    () => ({
      v: new Vector3(),
      end: new Vector3(),
      hook: new Vector3(),
      axis: new Vector3(),
      fold: new Vector3(),
      prev: new Vector3(),
      tan: new Vector3(),
      start: new Vector3(),
      side: new Vector3(),
      wide: new Vector3(),
      q: new Quaternion(),
      turn: new Quaternion(),
      euler: new Euler(),
    }),
    [],
  )

  // One rope holds the card. The strap that is drawn is simulated on its own, between the rope's two ends.
  useRopeJoint(anchor, clasp, [[0, 0, 0], [0, NECK, 0], STRAP_LENGTH])
  // The card rocks on the clasp but always turns with it, so the hook never cuts through the card.
  // It also slides up and down inside the hook, so a lifted card moves alone until it hits the metal.
  const { rapier, isPaused } = useRapier()
  const { LinY, LinZ, AngX, AngY } = rapier.JointAxesMask
  const hinge = useImpulseJoint(
    clasp,
    card,
    rapier.JointData.generic(
      { x: 0, y: -DROP, z: 0 },
      { x: 0, y: HOLE_TOP, z: 0 },
      { x: 0, y: 1, z: 0 }, // the joint's own x axis points up
      LinY | LinZ | AngX | AngY,
    ),
  )
  useEffect(() => {
    // Rapier's JS API has no limits for this kind of joint, so set them on the raw one. 0 is LinX, 5 is AngZ.
    const { rawSet, handle } = hinge.current
    rawSet.jointSetLimits(handle, 0, 0, PLAY)
    rawSet.jointSetLimits(handle, 5, -0.5, 0.5)
  }) // on every render, because a hot reload rebuilds the joint without its limits and the card would fall off

  const drag = () => {
    const { v, hook, q, turn, euler } = tmp
    trail.current.push(card.current.translation())
    if (trail.current.length > THROW_STEPS) trail.current.shift()
    // A frame can run no physics step, or two. Each step follows the pointer to where it was at the step's own time.
    // Going all the way in the first step would stop the card dead in the second, and that shakes the clasp.
    const t = Math.min(1, Math.max(0, 1 - aim.behind / aim.delta))
    const { x, y } = aim.at.lerpVectors(aim.from, aim.to, t)
    // Pointer ray to the z = 0 plane, then keep the card within the strap's reach.
    v.set(x, y, 0.5).unproject(camera).sub(camera.position)
    v.multiplyScalar(-camera.position.z / v.z).add(camera.position)
    // A held card leans towards the strap, which also keeps the clasp clear of its top edge.
    q.copy(card.current.rotation())
    hook.set(0, HOLE_TOP, 0).applyQuaternion(q).add(card.current.translation())
    const lean = Math.atan2(hook.x, anchor.current.translation().y - hook.y) * 0.75
    turn.setFromEuler(euler.set(0, flipped.current ? Math.PI : 0, lean, 'ZYX'))
    q.slerp(turn, 1 - Math.exp(-10 * STEP))
    card.current.setNextKinematicRotation(q)
    v.sub(hook.copy(grab).applyQuaternion(q))
    hook.set(0, HOLE_TOP, 0).applyQuaternion(q)
    v.add(hook)
    v.y -= anchorY
    reach.current += (REACH - reach.current) * (1 - Math.exp(-6 * STEP))
    v.clampLength(0, reach.current)
    v.y += anchorY
    card.current.setNextKinematicTranslation(v.sub(hook))
  }

  useBeforePhysicsStep(() => {
    aim.behind -= STEP
    if (!anchor.current || !card.current || !clasp.current) return
    if (grab) drag()
    else if (thrown.current && card.current.isDynamic()) {
      card.current.setLinvel(thrown.current, true)
      thrown.current = null
    }
    // Friction where the hook holds the card. Without it the light clasp rattles between the two after a drop.
    clasp.current.setAngvel(tmp.v.copy(clasp.current.angvel()).lerp(card.current.angvel(), HOOK_FRICTION), true)
    // Raise the strap's hidden top end when the card is lifted. A slack strap would fold down through the clasp and card.
    // While dragged, look at where the card is about to be. A frame late, the strap would stretch on fast moves.
    const centre = grab ? card.current.nextTranslation() : card.current.translation()
    const turn = tmp.turn.copy(grab ? card.current.nextRotation() : card.current.rotation())
    const end = tmp.end.set(0, HOLE_TOP, 0).applyQuaternion(turn).add(centre)
    // The strap holds the clasp, not the card, so leave out the part of the lift that only closes the gap in the hook.
    // A held card may use nearly all of it. If the strap rose sooner, it would pull the clasp up before the card touches it.
    // With no strap to hang from at the very end, the clasp would balance on the card and never stop trembling.
    const bed = tmp.v.set(0, -DROP, 0).applyQuaternion(tmp.q.copy(clasp.current.rotation())).add(clasp.current.translation())
    end.y -= grab ? PLAY - 0.015 : Math.min(PLAY, Math.max(0, end.y - bed.y))
    const taut = end.y + Math.sqrt(Math.max(0, (REACH + 0.025) ** 2 - end.x ** 2 - end.z ** 2))
    const y = anchor.current.translation().y
    // Once the card is let go and no longer rising, the top end falls freely too.
    // If it only followed the card down, the taut strap would lower the card slowly.
    // Before the first touch it only falls, because the opening swing starts slack on purpose.
    const climb = card.current.linvel().y
    const rising = grab || (touched.current && climb > 1)
    fall.current = rising ? 0 : Math.min(MAX_SPEED, fall.current + GRAVITY * STEP)
    // It must not fall faster than the card, or the strap goes slack and snaps tight at the bottom.
    const level = touched.current ? taut + climb * STEP - 0.01 : -Infinity
    const lifted = rising ? taut : Math.max(y - fall.current * STEP, Math.min(y, level))
    const target = Math.max(anchorY, lifted)
    anchor.current.setNextKinematicTranslation({ x: 0, y: target < y ? target : y + (target - y) * 0.25, z: 0 })
    if (grab) return
    // The strap's top end follows the card up, so it can't stop a hard throw.
    const velocity = tmp.end.copy(card.current.linvel())
    if (velocity.length() > MAX_SPEED) card.current.setLinvel(velocity.setLength(MAX_SPEED), true)
    // Twist the card back towards its front, or its back once flipped.
    const q = card.current.rotation()
    const yaw = 2 * (q.w * q.y + q.x * q.z)
    const w = card.current.angvel()
    card.current.setAngvel({ x: w.x, y: w.y - yaw * (flipped.current ? -0.3 : 0.3), z: w.z }, true)
  })

  // Runs before the physics (priority -50). `behind` copies the physics' own private count of the time it has yet to step.
  useFrame((_, delta) => {
    aim.from.copy(aim.to)
    aim.to.copy(aim.now)
    aim.delta = delta
    if (!isPaused) aim.behind += Math.min(delta, 0.5)
  }, -100)

  useFrame((_, delta) => {
    if (!card.current) return
    if (!press.current?.link || press.current.dragging) glow.current.opacity *= Math.exp(-12 * delta)
    const { v, end: topEnd, start, side, wide, axis, fold, prev, tan, q } = tmp
    top.current.getWorldPosition(topEnd)

    const ring = ringEnd.current
    hookEnd.current.getWorldPosition(ring.position)
    // A true swivel: both collars stay on one axis and the lower part only twists around the pin.
    // The shortest turn from upright to that axis is the clasp's tilt without its twist.
    axis.copy(UP).applyQuaternion(hookEnd.current.getWorldQuaternion(q))
    ring.quaternion.setFromUnitVectors(UP, axis)
    // The fabric tilts on the ring's bar to follow the strap. Easing it stops a slack strap snapping it around.
    start.copy(ring.position).addScaledVector(axis, JOINT + RING_TOP)
    const roll = Math.atan2(-axis.x, axis.y)
    const bend = Math.atan2(start.x - strap.points[4].x, strap.points[4].y - start.y) - roll
    const tilt = Math.max(-0.35, Math.min(0.35, Math.atan2(Math.sin(bend), Math.cos(bend))))
    const end = strapEnd.current.rotation
    end.z += (tilt - end.z) * (1 - Math.exp(-18 * delta))
    fold.set(-Math.sin(roll + end.z), Math.cos(roll + end.z), 0)
    start.addScaledVector(fold, FOLD)
    side.set(fold.y, -fold.x, 0)
    ring.updateMatrixWorld()
    cardView.current.updateWorldMatrix(true, false)
    ;[cardView.current, ring].forEach((o, i) => {
      boxes[i].matrix = o.matrixWorld
      boxes[i].inverse.copy(o.matrixWorld).invert()
    })
    if (delta > 0) moveStrap(strap, Math.min(delta, 1 / 30), start, fold, side, topEnd, boxes)

    // The clasp swivels, so spinning the card never twists the strap
    const { position, normal, uv } = strapGeo.attributes
    let length = 0
    for (let i = 0; i <= STRAP_STEPS; i++) {
      const t = i / STRAP_STEPS
      curve.getPoint(t, v)
      curve.getTangent(t, tan)
      widths.getPoint(t, wide)
      wide.addScaledVector(tan, -wide.dot(tan)).normalize()
      if (i) length += v.distanceTo(prev)
      prev.copy(v)
      tan.crossVectors(wide, tan)
      wide.multiplyScalar(STRAP_W / 2)
      position.setXYZ(2 * i, v.x - wide.x, v.y - wide.y, v.z - wide.z)
      position.setXYZ(2 * i + 1, v.x + wide.x, v.y + wide.y, v.z + wide.z)
      normal.setXYZ(2 * i, tan.x, tan.y, tan.z)
      normal.setXYZ(2 * i + 1, tan.x, tan.y, tan.z)
      // Texture follows real length (it is 4 times as long as wide), so the print never stretches.
      const u = -length / (STRAP_W * 4)
      uv.setXY(2 * i, u, 0)
      uv.setXY(2 * i + 1, u, 1)
    }
    position.needsUpdate = normal.needsUpdate = uv.needsUpdate = true
  })

  const cursor = (c) => {
    gl.domElement.style.cursor = c
  }
  const linkAt = (e) => {
    const p = e.eventObject.worldToLocal(e.point.clone())
    return p.z > 0 ? socialAt(p.x, p.y) : undefined
  }

  const onPointerDown = (e) => {
    if (e.button) return
    e.stopPropagation()
    if (press.current) return
    e.target.setPointerCapture(e.pointerId)
    const link = linkAt(e)
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, link }
    if (link) {
      glowView.current.position.set(link.x, link.y, DEPTH / 2 + 0.004)
      glow.current.opacity = 0.25
    }
    hidePreview()
    cursor('grabbing')
  }
  const onPointerMove = (e) => {
    const p = press.current
    if (!p) {
      const link = linkAt(e)
      if (link) showPreview(link, e)
      else hidePreview()
      return cursor(link ? 'pointer' : 'grab')
    }
    if (p.id !== e.pointerId) return
    aim.now.copy(e.pointer)
    // Pick the card up only once the pointer has really moved, so a tap leaves it hanging where it is.
    if (p.dragging || Math.hypot(e.clientX - p.x, e.clientY - p.y) <= TAP_PX) return
    p.dragging = touched.current = true
    trail.current = []
    thrown.current = null
    aim.to.copy(e.pointer) // so the first step doesn't aim at where the pointer was before the pick-up
    const centre = card.current.translation()
    const turn = tmp.turn.copy(card.current.rotation())
    const hole = new Vector3(0, HOLE_TOP, 0).applyQuaternion(turn).add(centre)
    reach.current = Math.max(REACH, hole.distanceTo(tmp.v.set(0, anchorY, 0)))
    // Hold it by the point under the pointer now. While captured, e.point is still the one from the press.
    const { origin, direction } = e.ray
    const point = e.ray.at(-origin.z / direction.z, new Vector3()).sub(centre)
    point.z = 0
    setGrab(point.applyQuaternion(turn.invert()))
  }
  const release = () => {
    const [first] = trail.current
    if (press.current.dragging && first) {
      thrown.current = new Vector3()
      if (!calm)
        thrown.current
          .copy(card.current.translation())
          .sub(first)
          .divideScalar(trail.current.length * STEP)
    }
    press.current = null
    setGrab(null)
    cursor('grab')
  }
  // Also when the browser takes the touch away, which React Three Fiber doesn't tell the card about
  useEffect(() => {
    const onLost = (e) => {
      if (press.current?.id === e.pointerId) release()
    }
    gl.domElement.addEventListener('lostpointercapture', onLost)
    return () => gl.domElement.removeEventListener('lostpointercapture', onLost)
  }, [gl])

  // Reduced motion: fade out, turn the card while it can't be seen, fade back in. Another tap on the way just changes the side.
  const fadeFlip = () => {
    const { style } = gl.domElement
    style.transition = `opacity ${FADE}ms`
    style.opacity = 0
    clearTimeout(fading.current)
    fading.current = setTimeout(() => {
      const { x, y, z, w } = card.current.rotation()
      const front = w * w + z * z > x * x + y * y
      if (front === flipped.current) {
        // The clasp turns with the card, around the same axis, so the joint between them stays as it was
        for (const body of [card.current, clasp.current]) {
          body.setRotation(tmp.q.copy(body.rotation()).multiply(HALF_TURN), true)
        }
      }
      style.opacity = 1
    }, FADE)
  }
  const onPointerUp = (e) => {
    const p = press.current
    if (p?.id !== e.pointerId) return
    e.target.releasePointerCapture(e.pointerId)
    release()
    if (p.dragging) return
    if (p.link) return openLink(p.link.url)
    flipped.current = !flipped.current
    if (calm) return fadeFlip()
    card.current.setAngvel({ x: 0, y: 5, z: 0 }, true)
  }

  // Normal start: dropped in from above, off to one side, tilted and half turned. Reduced motion: already hanging.
  const startTop = calm ? startY : startY + LIFT
  const [hx, hy] = calm ? [0, startTop - LENGTH] : [1.05, startTop - 0.9]
  // Turned around its own axis first, then tilted, so it swings side to side and not back and forth.
  // Made once, because a new object on every render would snap the card back to this pose each time it is picked up.
  const [pose] = useState(() => (calm ? new Quaternion() : new Quaternion().setFromEuler(new Euler(0, -2.7, 0.3, 'ZYX'))))
  const [cx, cy, cz] = new Vector3(0, -HOOK, 0).applyQuaternion(pose)
  const link = { colliders: false, canSleep: false, linearDamping: 2, angularDamping: 4 }

  return (
    <>
      <RigidBody ref={anchor} type="kinematicPosition" colliders={false} position={[0, startTop, 0]}>
        <group ref={top} />
      </RigidBody>
      <RigidBody
        ref={card}
        {...link}
        linearDamping={calm ? 6 : 0.6} // reduced motion: it returns to rest without swinging past it
        angularDamping={calm ? 9 : 2}
        type={grab ? 'kinematicPosition' : 'dynamic'}
        position={[hx + cx, hy + cy, cz]}
        quaternion={pose}
      >
        <CuboidCollider args={[CARD_W / 2, CARD_H / 2, DEPTH / 2]} sensor />
        <group
          ref={cardView}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerMove={onPointerMove}
          onPointerOut={() => {
            hidePreview()
            if (!press.current) cursor('')
          }}
        >
          {/* Two matte layers around a core, barely lighter than the faces for a faint outline.
              Only the flat faces catch the pointer: testing every triangle on each move makes dragging lag on phones. */}
          <mesh geometry={geo.core} raycast={() => null}>
            <meshLambertMaterial color={BLACK} />
          </mesh>
          {[1, -1].map((side) => (
            <group key={side} rotation-y={side === 1 ? 0 : Math.PI}>
              <mesh geometry={geo.layer} position-z={DEPTH * 0.32} raycast={() => null}>
                <meshLambertMaterial color="#262626" />
              </mesh>
              <mesh geometry={geo.face} position-z={DEPTH / 2 + 0.002}>
                <meshPhysicalMaterial
                  map={side === 1 ? textures.front : textures.back}
                  roughness={0.6}
                  specularIntensity={0}
                  clearcoat={0.3} // any stronger and the reflections turn the black grey
                  clearcoatRoughness={0.12}
                />
              </mesh>
            </group>
          ))}
          {/* Always drawn, so its shader is ready before the first press */}
          <mesh ref={glowView} raycast={() => null}>
            <circleGeometry args={[ICON_SIZE, 48]} />
            <meshBasicMaterial ref={glow} transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      </RigidBody>

      <RigidBody ref={clasp} {...link} position={[hx, hy, 0]} quaternion={pose}>
        <CuboidCollider args={[0.1, DROP / 2, 0.08]} position={[0, -DROP / 2, 0]} density={12} sensor />
        <group ref={hookEnd} />
        {/* Turned side on so the hook can pass through the hole */}
        <group rotation-y={0.78}>
          <mesh geometry={geo.collar} material={turningMetal} />
          <mesh geometry={geo.body} material={metal} />
          <mesh geometry={geo.gate} material={metal} />
          <mesh geometry={geo.lever} position-y={-0.222} rotation-z={0.12} material={metal} />
          {[0, Math.PI].map((turn) => (
            <group key={turn} position-y={-0.222} rotation-y={turn}>
              <mesh geometry={geo.eyelet} position-z={0.041} material={metal} />
              <mesh position-z={0.0425}>
                <circleGeometry args={[0.016, 32]} />
                <meshBasicMaterial color="#000000" />
              </mesh>
            </group>
          ))}
        </group>
      </RigidBody>

      {/* Everything above the joint: strap end, ring and upper collar. It never spins. */}
      <group ref={ringEnd}>
        <mesh material={metal}>
          <cylinderGeometry args={[0.027, 0.027, 0.06, 48]} />
        </mesh>
        <group position-y={JOINT}>
          <mesh geometry={geo.boss} material={metal} />
          <mesh geometry={geo.pin} material={metal} />
          <mesh geometry={geo.ring} material={metal} />
          <group ref={strapEnd} position-y={RING_TOP}>
            <mesh geometry={geo.fold} position-y={-0.035}>
              <meshPhysicalMaterial {...cloth} map={textures.fold} bumpMap={textures.foldRelief} />
            </mesh>
          </group>
        </group>
      </group>

      <mesh geometry={strapGeo} frustumCulled={false} raycast={() => null}>
        <meshPhysicalMaterial {...cloth} map={textures.strap} bumpMap={textures.strapRelief} side={DoubleSide} />
      </mesh>
    </>
  )
}

// The first frames are slow while shaders compile and textures upload. Physics would skip ahead through them
// and lose the entrance, so it waits for a few smooth frames, or two seconds on a slow device.
function Warmup({ onReady }) {
  const smooth = useRef(0)
  const waited = useRef(0)
  useFrame(({ scene }, delta) => {
    // Draw the parts that are still off screen too, so they are ready before they drop in
    scene.traverse((o) => {
      o.frustumCulled = false
    })
    smooth.current = delta < 0.04 ? smooth.current + 1 : 0
    waited.current += delta
    if (smooth.current >= 5 || waited.current > 2) onReady()
  })
  return null
}

export default function Scene() {
  const [ready, setReady] = useState(false)
  const [dropping, setDropping] = useState(false)
  const onReady = () => {
    setReady(true)
    endIntro().then(() => setDropping(true))
  }
  return (
    <Canvas flat dpr={[1, 2]} camera={{ position: [0, 0, CAMERA_Z], near: 1, far: 40 }} aria-hidden="true">
      {/* One soft light from the upper left that fades out towards the card's far corner */}
      <ambientLight intensity={0.15} />
      <spotLight position={[-4, 6, 8]} angle={0.23} penumbra={1} decay={0} intensity={3.6} />
      <Physics gravity={[0, -GRAVITY, 0]} timeStep={STEP} interpolate updatePriority={-50} paused={!dropping}>
        <Badge />
      </Physics>
      {!ready && <Warmup onReady={onReady} />}
      {/* Diagonal strips slide across the gloss as the card swings */}
      <Environment resolution={512} frames={1} environmentIntensity={0.25}>
        <color attach="background" args={['#0d0d0d']} />
        <Lightformer intensity={2} position={[0, -1, 5]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.12, 1]} />
        <Lightformer intensity={3} position={[-1, -1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={3} position={[1, 1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={5} position={[-10, 0, 14]} rotation={[0, Math.PI / 2, Math.PI / 3]} scale={[100, 10, 1]} />
      </Environment>
    </Canvas>
  )
}

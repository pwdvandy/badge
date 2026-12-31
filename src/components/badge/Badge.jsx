import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CatmullRomCurve3, Euler, Matrix4, Quaternion, Vector2, Vector3 } from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { CuboidCollider, RigidBody, useBeforePhysicsStep, useImpulseJoint, useRapier, useRopeJoint } from '@react-three/rapier'
import { hidePreview, showPreview } from '../../page/linkPreview.js'
import { CARD_H, CARD_W, socialAt } from '../../textures/cardLayout.js'
import CardModel from './CardModel.jsx'
import ClaspModel from './ClaspModel.jsx'
import {
  BEFORE_PHYSICS_PRIORITY,
  CAMERA_Z,
  DEPTH,
  JOINT_TO_HOOK_BED,
  RING_BAR_TO_STRAP,
  GRAVITY,
  HOLE_TOP,
  CARD_CENTRE_TO_JOINT,
  RING_TO_JOINT,
  ANCHOR_TO_JOINT,
  JOINT_TO_STRAP,
  HOOK_PLAY,
  ANCHOR_REACH,
  RING_BAR_HEIGHT,
  STEP,
  STRAP_LENGTH,
  STRAP_W,
} from './constants.js'
import { strapGeometry, writeStrapVertices } from './geometry/strap.js'
import RingModel from './RingModel.jsx'
import { createStrap, moveStrap } from './strapPhysics.js'
import StrapModel from './StrapModel.jsx'

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

const STRAP_SLACK_RATIO = 1.01
const UP = new Vector3(0, 1, 0)
const HALF_TURN = new Quaternion(0, 1, 0, 0)
const TAP_PX = 8
const HOOK_FRICTION = 0.9
const VISIBLE_HEIGHT = 5.172
const DROP_HEIGHT = 4.4
const THROW_STEPS = 5
const FADE_MS = 120
const MAX_SPEED = 10

function openLink(url) {
  if (/^https?:/.test(url)) window.open(url, '_blank', 'noopener')
  else location.href = url
}

export default function Badge() {
  const anchor = useRef()
  const card = useRef()
  const clasp = useRef()
  const top = useRef()
  const hookEnd = useRef()
  const ringEnd = useRef()
  const strapEnd = useRef()
  const cardView = useRef()
  const [grab, setGrab] = useState(null)
  const heldPointer = useRef(null)
  const glow = useRef()
  const glowView = useRef()
  const recentPositions = useRef([])
  const releaseVelocity = useRef(null)
  const fadeTimer = useRef()
  const flipped = useRef(false)
  const touched = useRef(false)
  const currentReach = useRef(ANCHOR_REACH)
  const [aim] = useState(() => ({ now: new Vector2(), from: new Vector2(), to: new Vector2(), at: new Vector2(), delta: STEP, behind: 0 }))
  const anchorFallSpeed = useRef(0)
  const strapGeo = useMemo(strapGeometry, [])
  const strap = useMemo(() => createStrap(STRAP_LENGTH * STRAP_SLACK_RATIO), [])
  const size = useThree((s) => s.size)
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)

  const phone = size.width < 768 && size.width < size.height
  const height = phone ? Math.min(VISIBLE_HEIGHT, Math.max(4.5, (CARD_W / 0.9) * (size.height / size.width))) : VISIBLE_HEIGHT
  useLayoutEffect(() => {
    camera.fov = 2 * Math.atan(height / 2 / CAMERA_Z) * (180 / Math.PI)
    camera.updateProjectionMatrix()
  }, [camera, height])

  const anchorY = height / 2 + 1.15 + (VISIBLE_HEIGHT - height) * 0.8
  const [startY] = useState(anchorY)

  const curve = useMemo(() => new CatmullRomCurve3(strap.points), [strap])
  const widths = useMemo(() => new CatmullRomCurve3(strap.wide), [strap])
  const boxes = useMemo(
    () =>
      [
        { x: CARD_W / 2 + STRAP_W / 2, y0: -CARD_H / 2, y1: CARD_H / 2 + 0.05, z: DEPTH / 2 + 0.03 },
        { x: 0.2 + STRAP_W / 2, y0: -JOINT_TO_HOOK_BED, y1: JOINT_TO_STRAP, z: 0.16, skipFirstPoint: true },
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
      start: new Vector3(),
      side: new Vector3(),
      q: new Quaternion(),
      turn: new Quaternion(),
      euler: new Euler(),
    }),
    [],
  )

  useRopeJoint(anchor, clasp, [[0, 0, 0], [0, JOINT_TO_STRAP, 0], STRAP_LENGTH])
  const { rapier, isPaused } = useRapier()
  const { LinY, LinZ, AngX, AngY } = rapier.JointAxesMask
  const hinge = useImpulseJoint(clasp, card, rapier.JointData.generic({ x: 0, y: -JOINT_TO_HOOK_BED, z: 0 }, { x: 0, y: HOLE_TOP, z: 0 }, { x: 0, y: 1, z: 0 }, LinY | LinZ | AngX | AngY))
  useEffect(() => {
    // Rapier's JS API has no limits for this kind of joint, so set them on the raw one. 0 is LinX, 5 is AngZ.
    const { rawSet, handle } = hinge.current
    rawSet.jointSetLimits(handle, 0, 0, HOOK_PLAY)
    rawSet.jointSetLimits(handle, 5, -0.5, 0.5)
  })

  const drag = () => {
    const { v, hook, q, turn, euler } = tmp
    recentPositions.current.push(card.current.translation())
    if (recentPositions.current.length > THROW_STEPS) recentPositions.current.shift()
    const t = Math.min(1, Math.max(0, 1 - aim.behind / aim.delta))
    const { x, y } = aim.at.lerpVectors(aim.from, aim.to, t)
    v.set(x, y, 0.5).unproject(camera).sub(camera.position)
    v.multiplyScalar(-camera.position.z / v.z).add(camera.position)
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
    currentReach.current += (ANCHOR_REACH - currentReach.current) * (1 - Math.exp(-6 * STEP))
    v.clampLength(0, currentReach.current)
    v.y += anchorY
    card.current.setNextKinematicTranslation(v.sub(hook))
  }

  useBeforePhysicsStep(() => {
    aim.behind -= STEP
    if (!anchor.current || !card.current || !clasp.current) return
    if (grab) drag()
    else if (releaseVelocity.current && card.current.isDynamic()) {
      card.current.setLinvel(releaseVelocity.current, true)
      releaseVelocity.current = null
    }
    clasp.current.setAngvel(tmp.v.copy(clasp.current.angvel()).lerp(card.current.angvel(), HOOK_FRICTION), true)
    const centre = grab ? card.current.nextTranslation() : card.current.translation()
    const turn = tmp.turn.copy(grab ? card.current.nextRotation() : card.current.rotation())
    const end = tmp.end.set(0, HOLE_TOP, 0).applyQuaternion(turn).add(centre)
    const bed = tmp.v.set(0, -JOINT_TO_HOOK_BED, 0).applyQuaternion(tmp.q.copy(clasp.current.rotation())).add(clasp.current.translation())
    end.y -= grab ? HOOK_PLAY - 0.015 : Math.min(HOOK_PLAY, Math.max(0, end.y - bed.y))
    const taut = end.y + Math.sqrt(Math.max(0, (ANCHOR_REACH + 0.025) ** 2 - end.x ** 2 - end.z ** 2))
    const y = anchor.current.translation().y
    const climb = card.current.linvel().y
    const rising = grab || (touched.current && climb > 1)
    anchorFallSpeed.current = rising ? 0 : Math.min(MAX_SPEED, anchorFallSpeed.current + GRAVITY * STEP)
    const level = touched.current ? taut + climb * STEP - 0.01 : -Infinity
    const lifted = rising ? taut : Math.max(y - anchorFallSpeed.current * STEP, Math.min(y, level))
    const target = Math.max(anchorY, lifted)
    anchor.current.setNextKinematicTranslation({ x: 0, y: target < y ? target : y + (target - y) * 0.25, z: 0 })
    if (grab) return
    const velocity = tmp.end.copy(card.current.linvel())
    if (velocity.length() > MAX_SPEED) card.current.setLinvel(velocity.setLength(MAX_SPEED), true)
    const q = card.current.rotation()
    const yaw = 2 * (q.w * q.y + q.x * q.z)
    const w = card.current.angvel()
    card.current.setAngvel({ x: w.x, y: w.y - yaw * (flipped.current ? -0.3 : 0.3), z: w.z }, true)
  })

  // `behind` copies the physics' own private count of the time it has yet to step.
  useFrame((_, delta) => {
    aim.from.copy(aim.to)
    aim.to.copy(aim.now)
    aim.delta = delta
    if (!isPaused) aim.behind += Math.min(delta, 0.5)
  }, BEFORE_PHYSICS_PRIORITY)

  useFrame((_, delta) => {
    if (!card.current) return
    if (!heldPointer.current?.link || heldPointer.current.dragging) glow.current.opacity *= Math.exp(-12 * delta)
    const { end: topEnd, start, side, axis, fold, q } = tmp
    top.current.getWorldPosition(topEnd)

    const ring = ringEnd.current
    hookEnd.current.getWorldPosition(ring.position)
    axis.copy(UP).applyQuaternion(hookEnd.current.getWorldQuaternion(q))
    ring.quaternion.setFromUnitVectors(UP, axis)
    start.copy(ring.position).addScaledVector(axis, RING_TO_JOINT + RING_BAR_HEIGHT)
    const roll = Math.atan2(-axis.x, axis.y)
    const bend = Math.atan2(start.x - strap.points[4].x, strap.points[4].y - start.y) - roll
    const tilt = Math.max(-0.35, Math.min(0.35, Math.atan2(Math.sin(bend), Math.cos(bend))))
    const end = strapEnd.current.rotation
    end.z += (tilt - end.z) * (1 - Math.exp(-18 * delta))
    fold.set(-Math.sin(roll + end.z), Math.cos(roll + end.z), 0)
    start.addScaledVector(fold, RING_BAR_TO_STRAP)
    side.set(fold.y, -fold.x, 0)
    ring.updateMatrixWorld()
    cardView.current.updateWorldMatrix(true, false)
    ;[cardView.current, ring].forEach((o, i) => {
      boxes[i].matrix = o.matrixWorld
      boxes[i].inverse.copy(o.matrixWorld).invert()
    })
    if (delta > 0) moveStrap(strap, Math.min(delta, 1 / 30), start, fold, side, topEnd, boxes)

    writeStrapVertices(strapGeo, curve, widths)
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
    if (heldPointer.current) return
    e.target.setPointerCapture(e.pointerId)
    const link = linkAt(e)
    heldPointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY, link }
    if (link) {
      glowView.current.position.set(link.x, link.y, DEPTH / 2 + 0.004)
      glow.current.opacity = 0.25
    }
    hidePreview()
    cursor('grabbing')
  }
  const onPointerMove = (e) => {
    const p = heldPointer.current
    if (!p) {
      const link = linkAt(e)
      if (link) showPreview(link, e)
      else hidePreview()
      return cursor(link ? 'pointer' : 'grab')
    }
    if (p.id !== e.pointerId) return
    aim.now.copy(e.pointer)
    if (p.dragging || Math.hypot(e.clientX - p.x, e.clientY - p.y) <= TAP_PX) return
    p.dragging = touched.current = true
    recentPositions.current = []
    releaseVelocity.current = null
    aim.to.copy(e.pointer)
    const centre = card.current.translation()
    const turn = tmp.turn.copy(card.current.rotation())
    const hole = new Vector3(0, HOLE_TOP, 0).applyQuaternion(turn).add(centre)
    currentReach.current = Math.max(ANCHOR_REACH, hole.distanceTo(tmp.v.set(0, anchorY, 0)))
    const { origin, direction } = e.ray
    const point = e.ray.at(-origin.z / direction.z, new Vector3()).sub(centre)
    point.z = 0
    setGrab(point.applyQuaternion(turn.invert()))
  }
  const release = () => {
    const [first] = recentPositions.current
    if (heldPointer.current.dragging && first) {
      releaseVelocity.current = new Vector3()
      if (!calm)
        releaseVelocity.current
          .copy(card.current.translation())
          .sub(first)
          .divideScalar(recentPositions.current.length * STEP)
    }
    heldPointer.current = null
    setGrab(null)
    cursor('grab')
  }
  // Also when the browser takes the touch away, which React Three Fiber doesn't tell the card about
  useEffect(() => {
    const onLost = (e) => {
      if (heldPointer.current?.id === e.pointerId) release()
    }
    gl.domElement.addEventListener('lostpointercapture', onLost)
    return () => gl.domElement.removeEventListener('lostpointercapture', onLost)
  }, [gl])

  const fadeFlip = () => {
    const { style } = gl.domElement
    style.transition = `opacity ${FADE_MS}ms`
    style.opacity = 0
    clearTimeout(fadeTimer.current)
    fadeTimer.current = setTimeout(() => {
      const { x, y, z, w } = card.current.rotation()
      const front = w * w + z * z > x * x + y * y
      if (front === flipped.current) {
        for (const body of [card.current, clasp.current]) {
          body.setRotation(tmp.q.copy(body.rotation()).multiply(HALF_TURN), true)
        }
      }
      style.opacity = 1
    }, FADE_MS)
  }
  const onPointerUp = (e) => {
    const p = heldPointer.current
    if (p?.id !== e.pointerId) return
    e.target.releasePointerCapture(e.pointerId)
    release()
    if (p.dragging) return
    if (p.link) return openLink(p.link.url)
    flipped.current = !flipped.current
    if (calm) return fadeFlip()
    card.current.setAngvel({ x: 0, y: 5, z: 0 }, true)
  }

  const startTop = calm ? startY : startY + DROP_HEIGHT
  const [hx, hy] = calm ? [0, startTop - ANCHOR_TO_JOINT] : [1.05, startTop - 0.9]
  // Made once, because a new object on every render would snap the card back to this pose each time it is picked up.
  const [pose] = useState(() => (calm ? new Quaternion() : new Quaternion().setFromEuler(new Euler(0, -2.7, 0.3, 'ZYX'))))
  const [cx, cy, cz] = new Vector3(0, -CARD_CENTRE_TO_JOINT, 0).applyQuaternion(pose)
  const hangingBody = { colliders: false, canSleep: false, linearDamping: 2, angularDamping: 4 }

  return (
    <>
      <RigidBody ref={anchor} type="kinematicPosition" colliders={false} position={[0, startTop, 0]}>
        <group ref={top} />
      </RigidBody>
      <RigidBody
        ref={card}
        {...hangingBody}
        linearDamping={calm ? 6 : 0.6}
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
            if (!heldPointer.current) cursor('')
          }}
        >
          <CardModel glow={glow} glowView={glowView} />
        </group>
      </RigidBody>

      <RigidBody ref={clasp} {...hangingBody} position={[hx, hy, 0]} quaternion={pose}>
        <CuboidCollider args={[0.1, JOINT_TO_HOOK_BED / 2, 0.08]} position={[0, -JOINT_TO_HOOK_BED / 2, 0]} density={12} sensor />
        <group ref={hookEnd} />
        <ClaspModel />
      </RigidBody>

      <RingModel ref={ringEnd} strapEnd={strapEnd} />

      <StrapModel geometry={strapGeo} />
    </>
  )
}

import { CARD_H } from '../../textures/cardLayout.js'

export const DEPTH = 0.045
export const HOLE_Y = CARD_H / 2 - 0.17
export const HOLE_R = 0.09
export const STRAP_W = 0.32
export const ANCHOR_TO_JOINT = 2.4
export const RING_TO_JOINT = 0.068
export const JOINT_TO_HOOK_BED = 0.555
export const RING_BAR_HEIGHT = 0.25
export const FOLD_LENGTH = 0.27
export const RING_BAR_TO_STRAP = FOLD_LENGTH - 0.06
export const HOLE_TOP = HOLE_Y + HOLE_R
export const HOOK_PLAY = 0.09
export const CARD_CENTRE_TO_JOINT = HOLE_TOP + JOINT_TO_HOOK_BED
export const ANCHOR_REACH = ANCHOR_TO_JOINT + JOINT_TO_HOOK_BED - 0.03
export const JOINT_TO_STRAP = RING_TO_JOINT + RING_BAR_HEIGHT + RING_BAR_TO_STRAP
export const STRAP_LENGTH = ANCHOR_TO_JOINT - JOINT_TO_STRAP
export const GRAVITY = 40
export const STEP = 1 / 60
export const CAMERA_Z = 13
export const PHYSICS_PRIORITY = -50
export const BEFORE_PHYSICS_PRIORITY = PHYSICS_PRIORITY - 50

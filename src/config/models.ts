import type { XYZ } from './site-layout'

export interface Replacement {
  /** Exact name of a procedural group created by Kit. Use self-contained static GLBs. */
  group: string
  url: string
  offset?: XYZ
  yaw?: number
  scale?: number
}
export const replacements: Replacement[] = []

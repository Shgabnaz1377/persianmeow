import type { Unit } from '../../content/types.ts'
import { C2_C } from './c2/part-c.ts'
import { C2_D } from './c2/part-d.ts'

/** C2 (Padronanza): two files so the units could be written side by side. */
export const C2: Unit[] = [...C2_C, ...C2_D]

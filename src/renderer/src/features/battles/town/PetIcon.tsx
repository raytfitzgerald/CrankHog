// A little picture of a pet for the town's menus, sized to the text around it.
import { useMemo } from 'react'
import { PET_DRAWINGS } from '../arena/pets'
import { pictureOf } from './pet-picture'

/** A pet's picture: `hidden` draws it as a silhouette, for a stage the rider hasn't seen. */
export function PetIcon({ id, size = '1.8em', className = '', hidden = false }: { id: string; size?: string; className?: string; hidden?: boolean }) {
  const url = useMemo(() => pictureOf(id), [id])
  return (
    <span className={`inline-flex shrink-0 items-end justify-center ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      {url && (
        <img
          src={url}
          alt=""
          className="max-h-full max-w-full object-contain"
          style={{
            imageRendering: PET_DRAWINGS[id] ? 'auto' : 'pixelated',
            width: '100%',
            height: '100%',
            ...(hidden ? { filter: 'brightness(0)', opacity: 0.55 } : {}),
          }}
        />
      )}
    </span>
  )
}

import { ICON_SPRITE } from '@/lib/icon-sprite';

/* Renders the original Suparmall sprite once per document. */
export default function IconSprite() {
  return (
    <div
      aria-hidden="true"
      style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
      dangerouslySetInnerHTML={{ __html: ICON_SPRITE }}
    />
  );
}

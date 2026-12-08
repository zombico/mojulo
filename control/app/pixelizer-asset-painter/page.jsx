/**
 * /pixelizer-asset-painter — the pixelizer asset painter: a super-zoomed, paint-by-numbers box over a pixel asset
 * (`kind: 'pixelizer-asset'`), its frames and clips, and the slots of the pixelizer games that wear it.
 *
 * The person paints here what the agent paints in words through `pixelizer_asset_painter`: the same recipe, the same
 * checks. Wears the workshop shell; the auth flag enters server-side as on /render-bay.
 */

import PainterBody from './painter-body';
import { isAuthEnabled } from '@/lib/auth/session';

export default function PixelizerAssetPainterPage() {
  return <PainterBody authEnabled={isAuthEnabled()} />;
}

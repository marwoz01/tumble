import { playSound } from '../audio/audio';
import { localize } from '../i18n/language';
import { BIOMES } from '../levels/biomes';
import { isSkinOwned, type Skin } from '../scene/skins';
import { useProgressStore } from '../store/progressStore';
import { Button } from './Button';
import { STRINGS } from './strings';

/**
 * What can be done with a skin, as one button: wear it, it is already worn, buy it, not enough coins,
 * or (biome skins) finish the biome to earn it. Shared by the skins screen and the skin viewer.
 */
export function SkinAction({ skin }: { skin: Skin }) {
  const wallet = useProgressStore((s) => s.wallet);
  const selected = useProgressStore((s) => s.skin);
  const owned = useProgressStore((s) => s.ownedSkins);
  const setSkin = useProgressStore((s) => s.setSkin);
  const buySkin = useProgressStore((s) => s.buySkin);

  if (isSkinOwned(skin, owned)) {
    return skin.id === selected ? (
      <Button label={STRINGS.wearing} disabled onPress={() => undefined} />
    ) : (
      <Button label={STRINGS.wear} variant="primary" onPress={() => setSkin(skin.id)} />
    );
  }
  const biome = BIOMES.find((b) => b.id === skin.biome);
  if (biome) return <Button label={STRINGS.biomeSkinLocked(localize(biome.name))} disabled onPress={() => undefined} />;
  if (wallet < skin.cost) return <Button label={STRINGS.tooExpensive(skin.cost - wallet)} disabled onPress={() => undefined} />;
  return (
    <Button
      label={STRINGS.buy(skin.cost)}
      variant="primary"
      onPress={() => {
        if (buySkin(skin.id, skin.cost)) playSound('purchase');
      }}
    />
  );
}

import { MonsterKind } from '../types';

export interface SpriteBank {
  hero: HTMLImageElement;
  monsters: Record<MonsterKind, HTMLImageElement>;
  backgrounds: HTMLImageElement[];
}

const BASE = import.meta.env.BASE_URL;

function loadImg(relativePath: string): HTMLImageElement {
  const img = new Image();
  img.decoding = 'async';
  img.src = `${BASE}${relativePath}`;
  return img;
}

let cachedBank: SpriteBank | null = null;

export function getSpriteBank(): SpriteBank {
  if (!cachedBank) {
    cachedBank = {
      hero: loadImg('assets/hero.png'),
      monsters: {
        slime: loadImg('assets/monster-pocong.png'),  // Pocong (hopping, facing left!)
        goblin: loadImg('assets/monster-goblin.png'), // Tuyul (running!)
        golem: loadImg('assets/monster-golem.png'),   // Genderuwo (stomping!)
        bat: loadImg('assets/monster-bat.png'),       // Kuyang (hovering!)
        boss: loadImg('assets/monster-boss.png'),     // Final Boss Raja Genderuwo!
      },
      backgrounds: [
        loadImg('assets/bg-sekolah.jpg'),
        loadImg('assets/bg-candi.jpg'),
        loadImg('assets/bg-kamboja.jpg'),
        loadImg('assets/bg-warung.jpg'),
      ],
    };
  }
  return cachedBank;
}

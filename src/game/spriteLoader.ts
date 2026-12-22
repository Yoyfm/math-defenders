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
        slime: loadImg('assets/monster-slime.svg'),
        goblin: loadImg('assets/monster-goblin.svg'),
        golem: loadImg('assets/monster-golem.svg'),
        bat: loadImg('assets/monster-bat.svg'),
        boss: loadImg('assets/monster-boss.svg'),
      },
      backgrounds: [
        loadImg('assets/bg-crystal.svg'),
        loadImg('assets/bg-emerald.svg'),
        loadImg('assets/bg-twilight.svg'),
        loadImg('assets/bg-magma.svg'),
      ],
    };
  }
  return cachedBank;
}

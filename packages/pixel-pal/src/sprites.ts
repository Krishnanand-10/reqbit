import type { PixelPalId, PixelPalMood, PixelPalSpriteFrame } from '@reqbit/contracts';

const BASE_PALETTE: Readonly<Record<string, string>> = {
  '#': '#22c55e', // pixel green body
  '@': '#38bdf8', // electric blue accent
  '*': '#f59e0b', // amber highlight
  '!': '#ef4444', // panic red
  'e': '#09090b', // dark eyes
  'w': '#ffffff', // highlight/eye gleam
};

const SPRITE_FRAMES: Record<PixelPalMood, readonly (readonly string[])[]> = {
  idle: [
    [
      '..####..',
      '.######.',
      '##e##e##',
      '########',
      '##wwww##',
      '.######.',
      '..#..#..',
      '.##..##.',
    ],
    [
      '........',
      '..####..',
      '.######.',
      '##e##e##',
      '########',
      '##wwww##',
      '.######.',
      '..#..#..',
    ],
  ],
  nap: [
    [
      '......@.',
      '.....@..',
      '..####..',
      '.######.',
      '##-##-##',
      '########',
      '.######.',
      '........',
    ],
    [
      '.......@',
      '......@.',
      '..####..',
      '.######.',
      '##-##-##',
      '########',
      '.######.',
      '........',
    ],
  ],
  sprint: [
    [
      '..####..',
      '.######.',
      '##e##e##',
      '########',
      '@######@',
      '.######.',
      '.#....#.',
      '#......#',
    ],
    [
      '..####..',
      '.######.',
      '##e##e##',
      '########',
      '.######.',
      '.######.',
      '..#..#..',
      '..#..#..',
    ],
  ],
  celebrate: [
    [
      '*......*',
      '..####..',
      '*######*',
      '##w##w##',
      '########',
      '.#wwww#.',
      '..#..#..',
      '.##..##.',
    ],
    [
      '..*..*..',
      '*######*',
      '.######.',
      '##w##w##',
      '########',
      '.#wwww#.',
      '.##..##.',
      '........',
    ],
  ],
  sweat: [
    [
      '......@.',
      '..****..',
      '.******.',
      '**e**e**',
      '********',
      '.*eeee*.',
      '..*..*..',
      '.**..**.',
    ],
    [
      '........',
      '..****@.',
      '.******.',
      '**e**e**',
      '********',
      '.*eeee*.',
      '..*..*..',
      '.**..**.',
    ],
  ],
  panic: [
    [
      '!.!!!!.!',
      '.!!!!!!.',
      '!!w!!w!!',
      '!!!!!!!!',
      '!!eeee!!',
      '.!!!!!!.',
      '.!....!.',
      '!......!',
    ],
    [
      '.!.!!.!.',
      '!!!!!!!!',
      '!!e!!e!!',
      '!!!!!!!!',
      '!!wwww!!',
      '.!!!!!!.',
      '..!..!..',
      '.!!..!!.',
    ],
  ],
};

/**
 * Returns the 8x8 pixel sprite frame for the requested pal, mood, and frame index.
 */
export function getPixelPalSprite(
  palId: PixelPalId,
  mood: PixelPalMood,
  frameIndex: number,
): PixelPalSpriteFrame {
  const frames = SPRITE_FRAMES[mood];
  const frame = frames[Math.abs(frameIndex) % frames.length] ?? frames[0]!;
  const bodyColor =
    palId === 'pip' ? '#38bdf8' : palId === 'boing' ? '#a855f7' : BASE_PALETTE['#']!;

  return {
    width: 8,
    height: 8,
    palette: {
      ...BASE_PALETTE,
      '#': bodyColor,
      '-': '#09090b',
    },
    pixels: frame,
  };
}

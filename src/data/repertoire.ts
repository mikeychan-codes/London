import { Chess } from 'chess.js';

export type ArrowColor = 'green' | 'amber' | 'sky' | 'rose';

export interface RepertoireMove {
  san: string;
  comment: string;
  keyIdea?: string;
  arrows?: [string, string, ArrowColor][];
}

export type ChapterId = 'classical' | 'indian' | 'jobava' | 'anti';

export interface Variation {
  id: string;
  chapter: ChapterId;
  name: string;
  subtitle: string;
  eco: string;
  difficulty: 'Essential' | 'Intermediate' | 'Sharp';
  tags: string[];
  summary: string;
  keyPlans: string[];
  trapsToWatch: string;
  moves: RepertoireMove[];
}

export interface ChapterMeta {
  id: ChapterId;
  title: string;
  subtitle: string;
  moveSignature: string;
}

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 'classical',
    title: 'Classical 1...d5',
    subtitle: 'Core London structures, ...c5 challenges, ...Qb6 & ...Bf5',
    moveSignature: '1. d4 d5 2. Bf4',
  },
  {
    id: 'indian',
    title: 'Indian Defenses 1...Nf6',
    subtitle: "King's Indian, Queen's Indian, Benoni & 150-Attack setups",
    moveSignature: '1. d4 Nf6 2. Bf4',
  },
  {
    id: 'jobava',
    title: 'Jobava London',
    subtitle: 'Aggressive 2. Nc3 + 3. Bf4 with Nb5 & kingside storms',
    moveSignature: '1. d4 d5 2. Nc3 Nf6 3. Bf4',
  },
  {
    id: 'anti',
    title: 'Anti-London & Gambits',
    subtitle: 'Dutch 1...f5, Old Benoni 1...c5, Englund 1...e5 & ...Ne7',
    moveSignature: '1. d4 f5 / c5 / e5',
  },
];

export const VARIATIONS: Variation[] = [
  // ==================== CHAPTER 1: CLASSICAL 1...d5 ====================
  {
    id: 'classical-main-line',
    chapter: 'classical',
    name: 'Classical Main Line',
    subtitle: 'vs ...Nf6, ...e6, ...Bd6 (The Gold Standard)',
    eco: 'D02',
    difficulty: 'Essential',
    tags: ['Ne5 Outpost', 'h-File', 'Kingside Attack'],
    summary:
      'The textbook London System setup. White builds an unbreakable c3-d4-e3 pyramid, welcomes ...Bxg3 to open the h-file, plants a monster knight on e5, and launches a decisive kingside attack.',
    keyPlans: [
      'Retreat Bg3 against ...Bd6 so ...Bxg3 hxg3 opens the h-file for your rook.',
      'Anchor a knight on e5 supported by f4, shutting down Black’s counterplay.',
      'Swing Qf3-Qh3 or push g4-g5 once Black castles short.',
    ],
    trapsToWatch:
      'Never let Black trade off your e5 knight without recapturing with a pawn (dxe5 or fxe5) that opens lines toward their king.',
    moves: [
      {
        san: 'd4',
        comment: 'Claim the center immediately and open diagonals for the dark-squared bishop and queen.',
        keyIdea: 'Central control',
        arrows: [['d4', 'e5', 'green'], ['c1', 'f4', 'sky']],
      },
      {
        san: 'd5',
        comment: 'Black mirrors in the center, contesting the e4 square.',
      },
      {
        san: 'Bf4',
        comment: 'The signature London move! Develop the dark-squared bishop outside the pawn chain BEFORE playing e3.',
        keyIdea: 'Active bishop before e3',
        arrows: [['f4', 'c7', 'green']],
      },
      {
        san: 'Nf6',
        comment: 'Black develops naturally and controls e4.',
      },
      {
        san: 'e3',
        comment: 'Solidify d4 and open the diagonal for the light-squared bishop on f1.',
        keyIdea: 'Solid pyramid foundation',
        arrows: [['f1', 'd3', 'sky']],
      },
      {
        san: 'e6',
        comment: 'Black prepares ...Bd6 and ...O-O, locking in their light-squared bishop on c8.',
      },
      {
        san: 'Nf3',
        comment: 'Develop the kingside knight to its ideal post, eyeing the juicy e5 outpost.',
        keyIdea: 'Eyeing e5',
        arrows: [['f3', 'e5', 'green']],
      },
      {
        san: 'Bd6',
        comment: 'Black challenges the London bishop on f4.',
      },
      {
        san: 'Bg3',
        comment: 'Golden London rule: retreat to g3! Never take on d6 (which helps Black develop). If ...Bxg3 hxg3, your h1 rook awakens on the open h-file!',
        keyIdea: 'Open h-file motif',
        arrows: [['h1', 'h7', 'amber'], ['g3', 'd6', 'sky']],
      },
      {
        san: 'O-O',
        comment: 'Black castles kingside, giving White a clear target.',
      },
      {
        san: 'Nbd2',
        comment: 'Develop the b1-knight to d2 instead of c3 so the c-pawn can support d4 via c3.',
        keyIdea: 'Flexible Nbd2 + c3',
        arrows: [['c2', 'c3', 'green'], ['d2', 'f3', 'sky']],
      },
      {
        san: 'c5',
        comment: 'Black strikes at the d4 center, the standard counterplay in 1. d4 openings.',
      },
      {
        san: 'c3',
        comment: 'Complete the iconic London Pawn Pyramid (b2-c3-d4-e3). Your center is rock-solid.',
        keyIdea: 'The London Pyramid',
        arrows: [['c3', 'd4', 'green'], ['e3', 'd4', 'green']],
      },
      {
        san: 'Nc6',
        comment: 'Black adds pressure to d4 and prepares ...Qe7 or ...b6.',
      },
      {
        san: 'Bd3',
        comment: 'Place the bishop on the killer b1-h7 diagonal, aiming straight at Black’s castled king.',
        keyIdea: 'b1-h7 battery diagonal',
        arrows: [['d3', 'h7', 'amber']],
      },
      {
        san: 'b6',
        comment: 'Black plans to fianchetto the locked-in c8 bishop via ...Bb7.',
      },
      {
        san: 'Ne5',
        comment: 'Plant the knight on the dominant e5 outpost! From here it radiates pressure across the entire kingside.',
        keyIdea: 'The e5 Outpost',
        arrows: [['e5', 'f7', 'amber'], ['e5', 'g6', 'amber']],
      },
      {
        san: 'Bb7',
        comment: 'Black finishes queenside development, defending the c6 knight.',
      },
      {
        san: 'f4',
        comment: 'Cement the e5 knight permanently and prepare Qf3, O-O, and a devastating kingside attack!',
        keyIdea: 'Stonewall-hybrid attack',
        arrows: [['f4', 'e5', 'green'], ['d1', 'f3', 'amber']],
      },
    ],
  },
  {
    id: 'classical-immediate-c5',
    chapter: 'classical',
    name: 'Immediate ...c5 Challenge',
    subtitle: 'vs 3...c5 (Classic e4 Break Setup)',
    eco: 'D02',
    difficulty: 'Essential',
    tags: ['e4 Break', 'Solid Pyramid', 'Central Play'],
    summary:
      'When Black hits d4 immediately with 3...c5, White calmly reinforces with c3 and Nd2, then prepares the thematic e3-e4 central break with Qe2 and O-O.',
    keyPlans: [
      'Play 4. c3 immediately so after ...cxd4 exd4 you keep a strong central anchor.',
      'Use 5. Nd2 before Ngf3 to keep e4 and f3 flexible.',
      'Prepare the central break e3-e4 with Qe2 and Re1.',
    ],
    trapsToWatch:
      'If Black plays ...Qb6 early after 4. c3, you have Qb3 ready to defend b2 cleanly.',
    moves: [
      { san: 'd4', comment: 'Stake out central space.', arrows: [['d4', 'e5', 'green']] },
      { san: 'd5', comment: 'Black responds symmetrically.' },
      { san: 'Bf4', comment: 'Bring the bishop out to its active post.', arrows: [['f4', 'c7', 'green']] },
      { san: 'Nf6', comment: 'Black develops the knight.' },
      { san: 'e3', comment: 'Support d4 and prepare Bd3.' },
      { san: 'c5', comment: 'Black immediately attacks d4 before playing ...e6.' },
      {
        san: 'c3',
        comment: 'Reinforce d4! Now if Black captures ...cxd4, exd4 gives White an open e-file and easy play.',
        keyIdea: 'Reinforce d4 first',
        arrows: [['c3', 'd4', 'green']],
      },
      { san: 'Nc6', comment: 'Black increases pressure on d4.' },
      {
        san: 'Nd2',
        comment: 'Develop the queenside knight to support e4 and c4 later, keeping the f3 square flexible.',
        keyIdea: 'Support e4 break',
        arrows: [['d2', 'e4', 'sky']],
      },
      { san: 'e6', comment: 'Black prepares ...Bd6.' },
      { san: 'Ngf3', comment: 'Bring out the second knight, securing d4 and controlling e5.' },
      { san: 'Bd6', comment: 'Black challenges the London bishop.' },
      {
        san: 'Bg3',
        comment: 'Drop back to g3 — keeping the tension and inviting ...Bxg3 hxg3.',
        keyIdea: 'Retreat, never trade',
        arrows: [['h1', 'h7', 'amber']],
      },
      { san: 'O-O', comment: 'Black castles kingside.' },
      { san: 'Bd3', comment: 'Aim the bishop at h7 and control e4.', arrows: [['d3', 'h7', 'amber'], ['d3', 'e4', 'sky']] },
      { san: 'b6', comment: 'Black prepares ...Bb7.' },
      { san: 'O-O', comment: 'Tuck the White king away safely before opening the center.' },
      { san: 'Bb7', comment: 'Black completes development.' },
      {
        san: 'Qe2',
        comment: 'Overprotect e4 and connect rooks! White is ready for e3-e4 or Ne5 with a harmonious middlegame.',
        keyIdea: 'Prepare e3-e4',
        arrows: [['e3', 'e4', 'green'], ['e2', 'e4', 'sky']],
      },
    ],
  },
  {
    id: 'classical-early-qb6',
    chapter: 'classical',
    name: 'Neutralizing Early ...Qb6',
    subtitle: 'vs 2...c5 3. e3 Nc6 4. c3 Qb6',
    eco: 'D02',
    difficulty: 'Essential',
    tags: ['Queen Trade', 'b2 Defense', 'Endgame Edge'],
    summary:
      'One of the most common club-level tries against the London: Black plays ...c5 and ...Qb6 to attack the undefended b2 pawn. White calmly meets it with 5. Qb3!',
    keyPlans: [
      'Meet ...Qb6 with Qb3! If ...Qxb3 axb3, your a-rook dominates the open a-file.',
      'If Black pushes ...c4, calmly retreat Qc2 (and Qc1 if ...Bf5) — Black loses central tension on d4.',
      'Break open Black’s queenside later with b3 or expand in the center with e4.',
    ],
    trapsToWatch:
      'Never play b3? against ...Qb6 — it fatally weakens the c3 pawn and light squares!',
    moves: [
      { san: 'd4', comment: 'Open with the queen’s pawn.' },
      { san: 'd5', comment: 'Black meets it centrally.' },
      { san: 'Bf4', comment: 'London bishop out!' },
      { san: 'c5', comment: 'Black strikes at d4 right away.' },
      { san: 'e3', comment: 'Defend d4 and open f1-a6.' },
      { san: 'Nc6', comment: 'Black puts pressure on d4.' },
      { san: 'c3', comment: 'Cement the d4 pawn.' },
      {
        san: 'Qb6',
        comment: 'The classic anti-London stab! Black eyes the vulnerable b2 pawn left behind by Bf4.',
        arrows: [['b6', 'b2', 'rose']],
      },
      {
        san: 'Qb3',
        comment: 'The cleanest, most principled response! Defends b2 and offers a queen trade that opens White’s a-file.',
        keyIdea: 'Counter with Qb3!',
        arrows: [['b3', 'b6', 'green'], ['a1', 'a7', 'sky']],
      },
      {
        san: 'c4',
        comment: 'Black declines the trade and gains queenside space, kicking the White queen.',
      },
      {
        san: 'Qc2',
        comment: 'Step back calmly to c2. By playing ...c4, Black released all tension on d4 — White will later strike back with e4 or b3!',
        keyIdea: 'Calm retreat, aim for e4',
        arrows: [['e3', 'e4', 'sky'], ['b2', 'b3', 'amber']],
      },
      {
        san: 'Bf5',
        comment: 'A cheeky tactical try: Black attacks the queen and b2 simultaneously.',
        arrows: [['f5', 'c2', 'rose']],
      },
      {
        san: 'Qc1',
        comment: 'Don’t panic! Qc1 defends b2 solidly and keeps the position completely intact. Black’s queen on b6 and bishop on f5 will soon be targets.',
        keyIdea: 'Solid Qc1 defense',
        arrows: [['c1', 'b2', 'green']],
      },
      { san: 'e6', comment: 'Black develops the kingside.' },
      { san: 'Nd2', comment: 'Prepare Ngf3, Be2, and a future b3 or e4 break.' },
      { san: 'Nf6', comment: 'Black develops the knight.' },
      { san: 'Ngf3', comment: 'Control e5 and prepare to castle.' },
      { san: 'Be7', comment: 'Black prepares ...O-O.' },
      {
        san: 'Be2',
        comment: 'Prepare O-O and b3 to undermine Black’s overextended c4 pawn. White has a rock-solid, pleasant position.',
        keyIdea: 'Castle & undermine c4',
        arrows: [['b2', 'b3', 'green']],
      },
    ],
  },
  {
    id: 'classical-bf5-symmetry',
    chapter: 'classical',
    name: 'Punishing Early ...Bf5',
    subtitle: 'vs 3...Bf5 (The c4 + Qb3 Strike!)',
    eco: 'D02',
    difficulty: 'Essential',
    tags: ['c4 Switch', 'Punish Symmetry', 'Queenside Attack'],
    summary:
      'When Black copies your London with an early ...Bf5, do NOT play a sleepy c3! Immediately switch gears with 4. c4 and 6. Qb3 to punish Black’s abandoned b7 pawn.',
    keyPlans: [
      'Whenever Black plays ...Bf5 early, their b7 pawn is undefended — hit the center with c4!',
      'Follow up with Nc3 and Qb3, targeting both d5 and b7 simultaneously.',
      'After ...Qb6 7. c5 Qxb3 8. axb3, White dominates the queenside with b4-b5.',
    ],
    trapsToWatch:
      'Avoid autopilot 4. c3? against 3...Bf5 — you miss a huge initiative on the queenside.',
    moves: [
      { san: 'd4', comment: 'Control the center.' },
      { san: 'd5', comment: 'Black mirrors.' },
      { san: 'Bf4', comment: 'London System.' },
      { san: 'Nf6', comment: 'Black develops.' },
      { san: 'e3', comment: 'Solidify d4.' },
      {
        san: 'Bf5',
        comment: 'Black copies your bishop development — leaving the b7 pawn completely undefended!',
        arrows: [['c8', 'b7', 'rose']],
      },
      {
        san: 'c4',
        comment: 'Punish symmetry immediately! Attack d5 and clear the c3 square for your knight and queen.',
        keyIdea: 'Punish ...Bf5 with c4!',
        arrows: [['c4', 'd5', 'green'], ['d1', 'b3', 'amber']],
      },
      { san: 'e6', comment: 'Black defends d5 solidly.' },
      {
        san: 'Nc3',
        comment: 'Pile pressure onto d5 and prepare Qb3.',
        arrows: [['c3', 'd5', 'green']],
      },
      { san: 'c6', comment: 'Black reinforces d5, trying to hold the center.' },
      {
        san: 'Qb3',
        comment: 'The star move! Attacks the undefended b7 pawn directly, forcing Black into an awkward defense.',
        keyIdea: 'Target undefended b7',
        arrows: [['b3', 'b7', 'amber']],
      },
      { san: 'Qb6', comment: 'Black’s only clean way to defend b7 is offering a queen trade.' },
      {
        san: 'c5',
        comment: 'Gain huge queenside space and force the queen trade on YOUR terms!',
        keyIdea: 'Clamp queenside space',
        arrows: [['c5', 'b6', 'green']],
      },
      { san: 'Qxb3', comment: 'Black trades queens.' },
      {
        san: 'axb3',
        comment: 'Open the a-file for your rook! White now has a roaring queenside majority.',
        keyIdea: 'Open a-file advantage',
        arrows: [['a1', 'a7', 'sky'], ['b3', 'b4', 'green']],
      },
      { san: 'Nbd7', comment: 'Black tries to untangle.' },
      {
        san: 'b4',
        comment: 'Launch the b4-b5 minority storm! Black is cramped and passive on the queenside.',
        keyIdea: 'b4-b5 queenside clamp',
        arrows: [['b4', 'b5', 'green']],
      },
    ],
  },
  {
    id: 'classical-carlsbad-exchange',
    chapter: 'classical',
    name: 'Carlsbad Exchange Structure',
    subtitle: 'vs 2...c5 3. e3 cxd4 4. exd4',
    eco: 'D02',
    difficulty: 'Intermediate',
    tags: ['Open e-File', 'Bishop Hunt', 'Space Advantage'],
    summary:
      'When Black captures early with ...cxd4, White recaptures exd4 to get a crystal-clear symmetrical-plus structure with an active bishop, open e-file, and easy attack against ...Bf5.',
    keyPlans: [
      'Recapture exd4 to open the e-file and free the c1-h6 / f1-a6 diagonals.',
      'Use Qb3 to harass b7 whenever Black plays ...Bf5.',
      'Trap or harass the ...Bf5 bishop with Nh4 and g4!',
    ],
    trapsToWatch:
      'After ...Bf5 6. Qb3 Qd7, watch out for ...Na5; White’s Nh4 + g4 sequence wins the bishop pair or huge kingside space.',
    moves: [
      { san: 'd4', comment: 'Claim the center.' },
      { san: 'd5', comment: 'Black mirrors.' },
      { san: 'Bf4', comment: 'London bishop.' },
      { san: 'c5', comment: 'Immediate central challenge.' },
      { san: 'e3', comment: 'Maintain the center.' },
      { san: 'cxd4', comment: 'Black releases the central tension early.' },
      {
        san: 'exd4',
        comment: 'Always recapture with the e-pawn! This opens the e-file and keeps your pawn structure clean and dynamic.',
        keyIdea: 'Open e-file & clean structure',
        arrows: [['e1', 'e7', 'sky']],
      },
      { san: 'Nc6', comment: 'Black develops actively.' },
      { san: 'c3', comment: 'Blunt the c6 knight and solidify d4 permanently.' },
      { san: 'Bf5', comment: 'Black develops the bishop outside the pawn chain.' },
      {
        san: 'Qb3',
        comment: 'Immediately poke at b7! Black must make an awkward concession to defend it.',
        keyIdea: 'Harass b7',
        arrows: [['b3', 'b7', 'amber']],
      },
      { san: 'Qd7', comment: 'Black defends b7 passively with the queen.' },
      { san: 'Nd2', comment: 'Develop smoothly and guard against ...Na5.' },
      { san: 'e6', comment: 'Black prepares ...Bd6 and ...Nge7.' },
      { san: 'Ngf3', comment: 'Develop the kingside knight, eyeing e5 and h4.' },
      { san: 'f6', comment: 'Black tries to prevent Ne5 and prepare ...e5 or ...g5.' },
      {
        san: 'Nh4',
        comment: 'Hunt down Black’s f5 bishop! White gains the bishop pair or forces weakening moves.',
        keyIdea: 'Hunt the f5 bishop',
        arrows: [['h4', 'f5', 'green']],
      },
      { san: 'Bg4', comment: 'Black tries to save the bishop.' },
      { san: 'h3', comment: 'Ask the bishop another question.' },
      { san: 'Bh5', comment: 'Black retreats to h5.' },
      {
        san: 'g4',
        comment: 'Seize kingside space and lock the bishop out of the game! White has a super-active position.',
        keyIdea: 'Kingside space grab',
        arrows: [['g4', 'h5', 'amber']],
      },
    ],
  },
  {
    id: 'classical-qb6-gambit',
    chapter: 'classical',
    name: 'The Poisoned b2 Pawn Gambit',
    subtitle: 'vs ...Qb6 (Sacrificing b2 for Massive Lead!)',
    eco: 'D02',
    difficulty: 'Sharp',
    tags: ['Gambit', 'Lead in Development', 'Open Lines'],
    summary:
      'If you want dynamic fireworks instead of Qb3, you can deliberately gambit the b2 pawn with dxc5! White gets a crushing lead in development, an open b-file, and a trapped Black queen.',
    keyPlans: [
      'When Black grabs ...Qxb2, meet it with Rb1! Now the Black queen is harassed at every turn.',
      'Develop with tempo: Bb5, O-O, and c4 tear open the center while Black’s king is stuck on e8.',
      'Never trade queens — keep attacking Black’s uncastled king!',
    ],
    trapsToWatch:
      'Make sure your c3/d4 pawns don’t hang with check; Rb1 + Bb5 + O-O gives unstoppable momentum.',
    moves: [
      { san: 'd4', comment: 'Central pawn.' },
      { san: 'd5', comment: 'Classical reply.' },
      { san: 'Bf4', comment: 'London System.' },
      { san: 'Nf6', comment: 'Develops knight.' },
      { san: 'e3', comment: 'Solidify d4.' },
      { san: 'c5', comment: 'Black challenges d4.' },
      { san: 'Nf3', comment: 'Develop rapidly rather than playing c3.' },
      { san: 'Nc6', comment: 'Black develops.' },
      { san: 'Nbd2', comment: 'Prepare c3 or dxc5.' },
      {
        san: 'Qb6',
        comment: 'Black goes hunting for the b2 pawn!',
        arrows: [['b6', 'b2', 'rose']],
      },
      {
        san: 'dxc5',
        comment: 'The sharp gambit! Invite Black to greedily snatch b2 while falling dangerously behind in development.',
        keyIdea: 'Poisoned b2 gambit',
        arrows: [['b6', 'b2', 'amber']],
      },
      { san: 'Qxb2', comment: 'Black takes the bait!' },
      {
        san: 'Rb1',
        comment: 'Seize the open b-file with tempo on the Black queen!',
        keyIdea: 'Open b-file tempo',
        arrows: [['b1', 'b2', 'green'], ['b1', 'b7', 'sky']],
      },
      { san: 'Qc3', comment: 'Black tries to keep the queen active and hit c5.' },
      {
        san: 'Bb5',
        comment: 'Pin the c6 knight and prepare O-O! Every White piece flies into battle.',
        keyIdea: 'Pin & rapid development',
        arrows: [['b5', 'e8', 'amber']],
      },
      { san: 'e6', comment: 'Black tries to defend c5 and open the f8 bishop.' },
      { san: 'O-O', comment: 'White’s king is completely safe while Black is still stuck in the center.' },
      { san: 'Qxc5', comment: 'Black spends yet ANOTHER move with the queen to win back the c5 pawn.' },
      {
        san: 'c4',
        comment: 'Blast open the center! With White castled and every piece mobilized, Black’s uncastled king is in grave danger.',
        keyIdea: 'Open the center!',
        arrows: [['c4', 'd5', 'green'], ['b1', 'b7', 'sky']],
      },
    ],
  },

  // ==================== CHAPTER 2: INDIAN DEFENSES 1...Nf6 ====================
  {
    id: 'indian-kid-h4-attack',
    chapter: 'indian',
    name: 'Anti-King’s Indian h4 Attack',
    subtitle: 'vs 1...Nf6 2. Bf4 g6 (Modern Grandmaster Weapon)',
    eco: 'A45',
    difficulty: 'Sharp',
    tags: ['h4-h5 Storm', 'Nb5 Pressure', 'Anti-KID'],
    summary:
      'Magnus Carlsen’s favorite weapon against the King’s Indian fianchetto! White plays 3. Nc3 and 5. h4 to pry open the h-file and punish Black’s kingside structure.',
    keyPlans: [
      'Meet 2...g6 with 3. Nc3! If 3...d5, push e3 and h4 to launch an immediate kingside hook.',
      'Use Nb5 against ...c5 to threaten Nc7+ and disrupt Black’s coordination.',
      'Follow up with h5 to weaken the g6 dark squares and trade off the Bg7.',
    ],
    trapsToWatch:
      'If Black plays 3...Bg7 instead of 3...d5, you can even play 4. e4! transposing into a super-favorable Pirc/150 Attack.',
    moves: [
      { san: 'd4', comment: 'Claim the center.' },
      { san: 'Nf6', comment: 'Black adopts an Indian Defense.' },
      { san: 'Bf4', comment: 'London bishop out immediately.' },
      { san: 'g6', comment: 'Black prepares to fianchetto with ...Bg7.' },
      {
        san: 'Nc3',
        comment: 'Threaten 4. e4! This forces Black to commit to ...d5 rather than a relaxed King’s Indian.',
        keyIdea: 'Threaten e4',
        arrows: [['e2', 'e4', 'amber'], ['c3', 'e4', 'sky']],
      },
      { san: 'd5', comment: 'Black stops e4 by seizing the center.' },
      { san: 'e3', comment: 'Solidify d4 and prepare h4 and Be2/Nb5.' },
      { san: 'Bg7', comment: 'Black completes the fianchetto.' },
      {
        san: 'h4',
        comment: 'The modern GM hammer! White uses the g6 pawn as a hook to march h4-h5 and rip open Black’s kingside.',
        keyIdea: 'Attack the g6 hook!',
        arrows: [['h4', 'h5', 'amber'], ['h5', 'g6', 'amber']],
      },
      { san: 'c5', comment: 'Black counterattacks the center.' },
      {
        san: 'Nb5',
        comment: 'Jump in to threaten Nc7+! Forces Black’s knight to the awkward rim square a6.',
        keyIdea: 'Threaten Nc7+ fork',
        arrows: [['b5', 'c7', 'amber']],
      },
      { san: 'Na6', comment: 'Black’s only clean way to defend c7, putting the knight offside.' },
      { san: 'c3', comment: 'Cement d4 and shut down the Bg7 diagonal completely.' },
      { san: 'O-O', comment: 'Black castles right into the h4-h5 storm.' },
      {
        san: 'Be2',
        comment: 'Prepare h5, Nf3, and a crushing kingside attack while Black’s a6 knight watches helplessly.',
        keyIdea: 'Prepare h5 storm',
        arrows: [['h4', 'h5', 'green']],
      },
    ],
  },
  {
    id: 'indian-kid-classical',
    chapter: 'indian',
    name: 'Classical vs King’s Indian',
    subtitle: 'vs 1...Nf6 2. Nf3 g6 3. Bf4 (Rock-Solid h3 + Bh2)',
    eco: 'A48',
    difficulty: 'Essential',
    tags: ['Bh2 Retreat', 'a4 Clamp', 'Positional'],
    summary:
      'The ultra-reliable positional antidote to the King’s Indian. White tucks the bishop safely on h2 via h3, neutralizes ...e5 breaks, and clamps down on the queenside with a4.',
    keyPlans: [
      'Play h3 early so your f4 bishop has a safe haven on h2 if Black ever plays ...Nh5.',
      'Build the c3-d4-e3 barrier that turns Black’s Bg7 into a tall pawn.',
      'Play a4 to stop ...b5 and grab permanent queenside space.',
    ],
    trapsToWatch:
      'Always play h3 before Black gets ...Nh5 in — you never want to give up your prized London bishop for a knight.',
    moves: [
      { san: 'd4', comment: 'Central control.' },
      { san: 'Nf6', comment: 'Indian Defense.' },
      { san: 'Nf3', comment: 'Flexible move order against 1...Nf6.' },
      { san: 'g6', comment: 'Black prepares the King’s Indian fianchetto.' },
      { san: 'Bf4', comment: 'Deploy the London bishop to its proud post.' },
      { san: 'Bg7', comment: 'Black fianchettoes.' },
      { san: 'e3', comment: 'Solidify d4 and open the f1-a6 diagonal.' },
      { san: 'O-O', comment: 'Black castles early.' },
      {
        san: 'Be2',
        comment: 'Against ...g6, Be2 is super solid (since d3 would run into ...e5-e4 forks).',
        keyIdea: 'Solid Be2 vs KID',
        arrows: [['e2', 'h5', 'sky']],
      },
      { san: 'd6', comment: 'Black prepares ...Nbd7 and ...e5.' },
      {
        san: 'h3',
        comment: 'Create the essential luft on h2 for your bishop in case Black plays ...Nh5!',
        keyIdea: 'h2 escape square',
        arrows: [['f4', 'h2', 'green']],
      },
      { san: 'Nbd7', comment: 'Black prepares ...e5 or ...c5.' },
      { san: 'O-O', comment: 'Safe king.' },
      { san: 'c5', comment: 'Black challenges the center.' },
      { san: 'c3', comment: 'Complete the pyramid — Black’s Bg7 is completely blunted!' },
      { san: 'b6', comment: 'Black prepares ...Bb7.' },
      { san: 'Nbd2', comment: 'Complete minor piece development.' },
      { san: 'Bb7', comment: 'Black fianchettoes both bishops.' },
      {
        san: 'a4',
        comment: 'Seize queenside space, stop ...b5, and prepare a5 to create targets in Black’s camp!',
        keyIdea: 'Queenside a4-a5 clamp',
        arrows: [['a4', 'a5', 'green']],
      },
    ],
  },
  {
    id: 'indian-queens-indian',
    chapter: 'indian',
    name: 'vs Queen’s Indian (...e6 & ...b6)',
    subtitle: 'vs 1...Nf6 2. Bf4 e6 3. e3 b6',
    eco: 'A45',
    difficulty: 'Essential',
    tags: ['e4 Expansion', 'Bishop Pair Control', 'Harmonious'],
    summary:
      'When Black adopts a flexible Queen’s Indian setup with ...e6 and ...b6, White builds an ideal central formation and prepares a powerful e3-e4 push.',
    keyPlans: [
      'Play h3 to preserve the f4 bishop from ...Nh5.',
      'Develop Nbd2, Bd3, c3, O-O, and Qe2 to overwhelm the e4 square.',
      'Push e3-e4 at the right moment to seize the full center.',
    ],
    trapsToWatch:
      'If Black plays ...Nh5 after you play h3, simply drop back to Bh2 — your bishop stays alive on the b8-h2 diagonal.',
    moves: [
      { san: 'd4', comment: 'Central pawn.' },
      { san: 'Nf6', comment: 'Indian setup.' },
      { san: 'Bf4', comment: 'London bishop.' },
      { san: 'e6', comment: 'Black keeps d5 flexible, eyeing a Queen’s Indian or Nimzo structure.' },
      { san: 'e3', comment: 'Solidify d4.' },
      { san: 'b6', comment: 'Black prepares ...Bb7 to control the e4 square.' },
      { san: 'Nf3', comment: 'Develop the knight and control e5.' },
      { san: 'Bb7', comment: 'Black’s bishop eyes e4 and the long diagonal.' },
      { san: 'Nbd2', comment: 'Support the e4 square and avoid ...Bb4 pins.' },
      { san: 'Be7', comment: 'Black prepares to castle.' },
      {
        san: 'h3',
        comment: 'Prophylaxis! Give the f4 bishop an escape on h2 against ...Nh5.',
        keyIdea: 'Save the London bishop',
        arrows: [['f4', 'h2', 'green']],
      },
      { san: 'O-O', comment: 'Black castles.' },
      { san: 'Bd3', comment: 'Aim at h7 and reinforce the e4 break.', arrows: [['d3', 'e4', 'sky'], ['d3', 'h7', 'amber']] },
      { san: 'c5', comment: 'Black strikes at d4.' },
      { san: 'c3', comment: 'Maintain the rock-solid d4 anchor.' },
      { san: 'd6', comment: 'Black sets up a Hedgehog/Hippo-style formation.' },
      { san: 'O-O', comment: 'Castle kingside.' },
      { san: 'Nbd7', comment: 'Black completes development.' },
      {
        san: 'Qe2',
        comment: 'Prepare e3-e4 (or Ba6 to trade Black’s prized light-squared bishop). White enjoys more space and easier play.',
        keyIdea: 'Prepare e4 or Ba6',
        arrows: [['e3', 'e4', 'green'], ['d3', 'a6', 'sky']],
      },
    ],
  },
  {
    id: 'indian-benoni-d5',
    chapter: 'indian',
    name: 'Crushing the ...c5 Benoni Stab',
    subtitle: 'vs 1...Nf6 2. Bf4 c5 3. d5! (Tactical Gambit)',
    eco: 'A45',
    difficulty: 'Sharp',
    tags: ['Space Advantage', 'd5 Advance', 'Queen Trap'],
    summary:
      'If Black tries 2...c5 immediately after 1...Nf6, don’t play passively — push 3. d5! If Black gets greedy with ...Qb6 and ...Qxb2, White unleashes a blistering central storm.',
    keyPlans: [
      'Push 3. d5! grabbing space and cramping Black’s queenside.',
      'After 3...Qb6 4. Nc3! Qxb2 5. Bd2, Black’s queen is in serious danger and White’s e4-f4 center rolls forward.',
      'Keep developing with tempo (Rb1, Bb5+, Nf3) to overwhelm Black’s uncastled king.',
    ],
    trapsToWatch:
      'After 4. Nc3 Qxb2 5. Bd2, White threatens Rb1 trapping the queen or Nb5 forking c7!',
    moves: [
      { san: 'd4', comment: 'Claim the center.' },
      { san: 'Nf6', comment: 'Indian Defense.' },
      { san: 'Bf4', comment: 'London System.' },
      { san: 'c5', comment: 'Black tries to drag White out of standard London structures.' },
      {
        san: 'd5',
        comment: 'Seize the space immediately! Now Black’s b8 knight loses its natural c6 square.',
        keyIdea: 'Grab central space with d5!',
        arrows: [['d5', 'c6', 'green']],
      },
      {
        san: 'Qb6',
        comment: 'Black goes after the b2 pawn right away.',
        arrows: [['b6', 'b2', 'rose']],
      },
      {
        san: 'Nc3',
        comment: 'Ignore b2 and develop with deadly intent! Threatening e4 and Nb5.',
        keyIdea: 'Gambit b2 for speed',
        arrows: [['c3', 'b5', 'amber'], ['e2', 'e4', 'green']],
      },
      { san: 'Qxb2', comment: 'Black greedily snatches the pawn.' },
      {
        san: 'Bd2',
        comment: 'Defend the c3 knight and unleash the threat of Rb1! Black’s queen is suddenly in hot water.',
        keyIdea: 'Threaten Rb1 & e4',
        arrows: [['a1', 'b1', 'amber']],
      },
      { san: 'Qb6', comment: 'Black’s queen retreats before getting trapped.' },
      {
        san: 'e4',
        comment: 'Establish a colossal central pawn duo! White has a massive lead in development.',
        keyIdea: 'Monster center',
        arrows: [['e4', 'e5', 'green']],
      },
      { san: 'd6', comment: 'Black stops e5.' },
      { san: 'f4', comment: 'Prepare e5 and Nf3 — a dream Four-Pawns-Attack-style steamroller!' },
      { san: 'g6', comment: 'Black tries to fianchetto.' },
      { san: 'Nf3', comment: 'Develop with full central control.' },
      { san: 'Bg7', comment: 'Black prepares to castle.' },
      { san: 'Rb1', comment: 'Kick the queen again and claim the b-file.' },
      { san: 'Qd8', comment: 'The queen is driven all the way back home!' },
      {
        san: 'Bb5+',
        comment: 'Check! White has every piece firing while Black wasted 4 tempi with the queen.',
        keyIdea: 'Total domination',
        arrows: [['b5', 'e8', 'amber']],
      },
    ],
  },
  {
    id: 'indian-150-attack',
    chapter: 'indian',
    name: 'The 150-Attack Crossover',
    subtitle: 'vs 1...Nf6 2. Bf4 d6 3. Nf3 g6 (Qd2 + Bh6)',
    eco: 'A45',
    difficulty: 'Intermediate',
    tags: ['Bh6 Trade', 'e4 Center', 'Direct Mate Attack'],
    summary:
      'When Black plays a passive ...d6 + ...g6 setup without ...d5, White punishes it by seizing the full center with Nc3 + e4 and trading off Black’s prized fianchetto bishop via Qd2-Bh6!',
    keyPlans: [
      'Take the entire center with Nc3 and e4 whenever Black allows it.',
      'Build the Qd2 + Bf4 battery to play Bh6, stripping Black’s king of its dark-squared defender.',
      'Castle queenside or push h4-h5 for a direct checkmate attack.',
    ],
    trapsToWatch:
      'Watch out for ...Ng4 harassing your bishop before Qd2 is played — keep f3 or h3 ready.',
    moves: [
      { san: 'd4', comment: 'Control the center.' },
      { san: 'Nf6', comment: 'Indian Defense.' },
      { san: 'Bf4', comment: 'London bishop.' },
      { san: 'd6', comment: 'Black plays passively, allowing White to grab e4.' },
      { san: 'Nf3', comment: 'Develop naturally.' },
      { san: 'g6', comment: 'Black prepares ...Bg7.' },
      { san: 'Nc3', comment: 'Prepare e4 to claim the full center!', arrows: [['e2', 'e4', 'green']] },
      { san: 'Bg7', comment: 'Black fianchettoes.' },
      {
        san: 'e4',
        comment: 'Take the whole center! Since Black never played ...d5, White gets a dream setup.',
        keyIdea: 'Claim the full center',
        arrows: [['d4', 'e4', 'green']],
      },
      { san: 'O-O', comment: 'Black castles.' },
      {
        san: 'Qd2',
        comment: 'Form the famous London/150-Attack battery! Next move: Bh6 to eliminate Black’s king defender.',
        keyIdea: 'Qd2 + Bf4 battery',
        arrows: [['d2', 'h6', 'amber']],
      },
      { san: 'c6', comment: 'Black prepares queenside counterplay with ...b5.' },
      {
        san: 'Bh6',
        comment: 'Trade off the mighty g7 bishop! Black’s dark squares around the king become Swiss cheese.',
        keyIdea: 'Eliminate the g7 defender',
        arrows: [['h6', 'g7', 'amber']],
      },
      { san: 'b5', comment: 'Black tries to counterattack on the queenside.' },
      {
        san: 'Bd3',
        comment: 'Defend e4, clear the back rank for O-O or O-O-O, and prepare h4-h5!',
        keyIdea: 'Attacking harmony',
        arrows: [['h2', 'h4', 'green']],
      },
    ],
  },

  // ==================== CHAPTER 3: JOBAVA LONDON ====================
  {
    id: 'jobava-main-line',
    chapter: 'jobava',
    name: 'Jobava London Main Line',
    subtitle: '2. Nc3 Nf6 3. Bf4 e6 4. Nb5! (The c7 Fork)',
    eco: 'D00',
    difficulty: 'Essential',
    tags: ['Jobava', 'Nb5-c7 Threat', 'Dynamic'],
    summary:
      'Named after GM Baadur Jobava (and popularized by Rapport & Naroditsky), the Jobava London skips c3 and brings the knight straight to c3, leaping into b5 to wreck Black’s queenside coordination.',
    keyPlans: [
      'After 3...e6, immediately jump 4. Nb5! threatening 5. Nxc7+ winning the a8 rook.',
      'Force Black’s knight to a6 and pawn to c6, then retreat Nc3 having ruined Black’s natural ...Nc6 development.',
      'Follow up with Nf3, Ne5, and Bd3 for a vicious kingside attack.',
    ],
    trapsToWatch:
      'If Black carelessly plays 4...Bd6?, 5. Nxd6+ cxd6 gives White the bishop pair and destroys Black’s pawns!',
    moves: [
      { san: 'd4', comment: 'Central pawn.' },
      { san: 'd5', comment: 'Classical response.' },
      {
        san: 'Nc3',
        comment: 'The Jobava signature! Instead of c3, put the knight on c3 to aim at e4 and b5.',
        keyIdea: 'Jobava 2. Nc3',
        arrows: [['c3', 'b5', 'amber'], ['c3', 'e4', 'sky']],
      },
      { san: 'Nf6', comment: 'Black develops and stops e4.' },
      {
        san: 'Bf4',
        comment: 'Complete the Jobava setup! Now Nb5 + Bf4 both eye the c7 square.',
        keyIdea: 'Double pressure on c7',
        arrows: [['f4', 'c7', 'amber'], ['c3', 'b5', 'green']],
      },
      { san: 'e6', comment: 'A very natural move — which walks right into Nb5!' },
      {
        san: 'Nb5',
        comment: 'Boom! Threatens 5. Nxc7+ forking King and Rook on a8!',
        keyIdea: 'Threaten Nxc7+!',
        arrows: [['b5', 'c7', 'amber'], ['f4', 'c7', 'amber']],
      },
      { san: 'Na6', comment: 'Forced! Black must put the knight on the awkward edge of the board.' },
      { san: 'e3', comment: 'Open the diagonal for the f1 bishop and solidify d4.' },
      { san: 'c6', comment: 'Black kicks the intrusive b5 knight.' },
      {
        san: 'Nc3',
        comment: 'Mission accomplished! Black’s knight is stranded on a6 and ...c5 is now much slower.',
        keyIdea: 'Black is tangled',
        arrows: [['a6', 'c7', 'rose']],
      },
      { san: 'Nc7', comment: 'Black spends another move trying to untangle.' },
      { san: 'Nf3', comment: 'Develop rapidly and eye e5.' },
      { san: 'Bd6', comment: 'Black challenges the f4 bishop.' },
      {
        san: 'Ne5',
        comment: 'Plant the knight on e5 with tempo! Defends f4 and dominates the board.',
        keyIdea: 'Dominant e5 outpost',
        arrows: [['e5', 'f7', 'amber']],
      },
      { san: 'O-O', comment: 'Black castles.' },
      {
        san: 'Bd3',
        comment: 'Aim straight at h7! White is ready for Qf3, g4, or O-O with a huge attacking initiative.',
        keyIdea: 'Kingside attack ready',
        arrows: [['d3', 'h7', 'amber']],
      },
    ],
  },
  {
    id: 'jobava-vs-a6',
    chapter: 'jobava',
    name: 'Jobava vs ...a6 (g4-h4 Storm!)',
    subtitle: 'vs 3...a6 (Opposite-Side Castling Fireworks)',
    eco: 'D00',
    difficulty: 'Sharp',
    tags: ['g4 Pawn Storm', 'O-O-O', 'Attack'],
    summary:
      'When Black wastes a tempo on 3...a6 to stop Nb5, White unleashes a ferocious kingside pawn avalanche with g4, h4, Qf3, and O-O-O!',
    keyPlans: [
      'Punish the slow 3...a6 by launching 5. g4! immediately.',
      'Follow up with h4, Qf3, and O-O-O for a blistering kingside attack.',
      'Use the g4-g5 push to kick the f6 knight and tear open lines.',
    ],
    trapsToWatch:
      'After 5. g4, if Black plays ...Nxg4??, 6. Qxg4 wins a full piece because the knight is undefended!',
    moves: [
      { san: 'd4', comment: 'Central pawn.' },
      { san: 'd5', comment: 'Black mirrors.' },
      { san: 'Nc3', comment: 'Jobava London!' },
      { san: 'Nf6', comment: 'Black develops.' },
      { san: 'Bf4', comment: 'Eyeing c7.' },
      { san: 'a6', comment: 'Black stops Nb5, but spends a valuable opening tempo.' },
      { san: 'e3', comment: 'Solidify d4 and open the queen’s path to f3/g4.' },
      { san: 'e6', comment: 'Black prepares ...c5 or ...Bd6.' },
      {
        san: 'g4',
        comment: 'Unleash the Jobava dragon! White immediately grabs kingside space and threatens g5.',
        keyIdea: 'Immediate g4 storm!',
        arrows: [['g4', 'g5', 'amber']],
      },
      { san: 'h6', comment: 'Black tries to stop g5.' },
      {
        san: 'h4',
        comment: 'Support g5 anyway! Black’s h6 pawn becomes a hook to rip open the g-file.',
        keyIdea: 'Support g5 hook',
        arrows: [['g4', 'g5', 'green']],
      },
      { san: 'c5', comment: 'Black strikes back in the center.' },
      {
        san: 'Qf3',
        comment: 'Develop the queen aggressively, supporting g5 and clearing the d1 square for O-O-O!',
        keyIdea: 'Prepare O-O-O & g5',
        arrows: [['e1', 'c1', 'sky'], ['f3', 'g4', 'green']],
      },
      { san: 'Nc6', comment: 'Black puts pressure on d4.' },
      {
        san: 'O-O-O',
        comment: 'Castle queenside and defend d4 with the rook! White’s attack on the kingside arrives first.',
        keyIdea: 'Opposite-side castling attack',
        arrows: [['d1', 'd4', 'green'], ['g4', 'g5', 'amber']],
      },
    ],
  },
  {
    id: 'jobava-vs-c5',
    chapter: 'jobava',
    name: 'Jobava vs Immediate ...c5',
    subtitle: 'vs 3...c5 (Sharp Central Tension)',
    eco: 'D00',
    difficulty: 'Intermediate',
    tags: ['Ne5 Outpost', 'e3-exd4', 'Dynamic'],
    summary:
      'Black’s sharpest test of the Jobava is 3...c5. White calmly plays e3, recaptures exd4, plants a powerful knight on e5, and prepares a kingside storm with f3 and g4.',
    keyPlans: [
      'Recapture exd4 after ...cxd4 to open lines for both bishops.',
      'Plant Ne5 as soon as Black plays ...Nc6.',
      'Use Qd2 and f3 to reinforce e5 and prepare O-O-O + g4.',
    ],
    trapsToWatch:
      'If Black plays 4...Qb6 directly, 5. Nb5! Na6 6. dxc5 Qxc5 gives White a huge lead in development.',
    moves: [
      { san: 'd4', comment: 'Claim the center.' },
      { san: 'd5', comment: 'Black mirrors.' },
      { san: 'Nc3', comment: 'Jobava London.' },
      { san: 'Nf6', comment: 'Develops knight.' },
      { san: 'Bf4', comment: 'Active bishop.' },
      { san: 'c5', comment: 'Black’s most principled counterstrike against the Jobava.' },
      { san: 'e3', comment: 'Defend d4 and prepare Nb5 if Black isn’t careful.' },
      { san: 'cxd4', comment: 'Black trades in the center.' },
      { san: 'exd4', comment: 'Open the e-file and keep both bishops razor-sharp.' },
      { san: 'a6', comment: 'Black stops Nb5 before developing the knight.' },
      { san: 'Nf3', comment: 'Develop and eye the e5 square.' },
      { san: 'Nc6', comment: 'Black develops actively.' },
      {
        san: 'Ne5',
        comment: 'Jump straight into the e5 outpost! Puts instant pressure on c6 and the kingside.',
        keyIdea: 'Seize e5 immediately',
        arrows: [['e5', 'c6', 'green']],
      },
      { san: 'e6', comment: 'Black solidifies the center.' },
      { san: 'Qd2', comment: 'Prepare O-O-O and support Bf4.' },
      { san: 'Bb4', comment: 'Black pins the c3 knight to threaten ...Ne4.' },
      {
        san: 'f3',
        comment: 'Unpin cleanly, stop ...Ne4 forever, and prepare g4 + O-O-O! White is completely in control.',
        keyIdea: 'Blunt ...Ne4 & launch g4',
        arrows: [['f3', 'e4', 'green'], ['e1', 'c1', 'sky']],
      },
    ],
  },

  // ==================== CHAPTER 4: ANTI-LONDON & UNORTHODOX ====================
  {
    id: 'anti-dutch-defense',
    chapter: 'anti',
    name: 'vs Dutch Defense (1...f5)',
    subtitle: 'Clean Positional Clamp Against ...f5',
    eco: 'A80',
    difficulty: 'Essential',
    tags: ['Anti-Dutch', 'e5 Control', 'c4 Expansion'],
    summary:
      'The London System is a nightmare for Dutch Defense players! By placing the bishop on f4 and playing e3, Nf3, Bd3, and c4, White takes total control of the weak e5 square.',
    keyPlans: [
      'Meet 1...f5 with 2. Bf4! Immediately controlling the weakened e5 and c7 squares.',
      'Play h3 to preserve your f4 bishop, then strike with c4 to gain queenside space.',
      'Never let Black achieve a free ...e5 pawn break.',
    ],
    trapsToWatch:
      'Be ready to meet ...Ne4 with Nbd2 or Bxe4 — keeping strict control over the e5 square.',
    moves: [
      { san: 'd4', comment: 'Claim the center.' },
      { san: 'f5', comment: 'The Dutch Defense — Black fights for e4 at the cost of weakening the e5 square and kingside.' },
      {
        san: 'Bf4',
        comment: 'Instant London bishop! Immediately clamps down on the e5 square.',
        keyIdea: 'Clamp down on e5',
        arrows: [['f4', 'e5', 'green']],
      },
      { san: 'Nf6', comment: 'Black develops and eyes e4.' },
      { san: 'e3', comment: 'Solidify d4 and open f1-a6.' },
      { san: 'e6', comment: 'Classical Dutch setup.' },
      { san: 'Nf3', comment: 'Develop the knight and control e5.' },
      { san: 'Be7', comment: 'Black prepares to castle.' },
      { san: 'h3', comment: 'Give the f4 bishop a retreat on h2 and prevent ...Ng4.' },
      { san: 'O-O', comment: 'Black castles.' },
      { san: 'Bd3', comment: 'Aim at the weakened kingside and guard e4.', arrows: [['d3', 'h7', 'amber']] },
      { san: 'b6', comment: 'Black prepares ...Bb7 to fight for e4.' },
      { san: 'O-O', comment: 'White castles safely.' },
      { san: 'Bb7', comment: 'Black completes the fianchetto.' },
      {
        san: 'c4',
        comment: 'Grab space in the center and queenside! Since Black’s f-pawn moved, White’s c4 + Nc3/Nbd2 plan is super strong.',
        keyIdea: 'Expand with c4',
        arrows: [['c4', 'd5', 'green']],
      },
      { san: 'Ne4', comment: 'Black plants a knight on e4.' },
      {
        san: 'Nbd2',
        comment: 'Challenge the e4 knight calmly! White will soon play Qc2 and win the central battle.',
        keyIdea: 'Challenge the e4 outpost',
        arrows: [['d2', 'e4', 'green']],
      },
    ],
  },
  {
    id: 'anti-old-benoni',
    chapter: 'anti',
    name: 'vs Old Benoni (1...c5)',
    subtitle: 'Punishing 1...c5 with 2. d5! & Central Domination',
    eco: 'A43',
    difficulty: 'Intermediate',
    tags: ['Space Advantage', 'd5 Wedge', 'Light-Square Control'],
    summary:
      'When Black tries to dodge the London on move 1 with 1...c5, push 2. d5! White builds a commanding space advantage, trades off Black’s good dark-squared bishop, and dominates the board.',
    keyPlans: [
      'Always punish 1...c5 with 2. d5! Never allow ...cxd4.',
      'After 2...e5 3. e4 d6, put knights on c3 and f3 and guard the f4/g5 squares.',
      'Trade Black’s good bishop (...Bg5) and deliver Bb5+ to lock in a lasting positional advantage.',
    ],
    trapsToWatch:
      'Don’t autopilot 2. Bf4?? after 1...c5 — 2...cxd4 3. Qxd4 Nc6 gives Black instant tempo and a huge center!',
    moves: [
      { san: 'd4', comment: 'Open centrally.' },
      { san: 'c5', comment: 'The Old Benoni — trying to trick London players into autopilot.' },
      {
        san: 'd5',
        comment: 'Grab space immediately! Never let Black trade off your d4 pawn for their flank c-pawn.',
        keyIdea: 'Push d5! Don’t autopilot Bf4',
        arrows: [['d5', 'c6', 'green']],
      },
      { san: 'e5', comment: 'Black locks the center (Czech Benoni style).' },
      {
        san: 'e4',
        comment: 'Claim a rock-solid central wedge! White has far more space.',
        keyIdea: 'Central pawn wedge',
        arrows: [['d5', 'e4', 'green']],
      },
      { san: 'd6', comment: 'Black supports e5.' },
      { san: 'Nc3', comment: 'Develop naturally and control d5.' },
      { san: 'Be7', comment: 'Black aims to trade off their bad dark-squared bishop via ...Bg5.' },
      { san: 'Nf3', comment: 'Develop the kingside knight.' },
      { san: 'Bg4', comment: 'Black pins the f3 knight.' },
      { san: 'h3', comment: 'Put the question to the bishop immediately.' },
      { san: 'Bxf3', comment: 'Black gives up the bishop pair.' },
      { san: 'Qxf3', comment: 'Recapture with the queen, keeping the kingside pawns intact.' },
      { san: 'Bg5', comment: 'Black offers to trade the remaining dark-squared bishops.' },
      { san: 'Bxg5', comment: 'Happy to trade! Now Black has zero dark-squared control and a terrible knight structure.' },
      { san: 'Qxg5', comment: 'Black recaptures.' },
      {
        san: 'Bb5+',
        comment: 'Deliver check with tempo, forcing Black’s king or knight into an awkward square. White is clearly better!',
        keyIdea: 'Seize the dark squares',
        arrows: [['b5', 'e8', 'amber']],
      },
    ],
  },
  {
    id: 'anti-englund-gambit',
    chapter: 'anti',
    name: 'Refuting the Englund Gambit (1...e5?!)',
    subtitle: 'Crushing the Most Common Online Bullet/Blitz Trap',
    eco: 'A40',
    difficulty: 'Essential',
    tags: ['Trap Refutation', 'Free Pawn', 'Tactical'],
    summary:
      'Every 1. d4 player faces the cheeky Englund Gambit (1...e5?!) online. Know this exact 9-move sequence and you will be completely winning out of the opening every single time!',
    keyPlans: [
      'Accept the free pawn with 2. dxe5 and develop cleanly with 3. Nf3 and 4. Bf4.',
      'Meet 4...Qb4+ with 5. Bd2! Do NOT panic about b2 — after 5...Qxb2 6. Nc3! White is crushing.',
      'After 6...Bb4 7. Rb1 Qa3 8. Rb3! Qa5 9. e4, Black’s queen is chased around while White is up a huge lead in development.',
    ],
    trapsToWatch:
      'NEVER play 6. Bc3?? against 5...Qxb2 — 6...Bb4! pins and wins your bishop and rook! Always play 6. Nc3!!',
    moves: [
      { san: 'd4', comment: 'Open with d4.' },
      { san: 'e5', comment: 'The Englund Gambit! A dubious trap aimed at catching London players off guard.' },
      {
        san: 'dxe5',
        comment: 'Take the free central pawn! Always accept the Englund Gambit.',
        keyIdea: 'Accept the free pawn',
        arrows: [['d4', 'e5', 'green']],
      },
      { san: 'Nc6', comment: 'Black attacks the e5 pawn.' },
      { san: 'Nf3', comment: 'Defend e5 while developing.' },
      { san: 'Qe7', comment: 'Black piles up on e5 and sets the ...Qb4+ trap.' },
      {
        san: 'Bf4',
        comment: 'The London bishop defends e5 AND develops! Now Black’s trap begins.',
        keyIdea: 'Defend e5 with Bf4',
        arrows: [['f4', 'e5', 'green']],
      },
      {
        san: 'Qb4+',
        comment: 'The famous Englund fork! Black checks the king and attacks both f4 and b2.',
        arrows: [['b4', 'e1', 'rose'], ['b4', 'f4', 'rose'], ['b4', 'b2', 'rose']],
      },
      {
        san: 'Bd2',
        comment: 'Calmly block the check and save the bishop! Offer the b2 pawn as bait.',
        keyIdea: 'Block with Bd2!',
        arrows: [['d2', 'b4', 'green']],
      },
      { san: 'Qxb2', comment: 'Black takes b2, hoping you blunder 6. Bc3?? Bb4!.' },
      {
        san: 'Nc3',
        comment: 'THE KEY MOVE! Do NOT play Bc3??. Nc3 defends a1, threatens Rb1 + Nd5, and completely refutes the gambit!',
        keyIdea: '6. Nc3!! refutes the trap',
        arrows: [['c3', 'd5', 'amber'], ['a1', 'b1', 'sky']],
      },
      { san: 'Bb4', comment: 'Black pins the c3 knight, desperately trying to keep the attack alive.' },
      {
        san: 'Rb1',
        comment: 'Kick the queen and claim the b-file!',
        keyIdea: 'Chase the queen',
        arrows: [['b1', 'b2', 'green']],
      },
      { san: 'Qa3', comment: 'Black’s queen must stay near the b4 bishop.' },
      {
        san: 'Rb3',
        comment: 'Chase the queen again! If ...Qa5, 9. a3 or 9. e4 leaves White completely winning (+2.5).',
        keyIdea: 'Relentless tempo',
        arrows: [['b3', 'a3', 'green']],
      },
      { san: 'Qa5', comment: 'Black retreats again.' },
      {
        san: 'e4',
        comment: 'Claim the center and prepare a3 + Nd5! White is up a clean pawn with a winning attack.',
        keyIdea: 'Winning advantage (+2.5)',
        arrows: [['a2', 'a3', 'green'], ['c3', 'd5', 'amber']],
      },
    ],
  },
  {
    id: 'anti-ne7-kingside-storm',
    chapter: 'anti',
    name: 'Middlegame Attack vs ...Ne7',
    subtitle: 'Converting the Classical London into a Direct Mate Attack',
    eco: 'D02',
    difficulty: 'Intermediate',
    tags: ['Qf3-Qh3', 'Ne5 Outpost', 'Attacking Plan'],
    summary:
      'Learn the signature middlegame attacking plan of the London System! When Black plays ...Ne7 to challenge your e5 knight or reroute to f5, White swings Qf3 and prepares a devastating kingside assault.',
    keyPlans: [
      'Maintain the e5 knight with f4 — never volunteer to trade it.',
      'Swing Qf3 to aim at h3/h5 and clear the back rank for your rooks.',
      'Follow up with Bh4, g4, or Qh3 to overwhelm Black’s kingside.',
    ],
    trapsToWatch:
      'If Black plays ...Nf5 trying to hit e3 and g3, you can calmly meet it with Bf2 or Qf3-Qh3 with a roaring attack.',
    moves: [
      { san: 'd4', comment: 'Central pawn.' },
      { san: 'Nf6', comment: 'Develops knight.' },
      { san: 'Bf4', comment: 'London bishop.' },
      { san: 'd5', comment: 'Classical center.' },
      { san: 'e3', comment: 'Solidify d4.' },
      { san: 'c5', comment: 'Black challenges d4.' },
      { san: 'c3', comment: 'Complete the pyramid.' },
      { san: 'Nc6', comment: 'Black develops.' },
      { san: 'Nd2', comment: 'Support e4 and f3.' },
      { san: 'e6', comment: 'Black prepares ...Bd6.' },
      { san: 'Ngf3', comment: 'Eyeing e5.' },
      { san: 'Bd6', comment: 'Challenging the f4 bishop.' },
      { san: 'Bg3', comment: 'Retreat to g3 for the open h-file motif.' },
      { san: 'O-O', comment: 'Black castles.' },
      { san: 'Bd3', comment: 'Aim at h7.' },
      { san: 'b6', comment: 'Black prepares ...Bb7.' },
      { san: 'Ne5', comment: 'Plant the knight on e5!' },
      { san: 'Bb7', comment: 'Black completes queenside development.' },
      { san: 'f4', comment: 'Cement the e5 knight forever.' },
      { san: 'Ne7', comment: 'Black plans ...Nf5 to harass g3 and e3.' },
      {
        san: 'Qf3',
        comment: 'The hallmark London attacking swing! Keeps g3/e3 flexible and prepares Bh4, Qh3, or g4-g5.',
        keyIdea: 'The Qf3 attacking swing',
        arrows: [['f3', 'h3', 'amber'], ['g3', 'h4', 'sky']],
      },
    ],
  },
];

export interface BookMoveEntry {
  san: string;
  variationIds: string[];
  variationNames: string[];
  comment: string;
}

// Normalize FEN to first 4 fields (position, turn, castling, en passant) for transposition matching
export function normalizeFen(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

let cachedBook: Map<string, BookMoveEntry[]> | null = null;

export function getPositionBook(): Map<string, BookMoveEntry[]> {
  if (cachedBook) return cachedBook;
  const book = new Map<string, BookMoveEntry[]>();

  for (const variation of VARIATIONS) {
    const chess = new Chess();
    for (const move of variation.moves) {
      const key = normalizeFen(chess.fen());
      const existing = book.get(key) ?? [];
      const found = existing.find((e) => e.san === move.san);
      if (found) {
        if (!found.variationIds.includes(variation.id)) {
          found.variationIds.push(variation.id);
          found.variationNames.push(variation.name);
        }
      } else {
        existing.push({
          san: move.san,
          variationIds: [variation.id],
          variationNames: [variation.name],
          comment: move.comment,
        });
      }
      book.set(key, existing);
      const result = chess.move(move.san);
      if (!result) {
        console.error(`Illegal move ${move.san} in variation ${variation.id} at ${chess.fen()}`);
        break;
      }
    }
  }

  cachedBook = book;
  return book;
}

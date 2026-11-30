# Character library

Every character in a video is a CC0 glTF model from `library/characters/`. Pick one for an asset with `"model": "<pack>/<Model>"` in the asset spec, or steer the automatic choice with `"tags": ["female", "suit"]`. Pictures: `docs/characters/<pack>-<page>.png` (`node tools/characters.mjs gallery`).

| pack | models | licence | look | author | source |
|---|---|---|---|---|---|
| `_doc` | 0 | undefined | undefined | undefined | undefined |
| `kenney-blocky` | 8 | CC0-1.0 | voxel | Kenney | https://opengameart.org/content/blocky-characters |
| `kenney-mini` | 20 | CC0-1.0 | toy | Kenney | https://kenney.nl/assets/mini-characters |
| `kenney-animated` | 12 | CC0-1.0 | lowpoly | Kenney | https://opengameart.org/content/animated-characters |
| `kaykit-adventurers` | 5 | CC0-1.0 | lowpoly | Kay Lousberg (KayKit) | https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0 |
| `kaykit-skeletons` | 4 | CC0-1.0 | lowpoly | Kay Lousberg (KayKit) | https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0 |
| `vuena-blocky` | 8 | CC0-1.0 | lowpoly | Vuena | https://github.com/Vuena/free-low-poly-characters-cc0 |
| `vuena-animals` | 3 | CC0-1.0 | toy | Vuena | https://github.com/Vuena/free-low-poly-animals-cc0 |
| `vuena-monsters` | 3 | CC0-1.0 | toy | Vuena | https://github.com/Vuena/free-game-assets-mega-starter-cc0 |
| `quaternius-ultimate` | 47 | CC0-1.0 | lowpoly | Quaternius | https://opengameart.org/content/animated-characters-pack |
| `quaternius-rpg` | 6 | CC0-1.0 | lowpoly | Quaternius | https://opengameart.org/content/lowpoly-rpg-characters |
| `quaternius-cute-monsters` | 21 | CC0-1.0 | toy | Quaternius | https://opengameart.org/content/textured-cute-monster-pack |
| `quaternius-farm-animals` | 7 | CC0-1.0 | lowpoly | Quaternius | https://opengameart.org/content/lowpoly-animated-farm-animal-pack |
| `quaternius-robot` | 1 | CC0-1.0 | lowpoly | Quaternius | https://opengameart.org/content/lowpoly-animated-robot |
| `myth-cast` | 11 | CC0-1.0 | custom | me | Derived in Blender from Quaternius Ultimate Animated Character Pack (CC0-1.0) |
| `indian-politics-cast` | 2 | CC0-1.0 | custom | me |  |
| `indian-politics-props` | 3 | CC0-1.0 | custom | me |  |
| `stickman` | 7 | CC0-1.0 | stickman | Shorts Studio | Generated in Blender (tools/blender/make_stickman.py) |
| `folk-puppet` | 7 | CC0-1.0 | folk-puppet | Shorts Studio | Generated in Blender (tools/blender/make_folk_puppet.py) |

## Blocky Characters (`kenney-blocky`)

`character-a`, `character-b`, `character-c`, `character-d`, `character-e`, `character-f`, `character-g`, `character-h`

Clips (first model): static, idle, walk, sprint, sit, drive, die, pick-up, emote-yes, emote-no, holding-right, holding-left, holding-both, holding-right-shoot

## Mini Characters (`kenney-mini`)

`character-alien`, `character-female-a`, `character-female-b`, `character-female-c`, `character-female-d`, `character-female-e`, `character-female-f`, `character-knight`, `character-male-a`, `character-male-b`, `character-male-c`, `character-male-d`, `character-male-e`, `character-male-f`, `character-male-g`, `character-raider`, `character-robot`, `character-soldier`, `character-worker`, `character-zombie`

Clips (first model): static, idle, walk, sprint, jump, fall, crouch, sit, drive, die, pick-up, emote-yes, emote-no, holding-right

## Animated Characters 1-3 (`kenney-animated`)

`s1-survivorFemaleA`, `s1-survivorMaleB`, `s1-zombieA`, `s1-zombieC`, `s2-criminalMaleA`, `s2-cyborgFemaleA`, `s2-skaterFemaleA`, `s2-skaterMaleA`, `s3-humanFemaleA`, `s3-humanMaleA`, `s3-zombieFemaleA`, `s3-zombieMaleA`

Clips (first model): Idle, Jump, Run, idle, jump, run

## Adventurers (`kaykit-adventurers`)

`Barbarian`, `Knight`, `Mage`, `Rogue`, `Rogue_Hooded`

Clips (first model): 1H_Melee_Attack_Chop, 1H_Melee_Attack_Slice_Diagonal, 1H_Melee_Attack_Slice_Horizontal, 1H_Melee_Attack_Stab, 1H_Ranged_Aiming, 1H_Ranged_Reload, 1H_Ranged_Shoot, 1H_Ranged_Shooting, 2H_Melee_Attack_Chop, 2H_Melee_Attack_Slice, 2H_Melee_Attack_Spin, 2H_Melee_Attack_Spinning, 2H_Melee_Attack_Stab, 2H_Melee_Idle

## Skeletons (`kaykit-skeletons`)

`Skeleton_Mage`, `Skeleton_Minion`, `Skeleton_Rogue`, `Skeleton_Warrior`

Clips (first model): 1H_Melee_Attack_Chop, 1H_Melee_Attack_Jump_Chop, 1H_Melee_Attack_Slice_Diagonal, 1H_Melee_Attack_Slice_Horizontal, 1H_Melee_Attack_Stab, 1H_Ranged_Aiming, 1H_Ranged_Reload, 1H_Ranged_Shoot, 1H_Ranged_Shooting, 2H_Melee_Attack_Chop, 2H_Melee_Attack_Slice, 2H_Melee_Attack_Spin, 2H_Melee_Attack_Spinning, 2H_Melee_Attack_Stab

## Free Low-Poly Characters (`vuena-blocky`)

`blocky_01_hero`, `blocky_03_knight`, `blocky_05_wizard`, `blocky_06_pirate`, `blocky_07_astronaut`, `blocky_08_robot`, `blocky_09_zombie`, `blocky_19_princess`

Clips (first model): idle, walk, run, jump, fall, wave, punch, death, cheer, dance

## Free Low-Poly Animals (`vuena-animals`)

`animal_cat`, `animal_fox`, `animal_owl`

Clips (first model): idle, idle_alt, walk, run, jump, eat, sit, sleep, attack, call, hit, death

## Free Halloween Monsters (`vuena-monsters`)

`monster_01_pumpkinhead`, `monster_03_ghost`, `monster_10_skeleton`

Clips (first model): idle, walk, run, jump, fall, wave, attack_1, attack_2, hit, death, roar, spawn

## Ultimate Animated Character Pack (`quaternius-ultimate`)

`BlueSoldier_Female`, `BlueSoldier_Male`, `Casual2_Female`, `Casual2_Male`, `Casual3_Female`, `Casual3_Male`, `Casual_Bald`, `Casual_Female`, `Casual_Male`, `Chef_Female`, `Chef_Male`, `Cow`, `Cowboy_Female`, `Cowboy_Male`, `Doctor_Female_Old`, `Doctor_Female_Young`, `Doctor_Male_Old`, `Doctor_Male_Young`, `Elf`, `Goblin_Female`, `Goblin_Male`, `Kimono_Female`, `Kimono_Male`, `Knight_Golden_Female`, `Knight_Golden_Male`, `Knight_Male`, `Ninja_Female`, `Ninja_Male`, `Ninja_Sand`, `Ninja_Sand_Female`, `OldClassy_Female`, `OldClassy_Male`, `Pirate_Female`, `Pirate_Male`, `Pug`, `Soldier_Female`, `Soldier_Male`, `Suit_Female`, `Suit_Male`, `Viking_Female`, `Viking_Male`, `Witch`, `Wizard`, `Worker_Female`, `Worker_Male`, `Zombie_Female`, `Zombie_Male`

Clips (first model): Defeat, Idle, PickUp, Punch, RecieveHit, Shoot_OneHanded, SitDown, StandUp, Victory, Walk, Walk_Carry

## RPG Characters (`quaternius-rpg`)

`Cleric`, `Monk`, `Ranger`, `Rogue`, `Warrior`, `Wizard`

Clips (first model): Attack_Idle, Death, Idle, Idle_Weapon, PickUp, Punch, RecieveHit, RecieveHit_Attacking, Roll, Run, Run_Weapon, Spell1, Spell2, Staff_Attack

## Cute Animated Monsters (`quaternius-cute-monsters`)

`Alien`, `Alien_Tall`, `Bat`, `Bee`, `Cactus`, `Chicken`, `Crab`, `Cthulhu`, `Cyclops`, `Deer`, `Demon`, `Ghost`, `GreenDemon`, `Mushroom`, `Panda`, `Penguin`, `Pig`, `Skull`, `Tree`, `YellowDragon`, `Yeti`

Clips (first model): Bite_Front, Bite_InPlace, Dance, Death, HitRecieve, Idle, Jump, No, Walk, Yes

## Farm Animals (`quaternius-farm-animals`)

`Cow`, `Horse`, `Llama`, `Pig`, `Pug`, `Sheep`, `Zebra`

Clips (first model): Death, Idle, Jump, Run, Walk, WalkSlow

## Animated Robot (`quaternius-robot`)

`Robot`

Clips (first model): Robot_Dance, Robot_Death, Robot_Idle, Robot_Jump, Robot_No, Robot_Punch, Robot_Running, Robot_Sitting, Robot_Standing, Robot_ThumbsUp, Robot_WalkJump, Robot_Walking, Robot_Wave, Robot_Yes

## myth-cast (`myth-cast`)

`Abhimanyu`, `Arjuna`, `Bhima`, `Drona`, `Jayadratha`, `Krishna`, `Soldier`, `Subhadra`, `SubhadraAsleep`, `SubhadraPregnant`, `Yudhishthira`

Clips (first model): Defeat, Idle, PickUp, Punch, RecieveHit, Shoot_OneHanded, SitDown, StandUp, Victory, Walk, Walk_Carry

## indian-politics-cast (`indian-politics-cast`)

`neta`, `woman-mp`

Clips (first model): Idle, idle, jump, Jump, run, Run

## indian-politics-props (`indian-politics-props`)

`bill-dossier`, `freeze-clock`, `sansad-gate`

Clips (first model): none (static)

## Stickman Characters (`stickman`)

`Stickman`, `Stickman_Female`, `Stickman_Hero`, `Stickman_King`, `Stickman_Knight`, `Stickman_Suit`, `Stickman_Wizard`

Clips (first model): Idle, Walk, Run, Jump, Wave, Point, Death, Hit, Sit, No

## Folk Puppet Characters (`folk-puppet`)

`FolkPuppet`, `FolkPuppet_Female`, `FolkPuppet_King`, `FolkPuppet_Sage`, `FolkPuppet_Scholar`, `FolkPuppet_Soldier`, `FolkPuppet_Warrior`

Clips (first model): Idle, Walk, Run, Jump, Wave, Point, Death, Hit, Sit, No

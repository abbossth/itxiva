import type { ComponentType } from "react";
import type { GiftArt } from "@/lib/gifts";
import { ChessCrown, CrystalCastle, Dragon, Phoenix, RingedPlanet, Star2027 } from "./art-a";
import { Astrolabe, GoldenJug, JewelEgg, Minaret, PocketWatch } from "./art-b";
import { FlagshipPhone, Hypercar, LuxWatch, PrivateJet, SupercarRed, SupercarYellow, Yacht } from "./art-c";

/** Noyob (afsonaviy va mifik) sovg'alarning batafsil chizmalari */
export const TREASURE_ART: Partial<Record<GiftArt, ComponentType<{ still: boolean }>>> = {
  "star-2027": Star2027,
  "chess-crown": ChessCrown,
  "ringed-planet": RingedPlanet,
  "crystal-castle": CrystalCastle,
  phoenix: Phoenix,
  dragon: Dragon,
  "golden-jug": GoldenJug,
  "pocket-watch": PocketWatch,
  minaret: Minaret,
  "jewel-egg": JewelEgg,
  astrolabe: Astrolabe,
  "flagship-phone": FlagshipPhone,
  "lux-watch": LuxWatch,
  "supercar-yellow": SupercarYellow,
  "supercar-red": SupercarRed,
  hypercar: Hypercar,
  yacht: Yacht,
  "private-jet": PrivateJet,
};

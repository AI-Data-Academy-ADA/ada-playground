import { VT323 } from "next/font/google";

/** Terminal look shared by the game and its card on the table. */
export const terminalFont = VT323({ weight: "400", subsets: ["latin"] });

export const LOGO = `
EEEEEE  LL      IIII  ZZZZZZZ   AAAAA
EE      LL       II       ZZ   AA   AA
EEEEE   LL       II     ZZZ    AAAAAAA
EE      LL       II    ZZ      AA   AA
EEEEEE  LLLLLL  IIII  ZZZZZZZ  AA   AA`.slice(1);

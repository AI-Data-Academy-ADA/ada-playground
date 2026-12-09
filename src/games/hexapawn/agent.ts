// Hexapawn and a matchbox agent that learns it with reinforcement learning.
//
// Hexapawn (Martin Gardner, 1962) is played on a 3×3 board with three pawns each.
// Pawns move one square forward onto an empty square, or one square diagonally forward
// to capture. You win by reaching the far row, by capturing all enemy pawns, or when the
// opponent cannot move.
//
// The agent is Gardner's "matchbox machine": for every position it has to move in, it
// keeps a matchbox with one bead per legal move and draws a bead at random. When it loses
// a game, it removes the bead of its last move, so it never plays that move again. If a
// matchbox runs empty, the agent resigns there – and the move that led to it is removed.
// Wins change nothing. Like Gardner, a position and its mirror image share one matchbox:
// that makes 24 matchboxes instead of 37, and the agent learns faster. Black can always win Hexapawn, so the agent ends up unbeatable.

export type Player = "white" | "black";
/** "W" white pawn (the user), "B" black pawn (the agent), "." empty. */
export type Cell = "W" | "B" | ".";
/** 9 cells, row by row. Row 0 is the agent's side (top), row 2 the user's side (bottom). */
export type Board = string;

export type Move = { from: number; to: number };

export const SIZE = 3;
export const START: Board = "BBB" + "..." + "WWW";

const PAWN: Record<Player, Cell> = { white: "W", black: "B" };
const other = (player: Player): Player => (player === "white" ? "black" : "white");
/** White moves up (towards row 0), black moves down. */
const FORWARD: Record<Player, number> = { white: -1, black: 1 };
const GOAL_ROW: Record<Player, number> = { white: 0, black: SIZE - 1 };

export const rowOf = (i: number) => Math.floor(i / SIZE);
export const colOf = (i: number) => i % SIZE;
export const moveKey = (m: Move) => `${m.from}-${m.to}`;

export function legalMoves(board: Board, player: Player): Move[] {
  const moves: Move[] = [];
  const own = PAWN[player];
  const enemy = PAWN[other(player)];
  for (let from = 0; from < board.length; from++) {
    if (board[from] !== own) continue;
    const row = rowOf(from) + FORWARD[player];
    if (row < 0 || row >= SIZE) continue;
    const col = colOf(from);
    if (board[row * SIZE + col] === ".") moves.push({ from, to: row * SIZE + col });
    for (const c of [col - 1, col + 1]) {
      if (c >= 0 && c < SIZE && board[row * SIZE + c] === enemy) moves.push({ from, to: row * SIZE + c });
    }
  }
  return moves;
}

export function applyMove(board: Board, move: Move): Board {
  const cells = board.split("");
  cells[move.to] = cells[move.from];
  cells[move.from] = ".";
  return cells.join("");
}

/** The three ways to win: reach the far row, capture every enemy pawn, or leave the enemy without a move. */
export type WinReason = "reachedGoal" | "capturedAll" | "blocked";

/**
 * Whether `mover` won with the move that led to `board`, and by which rule.
 * Null if the game goes on. Only the player who just moved can win.
 */
export function winAfterMove(board: Board, mover: Player): WinReason | null {
  const opponent = other(mover);
  const reachedGoal = [...board].some((cell, i) => cell === PAWN[mover] && rowOf(i) === GOAL_ROW[mover]);
  if (reachedGoal) return "reachedGoal";
  if (!board.includes(PAWN[opponent])) return "capturedAll";
  if (legalMoves(board, opponent).length === 0) return "blocked";
  return null;
}

/* ---------- Mirror images ---------- */

const mirrorIndex = (i: number) => rowOf(i) * SIZE + (SIZE - 1 - colOf(i));
export const mirrorBoard = (board: Board): Board => [...board].map((_, i) => board[mirrorIndex(i)]).join("");
export const mirrorMove = (m: Move): Move => ({ from: mirrorIndex(m.from), to: mirrorIndex(m.to) });

/**
 * The position a matchbox is stored under: of a board and its mirror image, the one
 * that sorts first. `mirrored` says whether the board had to be flipped to get there.
 */
export function canonical(board: Board): { board: Board; mirrored: boolean } {
  const flipped = mirrorBoard(board);
  return flipped < board ? { board: flipped, mirrored: true } : { board, mirrored: false };
}

/* ---------- The agent's beliefs: one matchbox per position (and its mirror image) ---------- */

export type Bead = { move: Move; beads: number };
export type Matchbox = { board: Board; options: Bead[] };
/** Matchboxes in the order the agent first met their position, stored in canonical orientation. */
export type Beliefs = Matchbox[];

/** One decision the agent made in the current game, as it happened on the real board. */
export type Decision = { board: Board; move: Move };

export const createInitialBeliefs = (): Beliefs => [];

const flipBox = (box: Matchbox): Matchbox => ({
  board: mirrorBoard(box.board),
  options: box.options.map((o) => ({ ...o, move: mirrorMove(o.move) })),
});

/**
 * The matchbox for `board`, turned to match it: if the box is stored as the mirror
 * image, board and moves are flipped back. Undefined if the agent never saw the position.
 */
export function findMatchbox(beliefs: Beliefs, board: Board): (Matchbox & { mirrored: boolean }) | undefined {
  const key = canonical(board);
  const box = beliefs.find((b) => b.board === key.board);
  if (!box) return undefined;
  return { ...(key.mirrored ? flipBox(box) : box), mirrored: key.mirrored };
}

/** Returns the beliefs with a matchbox for `board`, adding a fresh one if the agent never saw it. */
export function withMatchbox(beliefs: Beliefs, board: Board): Beliefs {
  const key = canonical(board).board;
  if (beliefs.some((b) => b.board === key)) return beliefs;
  const options = legalMoves(key, "black").map((move) => ({ move, beads: 1 }));
  return [...beliefs, { board: key, options }];
}

/** Draws a bead from the matchbox. Null means the box is empty: the agent resigns. */
export function chooseMove(box: Matchbox, random: () => number = Math.random): Move | null {
  const total = box.options.reduce((sum, o) => sum + o.beads, 0);
  if (total === 0) return null;
  let r = random() * total;
  for (const option of box.options) {
    r -= option.beads;
    if (r < 0) return option.move;
  }
  return box.options.findLast((o) => o.beads > 0)!.move;
}

/**
 * Punishes a lost game: removes the bead of the agent's last move.
 * Returns the new beliefs and the decision that was punished (null if there was none).
 */
export function learnFromLoss(beliefs: Beliefs, history: Decision[]): { beliefs: Beliefs; punished: Decision | null } {
  const last = history.at(-1);
  if (!last) return { beliefs, punished: null };
  const key = canonical(last.board);
  const lostMove = moveKey(key.mirrored ? mirrorMove(last.move) : last.move);
  const next = beliefs.map((box) =>
    box.board !== key.board
      ? box
      : {
          ...box,
          options: box.options.map((o) =>
            moveKey(o.move) === lostMove ? { ...o, beads: Math.max(0, o.beads - 1) } : o,
          ),
        },
  );
  return { beliefs: next, punished: last };
}

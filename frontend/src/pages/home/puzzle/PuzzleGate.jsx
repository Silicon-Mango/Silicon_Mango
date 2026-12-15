/*
 * Interactive NGO Ecosystem Puzzle Gateway (legacy index.html: <body class="puzzle-active">, the
 * "Immediate Session Check" script, div#puzzleOverlay and the puzzle controller script).
 *
 * Owns <body class="puzzle-active"> (scroll lock, also read by the header and the home page's smooth
 * scroll): set before first paint while the puzzle is shown, removed when the website is unlocked
 * and always when the page unmounts. Returning visitors who solved or skipped the puzzle in this
 * browser session skip the overlay entirely, unless the URL asks for it with #puzzle.
 */
import { useState } from "react";
import { useDocumentClass } from "@/hooks/useDocumentClass";
import PuzzleOverlay from "./PuzzleOverlay";
import { SOLVED_KEY, usePuzzle } from "./usePuzzle";

function solvedThisSession() {
  try {
    return sessionStorage.getItem(SOLVED_KEY) === "true" && window.location.hash !== "#puzzle";
  } catch {
    return false;
  }
}

export default function PuzzleGate() {
  const [bypassed] = useState(solvedThisSession);
  const puzzle = usePuzzle(!bypassed);

  useDocumentClass(bypassed || puzzle.unlocked ? "" : "puzzle-active");

  return bypassed ? null : <PuzzleOverlay {...puzzle} />;
}

"use client";

import { useEffect } from "react";

/**
 * Console signature for the curious. Two quiet lines, no tracking, no
 * third parties — the same spirit as the rest of the site.
 */
export function ConsoleSignature() {
  useEffect(() => {
    console.log(
      "%csanketmuchhala.com",
      "font-weight:600;font-size:13px;",
      "\nhand-built index — no trackers\n" +
        "the monogram boots a laptop · / or ⌘K jumps anywhere",
    );
  }, []);

  return null;
}

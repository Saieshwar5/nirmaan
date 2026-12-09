import { execFile } from "node:child_process";
import fs from "node:fs";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface ToolchainToolStatus {
  id: string;
  label: string;
  category: "cad" | "eda" | "render" | "video" | "slicer" | "print" | "sandbox";
  binary: string;
  installed: boolean;
  version?: string;
}

const KNOWN_TOOLS: Array<Omit<ToolchainToolStatus, "installed" | "version">> = [
  { id: "bwrap", label: "bubblewrap Sandbox", category: "sandbox", binary: "bwrap" },
  { id: "python3", label: "Python 3 (build123d worker)", category: "cad", binary: "python3" },
  { id: "kicad-cli", label: "KiCad EDA CLI", category: "eda", binary: "kicad-cli" },
  { id: "blender", label: "Headless Blender (bpy)", category: "render", binary: "blender" },
  { id: "ffmpeg", label: "FFmpeg Video Engine", category: "video", binary: "ffmpeg" },
  { id: "freecadcmd", label: "FreeCAD Headless", category: "cad", binary: "freecadcmd" },
  { id: "orca-slicer", label: "OrcaSlicer CLI", category: "slicer", binary: "orca-slicer" },
  { id: "prusa-slicer", label: "PrusaSlicer CLI", category: "slicer", binary: "prusa-slicer" },
  { id: "typst", label: "Typst Print-Pack Engine", category: "print", binary: "typst" },
];

export async function inspectHeadlessToolchain(): Promise<ToolchainToolStatus[]> {
  const results: ToolchainToolStatus[] = [];
  for (const tool of KNOWN_TOOLS) {
    try {
      await execFileAsync("which", [tool.binary]);
      results.push({ ...tool, installed: true });
    } catch {
      results.push({ ...tool, installed: false });
    }
  }
  return results;
}

/**
 * Watches a file opened in a native Linux app (FreeCAD, KiCad, Blender, OrcaSlicer,
 * Inkscape) and fires a callback when the founder saves so Nirmaan auto-imports it
 * as a new revision locked as a Founder Constraint.
 */
export function watchNativeAppEdit(
  filePath: string,
  onSaved: (info: { filePath: string; mtimeMs: number; sizeBytes: number }) => void,
): { stop: () => void } {
  let debounceTimer: NodeJS.Timeout | null = null;
  const watcher = fs.watch(filePath, () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      try {
        const stat = fs.statSync(filePath);
        onSaved({ filePath, mtimeMs: stat.mtimeMs, sizeBytes: stat.size });
      } catch {
        // file temporarily replaced during atomic save
      }
    }, 300);
  });

  return {
    stop() {
      if (debounceTimer) clearTimeout(debounceTimer);
      watcher.close();
    },
  };
}

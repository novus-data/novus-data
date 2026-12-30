/**
 * The desktop app, in one place, because its name is not settled: change `name`
 * here and every page follows.
 *
 * `releases` is empty until a tested file is hosted somewhere. While it is, the
 * site says the app is not out yet and shows no download button. Never link to
 * a file nobody has opened on that kind of computer.
 *
 * Pure data, safe in client components.
 */
export interface TerminalRelease {
  platform: 'Mac with an Apple chip' | 'Mac with an Intel chip' | 'Windows 10 or 11';
  url: string;
  /** As shown by the host, such as "240 MB". */
  size: string;
  /** SHA-256 of the file, so a reader can check what they got. */
  sha256: string;
}

export const terminal: {
  name: string;
  version: string | null;
  releases: TerminalRelease[];
} = {
  name: 'Nala Terminal',
  version: null,
  releases: [],
};

/** Bundled audio files resolve to an asset id (Metro). */
declare module '*.wav' {
  const asset: number;
  export default asset;
}

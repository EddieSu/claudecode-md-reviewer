// 窗格要畫的文件：路徑、讀到它的那台電腦、內容。
export type SpikeDoc = {
  path: string
  realPath: string
  host: string
  cwd: string
  surfaces: string
  text: string
  size: number
}

declare module 'claude-code' {
  interface PluginState {
    'mdr-spike': {
      doc: Shaped<SpikeDoc | null>
      log: Shaped<string[]>
    }
  }
}

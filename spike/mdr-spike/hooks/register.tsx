import { atom, read, update } from 'claude-code'
import type { Register, StateDollar } from 'claude-code'

import type { SpikeDoc } from '../types'

// 實測：session 跑在別台電腦（Remote Control）時，mod 能不能
//   1. 在你面前的 desktop app 開窗格，
//   2. 讀寫「跑 session 那台電腦」上的檔案，
//   3. 讀到你在窗格裡用滑鼠選的字。
// 用法：/mdr-spike <檔案.md>
const PANE = 'mdr-spike'
const MAX_CHARS = 90000 // Markdown 元件一次最多畫 100000 字，留一點給其他文字

const doc = atom({ plugin: 'mdr-spike', key: 'doc' } as const, null, { shape: 'doc-1' })
const log = atom({ plugin: 'mdr-spike', key: 'log' } as const, [], { shape: 'log-1' })

const note = ($: StateDollar, line: string) =>
  update($, log, lines =>
    [...lines, `${new Date().toISOString().slice(11, 19)} ${line}`].slice(-20),
  )

// 選到的字對回原文第幾行：先找完整片段，找不到再用第一行去找。
function lineOf(source: string, quote: string): number | null {
  const first = quote.trim().split('\n')[0]?.trim() ?? ''
  for (const needle of [quote.trim(), first]) {
    if (needle === '') continue
    const at = source.indexOf(needle)
    if (at >= 0) return source.slice(0, at).split('\n').length
  }
  return null
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'mdr-spike',
      description: '實測：在窗格開一份 .md，驗證讀檔、選字、寫檔',
    })
    return next(e)
  })

  on('command.run', { command: 'mdr-spike' }, async ($, e) => {
    const path = e.args.trim().replace(/^"(.*)"$/, '$1')
    if (path === '') return { text: '用法：/mdr-spike <檔案.md>' }

    try {
      const stat = await $.fs.stat(path, { resolve: true })
      if (stat.kind !== 'file') return { text: `不是檔案：${path}` }
      const text = await $.fs.read(path)
      const hostRun = await $.process.run(['hostname']).catch(() => null)
      const next: SpikeDoc = {
        path,
        realPath: stat.realPath ?? path,
        host: hostRun?.stdout.trim() || '（讀不到）',
        cwd: await $.session.cwd(),
        surfaces: (await $.session.surfaces()).join(', ') || '（無）',
        text,
        size: stat.size,
      }
      await update($, doc, () => next)
      await note($, `讀入 ${next.realPath}（${next.size} bytes，主機 ${next.host}）`)
    } catch (err) {
      return { text: `讀檔失敗：${path}：${String(err)}` }
    }

    const opened = await $.ui.open({ id: PANE, title: 'MD 審閱實測' })
    return {
      text: opened.isPlaced
        ? `已在窗格開啟：${path}`
        : `窗格沒有畫出來：${'reason' in opened ? String(opened.reason) : '原因不明'}`,
    }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Markdown, Code, Input } = $.ui.resolve(e)
    const current = await read($, doc)
    const lines = await read($, log)

    if (current === null) {
      return <Text dimColor>還沒開檔。在對話輸入 /mdr-spike &lt;檔案.md&gt;</Text>
    }

    const readSelection = async () => {
      const sel = await $.ui.selection()
      if (sel === undefined) {
        await note($, '選取：讀不到（沒選字，或這個畫面不回報選取）')
        return
      }
      const line = lineOf(current.text, sel.text)
      const where = sel.requestId === undefined ? '窗格或對話外' : `對話列 ${sel.requestId}`
      await note(
        $,
        `選取（${where}）第 ${line ?? '?'} 行：「${sel.text.slice(0, 60)}${sel.text.length > 60 ? '…' : ''}」`,
      )
    }

    const writeProbe = async () => {
      const target = `${current.realPath}.mdr-spike.json`
      const body = {
        host: current.host,
        writtenAt: new Date().toISOString(),
        note: 'md-reviewer mod 實測寫入，驗證完可刪除',
      }
      try {
        await $.fs.write(target, JSON.stringify(body, null, 2) + '\n')
        await note($, `已寫入 ${target}`)
      } catch (err) {
        await note($, `寫入失敗：${String(err)}`)
      }
    }

    const shown =
      current.text.length > MAX_CHARS
        ? current.text.slice(0, MAX_CHARS) + '\n\n…（實測版只顯示前 90000 字）'
        : current.text

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="column">
          <Text bold>{current.realPath}</Text>
          <Text dimColor>
            讀檔主機：{current.host}　session 目錄：{current.cwd}
          </Text>
          <Text dimColor>畫面：{current.surfaces}</Text>
        </Box>
        <Box flexDirection="row" gap={1}>
          <Button key="sel" label="讀取選取文字" variant="primary" onPress={readSelection} />
          <Button key="write" label="寫測試檔到文件旁" onPress={writeProbe} />
          <Button key="clear" label="清除紀錄" onPress={() => update($, log, () => [])} />
        </Box>
        <Box flexDirection="column" borderStyle="round" paddingX={1}>
          {lines.length === 0 ? (
            <Text dimColor>用滑鼠在下面的文章選一段字，再按「讀取選取文字」。</Text>
          ) : (
            lines.map(l => <Text>{l}</Text>)
          )}
        </Box>
        <Box flexDirection="column" borderStyle="round" paddingX={1}>
          <Text bold>選字測試：下面四種元件各試著用滑鼠選一次</Text>
          <Text>① Text 元件：這一行是 Text，試著選「審閱迴路」這四個字。</Text>
          <Markdown text={'② Markdown 元件：這一行是 **Markdown**，試著選「審閱迴路」這四個字。'} />
          <Code source={'③ Code 元件：這一行是 Code，試著選「審閱迴路」這四個字。'} />
          <Input
            key="probe-input"
            label="④ Input 元件"
            value="這一行是 Input，試著選「審閱迴路」這四個字。"
            onSubmit={() => {}}
          />
        </Box>
        <Markdown text={shown} />
      </Box>
    )
  })
}

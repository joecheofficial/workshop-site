// One-off (Joe 2026-12-01): sends the approved plain letter to the recipients file through the site's own sender.
import { readFileSync, writeFileSync } from 'node:fs'
import { sendScheduledLetter } from '../src/lib/event-confirmation-email'
const [letterPath, recipientsPath, outPath] = process.argv.slice(2)
const { letter, links } = JSON.parse(readFileSync(letterPath, 'utf8'))
const recipients: { name: string; email: string }[] = JSON.parse(readFileSync(recipientsPath, 'utf8'))
const results: { email: string; id?: string; error?: string }[] = []
const main = async () => {
  for (const r of recipients) {
    try {
      const res: any = await sendScheduledLetter({
        event: { zoomLink: links['Join the class on Zoom'], slug: 'make-ai-sound-exactly-like-you' },
        letter: { key: 'e4-manual', subject: letter.subject, preview: letter.preview, body: letter.body, links, sendAtIso: '2026-12-01T19:00:00+08:00' } as any,
        body: letter.body,
        attendeeName: r.name,
        attendeeEmail: r.email,
        idempotencyKey: `voice-1hr-manual/${r.email}`,
      })
      results.push({ email: r.email, id: res?.id })
    } catch (e: any) {
      results.push({ email: r.email, error: String(e?.message || e) })
    }
    await new Promise((res) => setTimeout(res, 550))
  }
  writeFileSync(outPath, JSON.stringify(results, null, 2))
  console.log(`sent ${results.filter((x) => x.id).length}, failed ${results.filter((x) => x.error).length}`)
}
main()

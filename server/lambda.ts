// Scheduled job: fetch public Energinet data and publish it as static JSON under /api/ in the site bucket.
// Handles no personal data. LOCAL_OUT=<dir> writes files to disk instead of S3 for testing.
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { grids, history, market } from './feeds.ts'

type Job = 'prices' | 'grids' | 'history'
type Output = { key: string; load: () => Promise<unknown>; maxAge: number }

const outputs: Record<Job, Output[]> = {
  prices: [{ key: 'api/prices', load: market, maxAge: 300 }],
  grids: [{ key: 'api/grids', load: grids, maxAge: 3600 }],
  history: [
    { key: 'api/history/DK1', load: () => history('DK1', 400), maxAge: 3600 },
    { key: 'api/history/DK2', load: () => history('DK2', 400), maxAge: 3600 },
  ],
}

const s3 = new S3Client({})
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

// Energinet answers 429 when busy: back off and try again a few times.
async function withRetry<T>(load: () => Promise<T>, tries = 4): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await load()
    } catch (error) {
      if (attempt >= tries) throw error
      await sleep(attempt * 15000)
    }
  }
}

async function publish(key: string, body: string, maxAge: number) {
  const local = process.env.LOCAL_OUT
  if (local) {
    const file = join(local, key)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, body)
    return
  }
  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.BUCKET,
      Key: key,
      Body: body,
      ContentType: 'application/json',
      CacheControl: `public, max-age=${maxAge}`,
    }),
  )
}

export async function handler(event: { job?: string }) {
  const job = event.job as Job
  if (!outputs[job]) throw new Error(`Unknown job: ${String(event.job)}`)
  const results = []
  for (const { key, load, maxAge } of outputs[job]) {
    const data = await withRetry(load)
    const body = JSON.stringify(data)
    await publish(key, body, maxAge)
    results.push({ key, bytes: body.length })
  }
  console.log(JSON.stringify({ job, results }))
  return { job, results }
}

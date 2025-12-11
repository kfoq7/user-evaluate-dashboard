import { promises as fs } from 'fs'
import path from 'path'
import type { User } from '@/types/user'
import type { APIRoute } from 'astro'

const DATA_FILE = path.join(process.cwd(), 'data', 'users.json')

const readUsers = async (): Promise<User[]> => {
  try {
    const fileContent = await fs.readFile(DATA_FILE, 'utf-8')
    return JSON.parse(fileContent)
  } catch {
    return []
  }
}

const writeUsers = async (users: User[]) => {
  await fs.writeFile(DATA_FILE, JSON.stringify(users, null, 2))
}

// PUT update user performance
export const PUT: APIRoute = async ({ request }) => {
  try {
    const body = await request.json()
    const { userId, tasksCompleted, tasksAssigned, quality, averageTimePerTask } = body

    const users = await readUsers()
    const index = users.findIndex(u => u.id === userId)

    if (index === -1) {
      return new Response(JSON.stringify({ error: 'User not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const user = users[index]

    // Update performance metrics
    if (tasksCompleted !== undefined) user.performance.tasksCompleted = tasksCompleted
    if (tasksAssigned !== undefined) user.performance.tasksAssigned = tasksAssigned
    if (quality !== undefined) user.performance.quality = quality
    if (averageTimePerTask !== undefined) user.performance.averageTimePerTask = averageTimePerTask

    // Calculate derived metrics
    const completionRate =
      user.performance.tasksAssigned > 0
        ? (user.performance.tasksCompleted / user.performance.tasksAssigned) * 100
        : 0

    const productivity = Math.min(
      100,
      (user.performance.tasksCompleted / Math.max(user.performance.averageTimePerTask, 1)) * 10,
    )

    user.performance.completionRate = Math.round(completionRate * 100) / 100
    user.performance.productivity = Math.round(productivity * 100) / 100
    user.performance.score =
      Math.round(
        (completionRate * 0.4 + user.performance.quality * 0.3 + productivity * 0.3) * 100,
      ) / 100
    user.performance.lastEvaluation = new Date().toISOString()
    user.lastActive = new Date().toISOString()

    users[index] = user
    await writeUsers(users)

    return new Response(JSON.stringify(user.performance), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to update performance' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

// GET performance analytics
export const GET: APIRoute = async () => {
  try {
    const users = await readUsers()

    const analytics = users
      .map(u => ({
        id: u.id,
        name: u.name,
        department: u.department,
        score: u.performance.score,
        completionRate: u.performance.completionRate,
        productivity: u.performance.productivity,
        quality: u.performance.quality,
      }))
      .sort((a, b) => b.score - a.score)

    return new Response(JSON.stringify(analytics), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to get analytics' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

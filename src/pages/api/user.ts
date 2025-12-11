import { promises as fs } from 'fs'
import path from 'path'
import type { User } from '@/types/user'
import type { APIRoute } from 'astro'

const DATA_FILE = path.join(process.cwd(), 'data', 'users.json')

const ensureDataDir = async () => {
  const dir = path.dirname(DATA_FILE)
  try {
    await fs.access(dir)
  } catch {
    await fs.mkdir(dir, { recursive: true })
  }
}

const readUsers = async (): Promise<User[]> => {
  try {
    const fileContent = await fs.readFile(DATA_FILE, 'utf-8')
    return JSON.parse(fileContent)
  } catch {
    return []
  }
}

const writeUsers = async (users: User[]) => {
  await ensureDataDir()
  await fs.writeFile(DATA_FILE, JSON.stringify(users, null, 2))
}

const calculatePerformanceMetrics = (user: User) => {
  const completionRate =
    user.performance.tasksAssigned > 0
      ? (user.performance.tasksCompleted / user.performance.tasksAssigned) * 100
      : 0

  const productivity = Math.min(
    100,
    (user.performance.tasksCompleted / Math.max(user.performance.averageTimePerTask, 1)) * 10,
  )

  return {
    ...user.performance,
    completionRate: Math.round(completionRate * 100) / 100,
    productivity: Math.round(productivity * 100) / 100,
    score:
      Math.round(
        (completionRate * 0.4 + user.performance.quality * 0.3 + productivity * 0.3) * 100,
      ) / 100,
  }
}

// GET all users or specific user by ID
export const GET: APIRoute = async ({ request }) => {
  try {
    const url = new URL(request.url)
    const id = url.searchParams.get('id')

    const users = await readUsers()

    if (id) {
      const user = users.find(u => u.id === id)
      if (!user) {
        return new Response(JSON.stringify({ error: 'User not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      return new Response(JSON.stringify(user), {
        headers: { 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify(users), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to read users' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

// POST create new user
export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json()
    const users = await readUsers()

    const now = new Date().toISOString()
    const newUser: User = {
      id: `user_${Date.now()}`,
      name: body.name,
      email: body.email,
      role: body.role || 'employee',
      department: body.department || '',
      createdAt: now,
      lastActive: now,
      performance: {
        score: 0,
        tasksCompleted: 0,
        tasksAssigned: 0,
        completionRate: 0,
        averageTimePerTask: 0,
        quality: 0,
        productivity: 0,
        lastEvaluation: now,
      },
      progress: {
        currentGoals: [],
        completedGoals: [],
        milestones: [],
        skills: [],
        trainingCompleted: [],
      },
    }

    users.push(newUser)
    await writeUsers(users)

    return new Response(JSON.stringify(newUser), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.log(error)
    return new Response(JSON.stringify({ error: 'Failed to create user' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

// PUT update user
export const PUT: APIRoute = async ({ request }) => {
  try {
    const body = await request.json()
    const users = await readUsers()

    const index = users.findIndex(u => u.id === body.id)
    if (index === -1) {
      return new Response(JSON.stringify({ error: 'User not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const updatedUser = {
      ...users[index],
      ...body,
      lastActive: new Date().toISOString(),
    }

    // Recalculate performance metrics
    updatedUser.performance = calculatePerformanceMetrics(updatedUser)

    users[index] = updatedUser
    await writeUsers(users)

    return new Response(JSON.stringify(updatedUser), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to update user' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

// DELETE user
export const DELETE: APIRoute = async ({ request }) => {
  try {
    const url = new URL(request.url)
    const id = url.searchParams.get('id')

    if (!id) {
      return new Response(JSON.stringify({ error: 'User ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const users = await readUsers()
    const filteredUsers = users.filter(u => u.id !== id)

    if (users.length === filteredUsers.length) {
      return new Response(JSON.stringify({ error: 'User not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    await writeUsers(filteredUsers)

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to delete user' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

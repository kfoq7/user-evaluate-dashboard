import { promises as fs } from 'fs'
import path from 'path'
import { generateResponse } from '@/lib/ai'
import type { User } from '@/types/user'
import type { APIRoute } from 'astro'

const DATA_FILE = path.join(process.cwd(), 'data', 'users.json')

// Helper to safely parse AI response
const parseAIResponse = (text: string) => {
  try {
    // 1. Try direct parse
    return JSON.parse(text)
  } catch (e) {
    // 2. Clean markdown code blocks (```json ... ```)
    const cleanText = text.replace(/```json\n?|\n?```/g, '').trim()

    // 3. Try parsing the clean text
    try {
      return JSON.parse(cleanText)
    } catch (e2) {
      // 4. Fallback: Try your original regex as a last resort
      const match = text.match(/\{[\s\S]*\}/)
      if (match) return JSON.parse(match[0])
      throw new Error('Could not parse AI JSON response')
    }
  }
}

const readUsers = async (): Promise<User[]> => {
  try {
    const fileContent = await fs.readFile(DATA_FILE, 'utf-8')
    return JSON.parse(fileContent)
  } catch (error) {
    // Return empty array if file doesn't exist
    return []
  }
}

const writeUsers = async (users: User[]) => {
  await fs.writeFile(DATA_FILE, JSON.stringify(users, null, 2))
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json()
    const { userId, feedback } = body

    if (!userId || !feedback) {
      return new Response(JSON.stringify({ error: 'userId and feedback are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const users = await readUsers()
    const userIndex = users.findIndex(u => u.id === userId)

    if (userIndex === -1) {
      return new Response(JSON.stringify({ error: 'User not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const user = users[userIndex]

    // Improved prompt to force strict JSON
    const prompt = `
   You are an HR performance evaluation AI. Analyze the feedback for the employee below and provide a comprehensive performance update.
You always reponse in "SPANISH"

    Employee: ${user.name} (${user.role})
    Department: ${user.department}
    Current Performance Stats:
    - Performance Score: ${user.performance.score}
    - Tasks Completed: ${user.performance.tasksCompleted}
    - Tasks Assigned: ${user.performance.tasksAssigned}
    - Completion Rate: ${user.performance.completionRate}%
    - Quality Score: ${user.performance.quality}
    - Productivity: ${user.performance.productivity}

    Current Progress:
    - Current Goals: ${user.progress.currentGoals.join(', ') || 'None'}
    - Completed Goals: ${user.progress.completedGoals.join(', ') || 'None'}
    - Skills: ${user.progress.skills.join(', ') || 'None'}

    Feedback:
    "${feedback}"

    Based on this feedback, provide a complete performance evaluation. Output ONLY a raw JSON object (no markdown formatting) with this exact schema:
    {
      "performanceScore": number (0-100, overall performance score),
      "qualityScore": number (0-100, work quality assessment),
      "productivity": number (0-100, productivity level),
      "tasksCompleted": number (increment if deserved based on feedback),
      "completionRate": number (0-100, percentage of task completion),
      "strengths": string[] (list of 3-5 key strengths identified),
      "improvements": string[] (list of 3-5 areas needing improvement),
      "recommendations": string[] (list of 3-5 actionable recommendations),
      "newGoals": string[] (2-4 suggested new goals based on feedback),
      "completedGoals": string[] (goals that should be marked as completed),
      "suggestedSkills": string[] (2-3 skills to develop or highlight),
      "nextMilestone": string (suggested next career milestone),
      "trainingNeeded": string[] (1-3 training programs recommended)
    }

    Ensure all scores are realistic and aligned with the feedback. Be specific and actionable in strengths, improvements, and recommendations.    `

    const aiResponse = await generateResponse(prompt)
    const aiText = aiResponse.text || '{}'

    // Robust parsing
    let evaluation
    try {
      evaluation = parseAIResponse(aiText)
    } catch (parseError) {
      console.error('AI Parsing Error. Raw text:', aiText)
      return new Response(JSON.stringify({ error: 'Failed to process AI response format' }), {
        status: 502, // Bad Gateway (upstream response invalid)
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Update user performance
    user.performance.score = evaluation.performanceScore
    user.performance.quality = evaluation.qualityScore
    user.performance.lastEvaluation = new Date().toISOString()
    user.lastActive = new Date().toISOString()

    users[userIndex] = user
    await writeUsers(users)

    return new Response(
      JSON.stringify({
        user,
        evaluation: {
          ...evaluation,
          feedback,
          evaluatedAt: new Date().toISOString(),
        },
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      },
    )
  } catch (error) {
    console.error('Evaluation error:', error)
    return new Response(JSON.stringify({ error: 'Internal Server Error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

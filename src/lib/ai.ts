interface OllamaResponse {
  model: string
  created_at: string
  response: string
  done: boolean
}

interface OllamaChatResponse {
  model: string
  created_at: string
  message: {
    role: string
    content: string
  }
  done: boolean
}

interface GenerateOptions {
  model?: string
  temperature?: number
  systemPrompt?: string
  format?: 'json' | 'text'
}

const OLLAMA_URL = import.meta.env.OLLAMA_API_URL

// Función básica con /api/generate
export const generateResponse = async (
  txt: string,
  options: GenerateOptions = {},
): Promise<{ text: string }> => {
  const { model = 'hr-evaluator', temperature = 0.7, format = 'text' } = options

  try {
    const response = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        prompt: txt,
        stream: false,
        options: {
          temperature,
        },
        format: format === 'json' ? 'json' : undefined,
      }),
    })

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.statusText}`)
    }

    const data: OllamaResponse = await response.json()
    return { text: data.response }
  } catch (error) {
    console.error('Error calling Ollama:', error)
    throw error
  }
}

// Función avanzada con /api/chat (recomendada para conversaciones)
export const generateChatResponse = async (
  txt: string,
  options: GenerateOptions = {},
): Promise<{ text: string; raw?: any }> => {
  const { model = 'llama3', temperature = 0.7, systemPrompt, format = 'text' } = options

  try {
    const messages: Array<{ role: string; content: string }> = []

    // Agregar system prompt si existe
    if (systemPrompt) {
      messages.push({
        role: 'system',
        content: systemPrompt,
      })
    }

    // Agregar mensaje del usuario
    messages.push({
      role: 'user',
      content: txt,
    })

    const response = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        stream: false,
        options: {
          temperature,
        },
        format: format === 'json' ? 'json' : undefined,
      }),
    })

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.statusText}`)
    }

    const data: OllamaChatResponse = await response.json()
    return {
      text: data.message.content,
      raw: data,
    }
  } catch (error) {
    console.error('Error calling Ollama chat:', error)
    throw error
  }
}

// Función específica para evaluaciones de HR
export const evaluateEmployee = async (
  employeeName: string,
  role: string,
  department: string,
  currentStats: any,
  feedback: string,
): Promise<any> => {
  const prompt = `
You are an HR performance evaluation AI. Analyze the feedback for the employee below and provide a comprehensive performance update.

Employee: ${employeeName} (${role})
Department: ${department}
Current Performance Stats:
- Performance Score: ${currentStats.score}
- Tasks Completed: ${currentStats.tasksCompleted}
- Completion Rate: ${currentStats.completionRate}%
- Quality Score: ${currentStats.quality}

Feedback:
"${feedback}"

Output ONLY a raw JSON object with this exact schema:
{
  "performanceScore": number (0-100),
  "qualityScore": number (0-100),
  "productivity": number (0-100),
  "tasksCompleted": number,
  "completionRate": number (0-100),
  "strengths": string[],
  "improvements": string[],
  "recommendations": string[],
  "newGoals": string[],
  "completedGoals": string[],
  "suggestedSkills": string[],
  "nextMilestone": string,
  "trainingNeeded": string[]
}
`

  try {
    const response = await generateChatResponse(prompt, {
      model: 'hr-evaluator', // Usa tu modelo personalizado
      temperature: 0.7,
      format: 'json',
      systemPrompt: 'You are an HR performance evaluation AI. Always respond with valid JSON only.',
    })

    // Parse JSON response
    const evaluation = JSON.parse(response.text)
    return evaluation
  } catch (error) {
    console.error('Error evaluating employee:', error)

    // Fallback con modelo base si el personalizado falla
    try {
      const fallbackResponse = await generateChatResponse(prompt, {
        model: 'hr-evaluator',
        temperature: 0.7,
        format: 'json',
        systemPrompt:
          'You are an HR performance evaluation AI. Always respond with valid JSON only.',
      })
      return JSON.parse(fallbackResponse.text)
    } catch (fallbackError) {
      throw new Error('Failed to evaluate employee with both custom and base models')
    }
  }
}

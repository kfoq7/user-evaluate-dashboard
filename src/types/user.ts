export interface User {
  id: string
  name: string
  email: string
  role: 'admin' | 'manager' | 'employee'
  department: string
  createdAt: string
  lastActive: string
  performance: Performance
  progress: Progress
}

export interface Performance {
  score: number // 0-100
  tasksCompleted: number
  tasksAssigned: number
  completionRate: number // percentage
  averageTimePerTask: number // in hours
  quality: number // 0-100
  productivity: number // 0-100
  lastEvaluation: string
}

export interface Progress {
  currentGoals: Goal[]
  completedGoals: Goal[]
  milestones: Milestone[]
  skills: Skill[]
  trainingCompleted: Training[]
}

export interface Goal {
  id: string
  title: string
  description: string
  target: number
  current: number
  deadline: string
  status: 'not-started' | 'in-progress' | 'completed' | 'overdue'
}

export interface Milestone {
  id: string
  name: string
  achievedAt: string
  category: string
}

export interface Skill {
  name: string
  level: number // 0-100
  lastUpdated: string
}

export interface Training {
  id: string
  name: string
  completedAt: string
  score: number
}

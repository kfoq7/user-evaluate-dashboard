import { useState } from 'preact/hooks'
import type { TargetedEvent } from 'preact'
import { useQuery, useMutation } from '@tanstack/react-query'
import { queryClient } from '@/lib/query-client'
import { EvaluationResult } from './EvaluationResult'
import type { Evaluation } from '@/types/evaluation'
import type { User } from '@/types/user'

export default function UserEvaluation() {
  const [selectedUser, setSelectedUser] = useState<string>('')
  const [feedback, setFeedback] = useState('')
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null)
  const [error, setError] = useState('')

  const { data: users = [] } = useQuery(
    {
      queryKey: ['users'],
      queryFn: async () => {
        const response = await fetch('/api/user')
        if (!response.ok) {
          throw new Error('Failed to fetch users')
        }
        return response.json() as Promise<User[]>
      },
    },
    queryClient,
  )

  const { mutateAsync: generateResponse, isPending } = useMutation(
    {
      mutationFn: async () => {
        const response = await fetch('/api/user/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: selectedUser,
            feedback: feedback.trim(),
          }),
        })
        if (!response.ok) throw new Error('Failed to generate evaluation')
        const data = await response.json()
        return data
      },
    },
    queryClient,
  )

  // CHANGED: Type is now specifically FormEvent
  const handleSubmit = async (e: TargetedEvent<HTMLFormElement>) => {
    // 1. This is the most critical line
    e.preventDefault()

    // Optional: Stop bubbling if this component is inside another form in Astro
    e.stopPropagation()

    if (!selectedUser || !feedback.trim()) {
      setError('Please select a user and provide feedback')
      return
    }

    setError('')
    setEvaluation(null)

    try {
      const data = await generateResponse()
      setEvaluation(data.evaluation)
      setFeedback('')

      // await queryClient.invalidateQueries({ queryKey: ['users'] })
    } catch (err) {
      setError('Failed to evaluate user. Please try again.')
      console.error('Error generating evaluation:', err)
    }
  }

  const selectedUserData = users.find(u => u.id === selectedUser)

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">User Performance Evaluation</h1>

        {/* CHANGED: Changed outer div to <form> and added onSubmit.
            This creates a boundary that explicitly catches submission events.
        */}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="space-y-6">
            {/* User Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Select User</label>
              <select
                value={selectedUser}
                onChange={e => setSelectedUser(e.currentTarget.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={isPending}
              >
                <option value="">Choose a user...</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.name} - {user.department} ({user.role})
                  </option>
                ))}
              </select>
            </div>

            {/* Current Performance Display */}
            {selectedUserData && (
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <h3 className="font-medium text-gray-900">Current Performance</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Score</p>
                    <p className="text-lg font-semibold text-blue-600">
                      {selectedUserData.performance.score}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Quality</p>
                    <p className="text-lg font-semibold text-green-600">
                      {selectedUserData.performance.quality}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Completion Rate</p>
                    <p className="text-lg font-semibold text-purple-600">
                      {selectedUserData.performance.completionRate}%
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Tasks</p>
                    <p className="text-lg font-semibold text-orange-600">
                      {selectedUserData.performance.tasksCompleted}/
                      {selectedUserData.performance.tasksAssigned}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Feedback Textarea */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Performance Feedback
              </label>
              <textarea
                value={feedback}
                onChange={e => setFeedback(e.currentTarget.value)}
                placeholder="Provide detailed feedback..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                rows={8}
                disabled={isPending}
              />
              <p className="text-sm text-gray-500 mt-2">The AI will analyze this feedback...</p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-800 text-sm">{error}</p>
              </div>
            )}

            {/* CHANGED: 
                1. Removed onClick={handleSubmit} (handled by form now)
                2. Changed type="button" to type="submit"
            */}
            <button
              type="submit"
              disabled={isPending || !selectedUser || !feedback.trim()}
              className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {isPending ? (
                <span className="flex items-center justify-center">
                  <svg
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Analyzing with AI...
                </span>
              ) : (
                'Evaluate Performance'
              )}
            </button>
          </div>
        </form>

        <EvaluationResult evaluation={evaluation} />
      </div>
    </div>
  )
}

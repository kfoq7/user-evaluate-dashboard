import type { Evaluation } from '@/types/evaluation'

interface Props {
  evaluation: Evaluation | null
}

export const EvaluationResult = ({ evaluation }: Props) => {
  return (
    <>
      {evaluation && (
        <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
          <div className="border-b pb-4">
            <h2 className="text-2xl font-bold text-gray-900">AI Evaluation Results</h2>
            <p className="text-sm text-gray-500 mt-1">
              Evaluated on {new Date(evaluation.evaluatedAt).toLocaleString()}
            </p>
          </div>

          {/* Scores */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">Performance Score</p>
              <p className="text-3xl font-bold text-blue-600">{evaluation.performanceScore}/100</p>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">Quality Score</p>
              <p className="text-3xl font-bold text-green-600">{evaluation.qualityScore}/100</p>
            </div>
          </div>

          {/* Strengths */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">💪 Key Strengths</h3>
            <ul className="space-y-2">
              {evaluation.strengths.map((strength, idx) => (
                <li key={idx} className="flex items-start">
                  <span className="text-green-500 mr-2">✓</span>
                  <span className="text-gray-700">{strength}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Improvements */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">🎯 Areas for Improvement</h3>
            <ul className="space-y-2">
              {evaluation.improvements.map((improvement, idx) => (
                <li key={idx} className="flex items-start">
                  <span className="text-orange-500 mr-2">➤</span>
                  <span className="text-gray-700">{improvement}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Recommendations */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">💡 Recommended Actions</h3>
            <ul className="space-y-2">
              {evaluation.recommendations.map((rec, idx) => (
                <li key={idx} className="flex items-start">
                  <span className="text-blue-500 mr-2">→</span>
                  <span className="text-gray-700">{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Original Feedback */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-2">Original Feedback</h3>
            <p className="text-gray-700 text-sm whitespace-pre-wrap">{evaluation.feedback}</p>
          </div>
        </div>
      )}
    </>
  )
}

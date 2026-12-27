export type AssessmentKind = 'initial' | 'final'

export type AssessmentQuestion = {
  version: number
  position: number
  category: string
  prompt: string
  options: string[]
}

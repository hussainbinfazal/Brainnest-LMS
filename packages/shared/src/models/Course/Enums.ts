export enum CourseStatus {
  Draft = 'draft',
  Published = 'published',
}

export enum CourseLevel {
  Beginner = 'Beginner',
  Intermediate = 'Intermediate',
  Advanced = 'Advanced',
}

export enum CourseDripType {
  Free = 'Free',
  Sequential = 'Sequential',
  DripByDate = 'Drip-by-date',
}

export enum EnrollmentStatus {
  Completed = 'Completed',
  Unenrolled = 'Unenrolled',
  Failed = 'Failed',
  Pending = 'Pending',
}

export enum ReviewStatus {
  Clean = 'clean',
  Suspicious = 'suspicious',
  Spam = 'spam',
}

export enum LessonProgressStatus {
  InProgress = 'in_progress',
  Completed = 'completed',
}

export enum CourseTranscriptStatus {
  Processing = 'processing',
  Ready = 'ready',
  Failed = 'failed',
}

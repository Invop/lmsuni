export const routes = {
  catalog: '/courses',
  course: (id: number | string) => `/courses/${id}`,
  lesson: (courseId: number | string, lessonId: number | string) =>
    `/courses/${courseId}/lessons/${lessonId}`,
  test: (courseId: number | string) => `/courses/${courseId}/test`,
  courseLocked: (courseId: number | string, what: 'lesson' | 'test') =>
    `/courses/${courseId}?locked=${what}`,
  login: '/login',
  register: '/register',
  dashboard: '/dashboard',
  devForms: '/dev/forms',
  // The teacher works in the Payload admin.
  teacherHome: '/admin/collections/courses',
  courseCreate: '/admin/collections/courses/create',
  courseEditor: (id: number | string) => `/admin/collections/courses/${id}`,
}

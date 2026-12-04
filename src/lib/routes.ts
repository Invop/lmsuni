export const routes = {
  catalog: '/courses',
  course: (id: number | string) => `/courses/${id}`,
  login: '/login',
  register: '/register',
  dashboard: '/dashboard',
  devForms: '/dev/forms',
  // Interim Payload-admin targets; they move to `/teach/...` when the teacher editor exists.
  teacherHome: '/admin/collections/courses',
  courseEditor: (id: number | string) => `/admin/collections/courses/${id}`,
}

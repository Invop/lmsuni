/**
 * Тестові дані для локальної розробки: `pnpm seed`.
 * Працює лише на порожній базі. Щоб перезасіяти, видаліть lms.db і запустіть знову.
 */
import { getPayload } from 'payload'

import config from '../payload.config'
import { catalogCourses } from './catalog'
import { richText } from './rich-text'

const PASSWORD = 'password123'

const payload = await getPayload({ config })

const { totalDocs: existingUsers } = await payload.count({ collection: 'users' })
if (existingUsers > 0) {
  payload.logger.warn('База не порожня, seed пропущено. Видаліть lms.db, щоб перезасіяти.')
  process.exit(0)
}

payload.logger.info('Створюю користувачів…')
// Послідовно: хук Users робить суперадміном першого користувача порожньої бази,
// паралельні create побачили б порожню базу всі разом.
const users = []
for (const data of [
  { name: 'Адміністратор платформи', email: 'admin@lms.local', role: 'superadmin' as const },
  { name: 'Олена Коваленко', email: 'olena@lms.local', role: 'admin' as const },
  { name: 'Андрій Мельник', email: 'andrii@lms.local', role: 'admin' as const },
  { name: 'Марія Шевченко', email: 'maria@lms.local', role: 'user' as const },
  { name: 'Тарас Бондаренко', email: 'taras@lms.local', role: 'user' as const },
]) {
  users.push(await payload.create({ collection: 'users', data: { ...data, password: PASSWORD } }))
}
const [, olena, andrii, maria, taras] = users

payload.logger.info('Створюю курси…')

// 1. Опублікований курс з тестом
const js = await payload.create({
  collection: 'courses',
  data: {
    title: 'Основи JavaScript',
    description:
      'Перший крок у веброзробку: змінні, типи даних, функції та робота з браузером. Курс для тих, хто ніколи не програмував.',
    owner: olena.id,
    status: 'draft',
  },
})

const jsLessons = []
for (const data of [
  {
    title: 'Що таке JavaScript',
    type: 'text' as const,
    content: richText([
      { p: 'JavaScript — мова, яка оживляє вебсторінки. Вона працює в кожному браузері, а завдяки Node.js — і на сервері.' },
      { h2: 'Де виконується код' },
      { p: 'Браузер завантажує сторінку, читає HTML і CSS, а потім виконує скрипти. Відкрийте консоль розробника (F12) і введіть 2 + 2.' },
    ]),
  },
  {
    title: 'Змінні та типи даних',
    type: 'text' as const,
    content: richText([
      { p: 'Змінна — це іменована комірка для значення. Оголошуйте її через const, а якщо значення змінюватиметься — через let.' },
      { h2: 'Основні типи' },
      { p: 'Рядки, числа, булеві значення, null, undefined, обʼєкти та масиви. Оператор typeof підкаже тип будь-якого значення.' },
    ]),
  },
  {
    title: 'Функції',
    type: 'video' as const,
    videoUrl: 'https://www.youtube.com/watch?v=W6NZfCO5SIk',
    videoDescription: 'Як оголошувати функції, передавати аргументи й повертати значення.',
  },
  {
    title: 'Підсумок модуля',
    type: 'video' as const,
    videoUrl: 'https://vimeo.com/76979871',
  },
]) {
  jsLessons.push(await payload.create({ collection: 'lessons', data: { ...data, course: js.id } }))
}

const jsTest = await payload.create({
  collection: 'tests',
  data: {
    course: js.id,
    passingScore: 70,
    questions: [
      {
        text: 'Яким ключовим словом оголошують змінну, значення якої не змінюватиметься?',
        options: [
          { text: 'var', isCorrect: false },
          { text: 'let', isCorrect: false },
          { text: 'const', isCorrect: true },
        ],
      },
      {
        text: 'Що поверне typeof "42"?',
        options: [
          { text: '"number"', isCorrect: false },
          { text: '"string"', isCorrect: true },
        ],
      },
      {
        text: 'Де виконується JavaScript на вебсторінці?',
        options: [
          { text: 'У браузері', isCorrect: true },
          { text: 'Лише на сервері', isCorrect: false },
          { text: 'У базі даних', isCorrect: false },
          { text: 'У CSS', isCorrect: false },
        ],
      },
    ],
  },
})

await payload.update({ collection: 'courses', id: js.id, data: { status: 'published' } })

// 2. Опублікований курс без тесту
const ux = await payload.create({
  collection: 'courses',
  data: {
    title: 'Вступ до UX-дизайну',
    description:
      'Як дослідити потреби користувачів, побудувати сценарії та перевірити прототип, перш ніж писати код.',
    owner: andrii.id,
    status: 'draft',
  },
})

const uxLessons = []
for (const data of [
  {
    title: 'Хто такий UX-дизайнер',
    content: richText([
      { p: 'UX-дизайнер відповідає за те, щоб продуктом було зручно користуватися: від першого входу до розвʼязання задачі.' },
    ]),
  },
  {
    title: 'Інтервʼю з користувачами',
    content: richText([
      { h2: 'Як підготуватися' },
      { p: 'Сформулюйте гіпотези, складіть 8–10 відкритих запитань і домовтеся про запис розмови.' },
    ]),
  },
  {
    title: 'Прототипування',
    content: richText([
      { p: 'Почніть з паперових ескізів, потім переходьте до інтерактивного прототипу й тестуйте його на 5 користувачах.' },
    ]),
  },
]) {
  uxLessons.push(
    await payload.create({ collection: 'lessons', data: { ...data, type: 'text', course: ux.id } }),
  )
}

await payload.update({ collection: 'courses', id: ux.id, data: { status: 'published' } })

// 3. Чернетка без уроків
await payload.create({
  collection: 'courses',
  data: {
    title: 'Python для аналізу даних',
    description: 'pandas, NumPy і візуалізація даних на реальних датасетах.',
    owner: olena.id,
    status: 'draft',
  },
})

payload.logger.info('Записую студентів на курси…')

const mariaJs = await payload.create({
  collection: 'enrollments',
  data: { user: maria.id, course: js.id },
})
await payload.update({
  collection: 'enrollments',
  id: mariaJs.id,
  data: { completedLessons: [jsLessons[0].id, jsLessons[1].id] },
})

// Спроба тесту проходить через ті самі хуки, що й з фронтенду: оцінка рахується на сервері.
const questions = jsTest.questions ?? []
await payload.create({
  collection: 'test-attempts',
  data: {
    user: maria.id,
    test: jsTest.id,
    answers: questions.map((question, index) => {
      const options = question.options ?? []
      // Остання відповідь навмисно неправильна: 2 з 3 → 67%, тест не складено.
      const option =
        index === questions.length - 1
          ? options.find((o) => !o.isCorrect)
          : options.find((o) => o.isCorrect)
      return { questionId: question.id!, optionId: option!.id! }
    }),
  },
})

const tarasUx = await payload.create({
  collection: 'enrollments',
  data: { user: taras.id, course: ux.id },
})
await payload.update({
  collection: 'enrollments',
  id: tarasUx.id,
  data: { completedLessons: [uxLessons[0].id] },
})

payload.logger.info('Додаю курси каталогу…')

// Після базових курсів: каталог сортує за датою створення, тож базові лишаються на першій сторінці.
const owners = { olena, andrii }
for (const spec of catalogCourses) {
  const course = await payload.create({
    collection: 'courses',
    data: {
      title: spec.title,
      description: spec.description,
      owner: owners[spec.owner].id,
      status: 'draft',
    },
  })
  // Послідовно: новий урок отримує ключ порядку після попереднього.
  for (const lesson of spec.lessons) {
    await payload.create({ collection: 'lessons', data: { ...lesson, course: course.id } })
  }
  if (spec.test) {
    await payload.create({ collection: 'tests', data: { course: course.id, ...spec.test } })
  }
  if (spec.status === 'published') {
    await payload.update({ collection: 'courses', id: course.id, data: { status: 'published' } })
  }
}

payload.logger.info(`Готово. Пароль для всіх користувачів: ${PASSWORD}`)
payload.logger.info('Суперадмін: admin@lms.local')
payload.logger.info('Викладачі: olena@lms.local, andrii@lms.local')
payload.logger.info('Студенти: maria@lms.local, taras@lms.local')
payload.logger.info(`Курсів: ${3 + catalogCourses.length}`)
process.exit(0)

import type { ComponentType } from 'react'

import { CatalogSearchShowcase } from '../_showcases/catalog-search'
import { CourseInfoShowcase } from '../_showcases/course-info'
import { CreateCourseShowcase } from '../_showcases/create-course'
import { LessonShowcase } from '../_showcases/lesson'
import { LoginShowcase } from '../_showcases/login'
import { QuizEditorShowcase } from '../_showcases/quiz-editor'
import { QuizTakeShowcase } from '../_showcases/quiz-take'
import { RegisterShowcase } from '../_showcases/register'

export type FormRule = {
  field: string
  rule: string
  text: string
  isError: boolean
  where: string
}

export type FormEntry = {
  slug: string
  code: string
  title: string
  where: string
  /** Where the per-form page header says the form lives, when it differs from the overview card. */
  pageWhere?: string
  signature: string
  fields: string
  intro: string
  tableTitle: string
  tableNote: string
  rules: FormRule[]
  Showcase: ComponentType
  /** Third column header of the rules table; «Текст помилки» when omitted. */
  textColumn?: string
  /** Zod schema name, appended to the per-form page header. */
  schema?: string
}

const TABLE_TITLE = 'Правила валідації → текст помилки'

export const FORMS: FormEntry[] = [
  {
    slug: 'register',
    code: 'F1',
    title: 'Реєстрація',
    where: '/register',
    signature: '<RegisterForm />',
    schema: 'registerSchema',
    fields: "Ім'я, Email, Пароль, Повтор пароля",
    intro:
      'Картка по центру сторінки /register. Реєстрація завжди створює роль user. Після успіху — автоматичний вхід і перехід у кабінет /dashboard.',
    tableTitle: TABLE_TITLE,
    tableNote:
      'FormMessage під полем · перевірка після першого надсилання, далі — під час введення',
    textColumn: 'Текст під полем',
    rules: [
      {
        field: "Ім'я",
        rule: '2–60 символів після trim',
        text: "Ім'я має містити від 2 до 60 символів",
        isError: true,
        where: 'Стан 2',
      },
      {
        field: 'Email',
        rule: 'Правильний формат email',
        text: 'Введіть коректний email, наприклад name@example.com',
        isError: true,
        where: 'Стан 2',
      },
      {
        field: 'Пароль',
        rule: 'Не менше 8 символів',
        text: 'Пароль має містити щонайменше 8 символів',
        isError: true,
        where: 'Стан 2',
      },
      {
        field: 'Повтор пароля',
        rule: 'Збігається з паролем',
        text: 'Паролі не збігаються',
        isError: true,
        where: 'Стан 2',
      },
      {
        field: 'Email',
        rule: 'Сервер: email уже зайнятий (409)',
        text: 'Цей email уже зареєстровано. Увійти',
        isError: true,
        where: 'Стан 3',
      },
    ],
    Showcase: RegisterShowcase,
  },
  {
    slug: 'login',
    code: 'F2',
    title: 'Вхід',
    where: '/login',
    signature: '<LoginForm />',
    schema: 'loginSchema',
    fields: 'Email, Пароль',
    intro:
      'Картка по центру сторінки /login. Серверна помилка — Alert над формою, без підказки, яке саме поле невірне. Після успіху — перехід у кабінет /dashboard.',
    tableTitle: TABLE_TITLE,
    tableNote:
      'FormMessage під полем · серверна помилка — Alert над формою, введені дані лишаються',
    rules: [
      {
        field: 'Email',
        rule: "Обов'язкове (після trim)",
        text: 'Вкажіть email',
        isError: true,
        where: 'Стан 2',
      },
      {
        field: 'Пароль',
        rule: "Обов'язкове",
        text: 'Вкажіть пароль',
        isError: true,
        where: 'Стан 2',
      },
      {
        field: 'Уся форма',
        rule: 'Сервер: невірні облікові дані (401)',
        text: 'Alert над формою: «Невірний email або пароль»',
        isError: true,
        where: 'Стан 3',
      },
    ],
    Showcase: LoginShowcase,
  },
  {
    slug: 'create-course',
    code: 'F3',
    title: 'Створення курсу',
    where: 'Dialog · хедер, кабінет',
    pageWhere: 'Dialog · хедер і кабінет викладача',
    signature: '<CreateCourseDialog />',
    schema: 'courseSchema',
    fields: 'Назва, Опис',
    intro:
      'Відкривається кнопкою «Створити курс» у хедері та в кабінеті. Курс завжди створюється чернеткою. Після успіху діалог закривається, і викладач потрапляє в редактор курсу з бейджем «Чернетка».',
    tableTitle: TABLE_TITLE,
    tableNote:
      'Ту саму схему courseSchema використовує F4 · лічильник опису червоніє одразу, повідомлення — після надсилання',
    textColumn: 'Текст під полем',
    rules: [
      {
        field: 'Назва',
        rule: "Обов'язкова після trim",
        text: 'Вкажіть назву курсу',
        isError: true,
        where: 'Стан 2а',
      },
      {
        field: 'Назва',
        rule: '3–120 символів після trim',
        text: 'Назва має містити від 3 до 120 символів',
        isError: true,
        where: 'Стан 2б',
      },
      {
        field: 'Опис',
        rule: 'Не більше 2000 символів, лічильник під полем',
        text: 'Опис має містити не більше 2000 символів',
        isError: true,
        where: 'Стан 2а',
      },
      {
        field: 'Уся форма',
        rule: 'Сервер: помилка збереження (5xx або мережа)',
        text: 'Alert у діалозі: «Не вдалося створити курс»',
        isError: true,
        where: 'Стан 3',
      },
    ],
    Showcase: CreateCourseShowcase,
  },
  {
    slug: 'course-info',
    code: 'F4',
    title: 'Інформація курсу',
    where: 'Редактор › Інформація',
    pageWhere: '/teach/courses/[id] › Інформація',
    signature: '<CourseInfoForm />',
    schema: 'courseSchema',
    fields: 'Назва, Опис · «Зберегти» лише за наявності змін',
    intro:
      'Вкладка «Інформація» в редакторі. Правила ті самі, що в F3. «Зберегти» активна лише тоді, коли значення відрізняються від збережених.',
    tableTitle: TABLE_TITLE,
    tableNote: 'Схема courseSchema спільна з F3 · «Зберегти» залежить від formState.isDirty',
    textColumn: 'Текст під полем',
    rules: [
      {
        field: 'Назва',
        rule: "Обов'язкова після trim",
        text: 'Вкажіть назву курсу',
        isError: true,
        where: 'Стан 2а',
      },
      {
        field: 'Назва',
        rule: '3–120 символів після trim',
        text: 'Назва має містити від 3 до 120 символів',
        isError: true,
        where: 'Стан 2б',
      },
      {
        field: 'Опис',
        rule: 'Не більше 2000 символів, лічильник під полем',
        text: 'Опис має містити не більше 2000 символів',
        isError: true,
        where: 'Стан 2а',
      },
      {
        field: '«Зберегти»',
        rule: 'Активна лише за наявності змін',
        text: 'Без помилки: кнопка неактивна, поруч «Немає змін»',
        isError: false,
        where: 'Стани 1 і 5',
      },
      {
        field: 'Уся форма',
        rule: 'Сервер: помилка збереження (5xx або мережа)',
        text: 'Alert над полями: «Не вдалося зберегти зміни»',
        isError: true,
        where: 'Стан 3',
      },
    ],
    Showcase: CourseInfoShowcase,
  },
  {
    slug: 'lesson',
    code: 'F5',
    title: 'Урок',
    where: 'Sheet · Редактор › Уроки',
    pageWhere: 'Sheet · /teach/courses/[id] › Уроки',
    signature: '<LessonSheet />',
    schema: 'lessonSchema (discriminatedUnion за типом)',
    fields: 'Назва, Тип (Текст · Відео), Вміст або URL і опис',
    intro:
      "Бічна панель справа. Тип перемикається між «Текст» і «Відео»; поля під перемикачем змінюються. Під URL одразу видно прев'ю плеєра. Новий урок додається в кінець списку.",
    tableTitle: TABLE_TITLE,
    tableNote: 'Правила залежать від типу: для Тексту перевіряється вміст, для Відео — URL',
    textColumn: 'Текст під полем',
    rules: [
      {
        field: 'Назва',
        rule: "Обов'язкова після trim",
        text: 'Вкажіть назву уроку',
        isError: true,
        where: 'Стан 2а',
      },
      {
        field: 'Текст уроку',
        rule: "Тип «Текст»: обов'язковий, не порожній",
        text: 'Додайте текст уроку',
        isError: true,
        where: 'Стан 2а',
      },
      {
        field: 'Посилання на відео',
        rule: "Тип «Відео»: обов'язкове",
        text: 'Вставте посилання на відео',
        isError: true,
        where: 'Стан 2б',
      },
      {
        field: 'Посилання на відео',
        rule: 'Тип «Відео»: лише youtube.com, youtu.be або vimeo.com',
        text: 'Підтримуються лише посилання YouTube або Vimeo',
        isError: true,
        where: 'Стан 2в',
      },
      {
        field: 'Опис відео',
        rule: "Необов'язковий",
        text: '—',
        isError: false,
        where: '—',
      },
      {
        field: 'Уся форма',
        rule: 'Сервер: помилка збереження (5xx або мережа)',
        text: 'Alert у Sheet: «Не вдалося зберегти урок»',
        isError: true,
        where: 'Стан 3',
      },
    ],
    Showcase: LessonShowcase,
  },
  {
    slug: 'quiz-editor',
    code: 'F6',
    title: 'Тест',
    where: 'Редактор › Тест',
    pageWhere: '/teach/courses/[id] › Тест',
    signature: '<QuizEditorForm />',
    schema: 'quizSchema + useFieldArray',
    fields: 'Прохідний бал, питання, 2–5 варіантів, правильний',
    intro:
      'Один тест на курс. Прохідний бал за замовчуванням 60%. Кожне питання має від 2 до 5 варіантів і рівно один правильний — його позначають радіокнопкою. На межах кнопки «Додати варіант» і «Видалити варіант» неактивні.',
    tableTitle: TABLE_TITLE,
    tableNote:
      'Питання й варіанти — useFieldArray · правильна відповідь зберігається як індекс і на клієнт студента не передається',
    rules: [
      {
        field: 'Прохідний бал',
        rule: 'Ціле число від 1 до 100, за замовчуванням 60',
        text: 'Прохідний бал має бути від 1 до 100',
        isError: true,
        where: 'Стан 2а',
      },
      {
        field: 'Список питань',
        rule: 'Не менше одного питання',
        text: 'Додайте хоча б одне питання',
        isError: true,
        where: 'Стан 2б',
      },
      {
        field: 'Текст питання',
        rule: "Обов'язковий після trim",
        text: 'Введіть текст питання',
        isError: true,
        where: 'Стан 2а',
      },
      {
        field: 'Варіант',
        rule: "Текст кожного варіанта обов'язковий",
        text: 'Введіть текст варіанта',
        isError: true,
        where: 'Стан 2а',
      },
      {
        field: 'Варіанти питання',
        rule: 'Рівно один правильний',
        text: 'Позначте правильну відповідь',
        isError: true,
        where: 'Стан 2а',
      },
      {
        field: '«Додати варіант»',
        rule: 'Неактивна, коли варіантів 5',
        text: 'Без помилки: поруч «Максимум 5 варіантів»',
        isError: false,
        where: 'Стан 2а, питання 2',
      },
      {
        field: '«Видалити варіант»',
        rule: 'Неактивна, коли варіантів 2',
        text: 'Без помилки: поруч «Мінімум 2 варіанти»',
        isError: false,
        where: 'Стани 1, 2а, 3–5',
      },
      {
        field: 'Уся форма',
        rule: 'Сервер: помилка збереження (5xx або мережа)',
        text: 'Alert над формою: «Не вдалося зберегти тест»',
        isError: true,
        where: 'Стан 3',
      },
    ],
    Showcase: QuizEditorShowcase,
  },
  {
    slug: 'quiz-take',
    code: 'F7',
    title: 'Проходження тесту',
    where: '/courses/[id]/test',
    signature: '<QuizTakeForm />',
    schema: 'answersSchema',
    fields: 'Відповідь на кожне питання',
    intro:
      'Студент отримує питання без правильних відповідей — оцінку рахує сервер. Без відповіді надіслати не можна: над кнопкою видно «Без відповіді: N», такі питання підсвічено. Після надсилання — одразу екран результату.',
    tableTitle: TABLE_TITLE,
    tableNote:
      'Оцінку рахує сервер: на клієнт приходять лише тексти питань і варіантів, без правильних відповідей',
    rules: [
      {
        field: 'Кожне питання',
        rule: 'Обрано один варіант',
        text: 'Оберіть варіант відповіді — під питанням, картка питання з червоною рамкою',
        isError: true,
        where: 'Стан 2',
      },
      {
        field: 'Уся форма',
        rule: 'Підсумок незаповнених питань',
        text: 'Без відповіді: N — над кнопкою «Завершити тест»',
        isError: true,
        where: 'Стан 2',
      },
      {
        field: 'Уся форма',
        rule: 'Сервер: не вдалося прийняти спробу',
        text: 'Alert: «Не вдалося надіслати відповіді», вибір лишається',
        isError: true,
        where: 'Стан 3',
      },
      {
        field: 'Результат',
        rule: 'Складено, якщо кращий результат ≥ прохідного балу',
        text: 'Бейдж «Складено» (зелений) або «Не складено» (destructive)',
        isError: false,
        where: 'Стан 5а і 5б',
      },
    ],
    Showcase: QuizTakeShowcase,
  },
  {
    slug: 'catalog-search',
    code: 'F8',
    title: 'Пошук у каталозі',
    where: '/courses?q=&page=',
    signature: '<CatalogSearch />',
    schema: 'useDebounce(300) + useSearchParams',
    fields: 'Одне поле, debounce 300 мс, стан в URL',
    intro:
      'Одне поле без кнопки. Запит застосовується через 300 мс після останнього натискання й записується в URL; page скидається на 1. Пошук за назвою, без урахування регістру. Під полем — фрагмент сітки результатів.',
    tableTitle: 'Правила валідації та поведінка',
    tableNote: 'Видно лише опубліковані курси · пагінація по 12 · запит і сторінка живуть в URL',
    textColumn: 'Текст під полем / реакція',
    rules: [
      {
        field: 'Запит',
        rule: 'Trim; порожній — увесь каталог, q прибирається з URL',
        text: '—',
        isError: false,
        where: 'Стан 1',
      },
      {
        field: 'Запит',
        rule: 'Не довше 100 символів. У ТЗ не задано — пропоную як захист API',
        text: 'Запит задовгий — до 100 символів',
        isError: true,
        where: 'Стан 2',
      },
      {
        field: 'Запит',
        rule: 'Debounce 300 мс, без кнопки; за назвою, без урахування регістру; page=1',
        text: 'Спінер у полі, скелетони замість карток',
        isError: false,
        where: 'Стани 4 і 5а',
      },
      {
        field: 'Результати',
        rule: 'Сервер: помилка завантаження',
        text: 'Alert «Не вдалося завантажити курси» і «Спробувати ще раз»',
        isError: true,
        where: 'Стан 3',
      },
      {
        field: 'Результати',
        rule: 'Немає збігів',
        text: '«Нічого не знайдено за запитом «…»» і «Скинути пошук»',
        isError: false,
        where: 'Стан 5б',
      },
    ],
    Showcase: CatalogSearchShowcase,
  },
]

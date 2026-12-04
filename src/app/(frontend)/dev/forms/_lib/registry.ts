import type { ComponentType } from 'react'

import { CourseInfoShowcase } from '../_showcases/course-info'
import { CreateCourseShowcase } from '../_showcases/create-course'
import { LoginShowcase } from '../_showcases/login'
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
]
